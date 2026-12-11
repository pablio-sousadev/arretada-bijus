import { describe, it, expect } from "vitest";
import { createSql } from "../../db/client";
import { createInMemoryRepository, InvalidCategoryError } from "../../db/repository";

const newProduct = {
  category_id: 1,
  name: "Bracelete Aço Inox",
  price_cents: 2200,
  image_url: "/seed/bracelete.jpg",
  variations: ["Dourado", "Prateado"],
  tags: ["aco-inox"],
  is_available: true,
};

describe("CatalogRepository (in-memory)", () => {
  it("excludes unavailable products from public getCatalog while keeping them in listAllProducts", async () => {
    const repo = createInMemoryRepository();
    const created = await repo.createProduct(newProduct);

    await repo.setProductAvailability(created.id, false);
    const pub = await repo.getCatalog();
    const admin = await repo.listAllProducts();

    expect(pub.products.some((p) => p.id === created.id)).toBe(false);
    expect(admin.find((p) => p.id === created.id)?.is_available).toBe(false);
    expect(admin.find((p) => p.id === created.id)?.variations).toEqual(["Dourado", "Prateado"]);
    expect(admin.find((p) => p.id === created.id)?.tags).toEqual(["aco-inox"]);
  });

  it("toggle only changes is_available and updated_at", async () => {
    const repo = createInMemoryRepository();
    const created = await repo.createProduct(newProduct);
    await new Promise((r) => setTimeout(r, 5));
    const toggled = await repo.setProductAvailability(created.id, false);
    expect(toggled).toMatchObject({ ...created, updated_at: toggled!.updated_at, is_available: false });
    expect(toggled!.updated_at).not.toBe(created.updated_at);
    expect((await repo.setProductAvailability(created.id, true))?.is_available).toBe(true);
    expect((await repo.getCatalog()).products).toHaveLength(1);
  });

  it("creates with defaults, reads, updates partially and deletes", async () => {
    const repo = createInMemoryRepository();
    const created = await repo.createProduct({
      category_id: 2, name: "Gloss", price_cents: 1000, image_url: "https://res.cloudinary.com/x/g.jpg",
    });
    expect(created).toMatchObject({
      description: null, image_public_id: null, variations: [], tags: [], is_available: true,
    });
    expect(await repo.getProductById(created.id)).toEqual(created);

    const updated = await repo.updateProduct(created.id, { price_cents: 1200, description: "Brilho" });
    expect(updated).toMatchObject({ name: "Gloss", price_cents: 1200, description: "Brilho" });
    const cleared = await repo.updateProduct(created.id, { description: null, image_public_id: "pid" });
    expect(cleared).toMatchObject({ description: null, image_public_id: "pid" });

    expect(await repo.deleteProduct(created.id)).toEqual({ deleted: true, imagePublicId: "pid" });
    expect(await repo.getProductById(created.id)).toBeNull();
    expect(await repo.deleteProduct(created.id)).toEqual({ deleted: false, imagePublicId: null });
  });

  it("returns null for unknown ids and rejects unknown categories", async () => {
    const repo = createInMemoryRepository();
    expect(await repo.getProductById("nope")).toBeNull();
    expect(await repo.updateProduct("nope", { name: "x" })).toBeNull();
    expect(await repo.setProductAvailability("nope", false)).toBeNull();
    await expect(repo.createProduct({ ...newProduct, category_id: 99 })).rejects.toBeInstanceOf(InvalidCategoryError);
    const p = await repo.createProduct(newProduct);
    await expect(repo.updateProduct(p.id, { category_id: 99 })).rejects.toBeInstanceOf(InvalidCategoryError);
  });

  it("does not leak internal state through returned objects", async () => {
    const repo = createInMemoryRepository();
    const p = await repo.createProduct(newProduct);
    p.variations.push("Hack");
    expect((await repo.getProductById(p.id))?.variations).toEqual(["Dourado", "Prateado"]);
  });

  it("exposes the 4 default categories and default settings", async () => {
    const { categories, settings } = await createInMemoryRepository().getCatalog();
    expect(categories.map((c) => c.slug)).toEqual(["bijuterias", "makes", "acessorios", "bolsas"]);
    expect(settings.whatsapp_number).toBeNull();
    expect(settings.payment_methods).toEqual(["Pix", "Cartão", "Dinheiro"]);
  });

  it("updates settings partially", async () => {
    const repo = createInMemoryRepository();
    const s = await repo.updateSettings({ whatsapp_number: "89999991234", promo_banner: "Frete grátis", promo_banner_active: true });
    expect(s).toMatchObject({ whatsapp_number: "89999991234", promo_banner_active: true, store_name: "Arretada Bijus" });
    expect((await repo.getCatalog()).settings.promo_banner).toBe("Frete grátis");
  });

  it("upserts admin users case-insensitively", async () => {
    const repo = createInMemoryRepository();
    expect(await repo.getAdminByEmail("dona@x.com")).toBeNull();
    await repo.upsertAdminUser("Dona@X.com", "h1");
    const first = await repo.getAdminByEmail("dona@x.com");
    expect(first).toMatchObject({ email: "dona@x.com", password_hash: "h1" });
    await repo.upsertAdminUser("dona@x.com", "h2");
    const second = await repo.getAdminByEmail("DONA@x.com");
    expect(second?.password_hash).toBe("h2");
    expect(second?.id).toBe(first?.id);
  });

  it("ping resolves true", async () => {
    expect(await createInMemoryRepository().ping()).toBe(true);
  });
});

describe("createSql", () => {
  it("rejects malformed DATABASE_URL without leaking the password", () => {
    for (const bad of ["postgresql//admin:SECRETPASS@host/db", "http://admin:SECRETPASS@host/db", "postgresql://host/db"]) {
      let message = "";
      try { createSql(bad); } catch (e) { message = (e as Error).message; }
      expect(message).toBe("DATABASE_URL inválida");
      expect(message).not.toContain("SECRETPASS");
    }
    expect(() => createSql("postgresql://u:p@ep-x.neon.tech/db?sslmode=require")).not.toThrow();
  });
});
