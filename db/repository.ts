import type {
  Category,
  CreateProductInput,
  Product,
  StoreSettings,
  UpdateProductInput,
  UpdateSettingsInput,
} from "../shared/contracts";
import { createSql } from "./client";
import { SEED_CATEGORIES, SEED_SETTINGS } from "./seed-data";

export interface AdminUserRecord {
  id: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface InMemorySeed {
  categories: Category[];
  products: Product[];
  settings: StoreSettings;
  admins: AdminUserRecord[];
}

export interface CatalogRepository {
  ping(): Promise<boolean>;
  getCatalog(): Promise<{ settings: StoreSettings; categories: Category[]; products: Product[] }>;
  listAllProducts(): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
  /** Lança `InvalidCategoryError` se `category_id` não existir. */
  createProduct(input: CreateProductInput): Promise<Product>;
  /** Atualização parcial. Retorna `null` se o produto não existir. */
  updateProduct(id: string, input: UpdateProductInput): Promise<Product | null>;
  /** Altera só `is_available` e `updated_at`. */
  setProductAvailability(id: string, isAvailable: boolean): Promise<Product | null>;
  deleteProduct(id: string): Promise<{ deleted: boolean; imagePublicId: string | null }>;
  updateSettings(input: UpdateSettingsInput): Promise<StoreSettings>;
  getAdminByEmail(email: string): Promise<AdminUserRecord | null>;
  upsertAdminUser(email: string, passwordHash: string): Promise<void>;
}

export class InvalidCategoryError extends Error {
  constructor() {
    super("category_id não existe");
    this.name = "InvalidCategoryError";
  }
}

const normEmail = (email: string) => email.trim().toLowerCase();
const defined = <T extends object>(obj: T): Partial<T> =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;

function buildProduct(id: string, input: CreateProductInput, now: string): Product {
  return {
    id,
    category_id: input.category_id,
    name: input.name,
    description: input.description ?? null,
    price_cents: input.price_cents,
    image_url: input.image_url,
    image_public_id: input.image_public_id ?? null,
    variations: input.variations ?? [],
    tags: input.tags ?? [],
    is_available: input.is_available ?? true,
    created_at: now,
    updated_at: now,
  };
}

// ---------------------------------------------------------------- in-memory

export function createInMemoryRepository(seed: Partial<InMemorySeed> = {}): CatalogRepository {
  const now = () => new Date().toISOString();
  const categories: Category[] =
    seed.categories ?? SEED_CATEGORIES.map((c, i) => ({ id: i + 1, ...c }));
  const products = new Map<string, Product>((seed.products ?? []).map((p) => [p.id, { ...p }]));
  const admins = new Map<string, AdminUserRecord>(
    (seed.admins ?? []).map((a) => [normEmail(a.email), { ...a }]),
  );
  let settings: StoreSettings = { ...SEED_SETTINGS, updated_at: now(), ...seed.settings };

  const sorted = () =>
    [...products.values()].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
  const assertCategory = (id: number) => {
    if (!categories.some((c) => c.id === id)) throw new InvalidCategoryError();
  };

  return {
    async ping() {
      return true;
    },
    async getCatalog() {
      return {
        settings: structuredClone(settings),
        categories: structuredClone(categories),
        products: structuredClone(sorted().filter((p) => p.is_available)),
      };
    },
    async listAllProducts() {
      return structuredClone(sorted());
    },
    async getProductById(id) {
      const p = products.get(id);
      return p ? structuredClone(p) : null;
    },
    async createProduct(input) {
      assertCategory(input.category_id);
      const product = buildProduct(crypto.randomUUID(), input, now());
      products.set(product.id, product);
      return structuredClone(product);
    },
    async updateProduct(id, input) {
      const current = products.get(id);
      if (!current) return null;
      if (input.category_id !== undefined) assertCategory(input.category_id);
      const next: Product = { ...current, ...defined(input), updated_at: now() } as Product;
      products.set(id, next);
      return structuredClone(next);
    },
    async setProductAvailability(id, isAvailable) {
      const current = products.get(id);
      if (!current) return null;
      const next = { ...current, is_available: isAvailable, updated_at: now() };
      products.set(id, next);
      return structuredClone(next);
    },
    async deleteProduct(id) {
      const current = products.get(id);
      if (!current) return { deleted: false, imagePublicId: null };
      products.delete(id);
      return { deleted: true, imagePublicId: current.image_public_id };
    },
    async updateSettings(input) {
      settings = { ...settings, ...defined(input), updated_at: now() };
      return structuredClone(settings);
    },
    async getAdminByEmail(email) {
      const a = admins.get(normEmail(email));
      return a ? { ...a } : null;
    },
    async upsertAdminUser(email, passwordHash) {
      const key = normEmail(email);
      const existing = admins.get(key);
      admins.set(key, {
        id: existing?.id ?? crypto.randomUUID(),
        email: key,
        password_hash: passwordHash,
        created_at: existing?.created_at ?? now(),
      });
    },
  };
}

// --------------------------------------------------------------------- neon

type Row = Record<string, unknown>;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

const toProduct = (r: Row): Product => ({
  id: String(r.id),
  category_id: Number(r.category_id),
  name: String(r.name),
  description: (r.description as string | null) ?? null,
  price_cents: Number(r.price_cents),
  image_url: String(r.image_url),
  image_public_id: (r.image_public_id as string | null) ?? null,
  variations: r.variations as string[],
  tags: r.tags as string[],
  is_available: Boolean(r.is_available),
  created_at: iso(r.created_at),
  updated_at: iso(r.updated_at),
});

const toSettings = (r: Row): StoreSettings => ({
  store_name: String(r.store_name),
  whatsapp_number: (r.whatsapp_number as string | null) ?? null,
  promo_banner: (r.promo_banner as string | null) ?? null,
  promo_banner_active: Boolean(r.promo_banner_active),
  address: String(r.address),
  opening_hours: String(r.opening_hours),
  delivery_note: String(r.delivery_note),
  payment_methods: r.payment_methods as string[],
  updated_at: iso(r.updated_at),
});

export function createNeonRepository(databaseUrl: string): CatalogRepository {
  const sql = createSql(databaseUrl);
  const q = (text: string, params: unknown[] = []) => sql(text, params) as Promise<Row[]>;
  const getSettings = async () => {
    const rows = await q("SELECT * FROM store_settings WHERE id = 1");
    return rows[0] ? toSettings(rows[0]) : null;
  };
  const byId = async (id: string) => {
    if (!UUID_RE.test(id)) return null;
    const rows = await q("SELECT * FROM products WHERE id = $1", [id]);
    return rows[0] ? toProduct(rows[0]) : null;
  };
  const wrapFk = (err: unknown): never => {
    if ((err as { code?: string })?.code === "23503") throw new InvalidCategoryError();
    throw err;
  };

  return {
    async ping() {
      try {
        await q("SELECT 1");
        return true;
      } catch {
        return false;
      }
    },
    async getCatalog() {
      const [settings, categories, products] = await Promise.all([
        getSettings(),
        q("SELECT id, slug, name, sort_order FROM categories ORDER BY sort_order, id"),
        q("SELECT * FROM products WHERE is_available = TRUE ORDER BY created_at DESC, id"),
      ]);
      return {
        settings: settings ?? { ...SEED_SETTINGS },
        categories: categories.map((c) => ({
          id: Number(c.id),
          slug: String(c.slug),
          name: String(c.name),
          sort_order: Number(c.sort_order),
        })),
        products: products.map(toProduct),
      };
    },
    async listAllProducts() {
      return (await q("SELECT * FROM products ORDER BY created_at DESC, id")).map(toProduct);
    },
    getProductById: byId,
    async createProduct(input) {
      const p = buildProduct("", input, "");
      try {
        const rows = await q(
          `INSERT INTO products
             (category_id, name, description, price_cents, image_url, image_public_id, variations, tags, is_available)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9)
           RETURNING *`,
          [p.category_id, p.name, p.description, p.price_cents, p.image_url, p.image_public_id,
           JSON.stringify(p.variations), JSON.stringify(p.tags), p.is_available],
        );
        return toProduct(rows[0]);
      } catch (err) {
        return wrapFk(err);
      }
    },
    async updateProduct(id, input) {
      const current = await byId(id);
      if (!current) return null;
      const m = { ...current, ...defined(input) } as Product;
      try {
        const rows = await q(
          `UPDATE products SET
             category_id = $2, name = $3, description = $4, price_cents = $5, image_url = $6,
             image_public_id = $7, variations = $8::jsonb, tags = $9::jsonb, is_available = $10,
             updated_at = NOW()
           WHERE id = $1 RETURNING *`,
          [id, m.category_id, m.name, m.description, m.price_cents, m.image_url, m.image_public_id,
           JSON.stringify(m.variations), JSON.stringify(m.tags), m.is_available],
        );
        return rows[0] ? toProduct(rows[0]) : null;
      } catch (err) {
        return wrapFk(err);
      }
    },
    async setProductAvailability(id, isAvailable) {
      if (!UUID_RE.test(id)) return null;
      const rows = await q(
        "UPDATE products SET is_available = $2, updated_at = NOW() WHERE id = $1 RETURNING *",
        [id, isAvailable],
      );
      return rows[0] ? toProduct(rows[0]) : null;
    },
    async deleteProduct(id) {
      if (!UUID_RE.test(id)) return { deleted: false, imagePublicId: null };
      const rows = await q("DELETE FROM products WHERE id = $1 RETURNING image_public_id", [id]);
      return rows[0]
        ? { deleted: true, imagePublicId: (rows[0].image_public_id as string | null) ?? null }
        : { deleted: false, imagePublicId: null };
    },
    async updateSettings(input) {
      const m = { ...(await getSettings() ?? SEED_SETTINGS), ...defined(input) } as StoreSettings;
      const rows = await q(
        `INSERT INTO store_settings
           (id, store_name, whatsapp_number, promo_banner, promo_banner_active, address, opening_hours, delivery_note, payment_methods)
         VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           store_name = EXCLUDED.store_name, whatsapp_number = EXCLUDED.whatsapp_number,
           promo_banner = EXCLUDED.promo_banner, promo_banner_active = EXCLUDED.promo_banner_active,
           address = EXCLUDED.address, opening_hours = EXCLUDED.opening_hours,
           delivery_note = EXCLUDED.delivery_note, payment_methods = EXCLUDED.payment_methods,
           updated_at = NOW()
         RETURNING *`,
        [m.store_name, m.whatsapp_number, m.promo_banner, m.promo_banner_active, m.address,
         m.opening_hours, m.delivery_note, JSON.stringify(m.payment_methods)],
      );
      return toSettings(rows[0]);
    },
    async getAdminByEmail(email) {
      const rows = await q("SELECT * FROM admin_users WHERE email = $1", [normEmail(email)]);
      const r = rows[0];
      return r
        ? { id: String(r.id), email: String(r.email), password_hash: String(r.password_hash), created_at: iso(r.created_at) }
        : null;
    },
    async upsertAdminUser(email, passwordHash) {
      await q(
        `INSERT INTO admin_users (email, password_hash) VALUES ($1, $2)
         ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
        [normEmail(email), passwordHash],
      );
    },
  };
}
