/// <reference types="node" />
import { hashPassword } from "../functions/lib/crypto";
import { createSql } from "./client";
import { loadLocalEnv, requireEnv } from "./cli-env";
import { createNeonRepository } from "./repository";
import { SEED_CATEGORIES, SEED_PRODUCTS, SEED_SETTINGS } from "./seed-data";

loadLocalEnv();
const databaseUrl = requireEnv("DATABASE_URL");
const adminEmail = requireEnv("ADMIN_EMAIL");
const adminPassword = requireEnv("ADMIN_INITIAL_PASSWORD");
const sql = createSql(databaseUrl);

for (const c of SEED_CATEGORIES) {
  await sql(
    `INSERT INTO categories (slug, name, sort_order) VALUES ($1, $2, $3)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order`,
    [c.slug, c.name, c.sort_order],
  );
}

// Não sobrescreve ajustes que a dona já fez no painel.
const s = SEED_SETTINGS;
await sql(
  `INSERT INTO store_settings
     (id, store_name, whatsapp_number, promo_banner, promo_banner_active, address, opening_hours, delivery_note, payment_methods)
   VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8::jsonb)
   ON CONFLICT (id) DO NOTHING`,
  [s.store_name, s.whatsapp_number, s.promo_banner, s.promo_banner_active, s.address,
   s.opening_hours, s.delivery_note, JSON.stringify(s.payment_methods)],
);

// Produto já existente (mesmo nome + categoria) é ignorado.
for (const p of SEED_PRODUCTS) {
  await sql(
    `INSERT INTO products (category_id, name, price_cents, image_url, variations, tags)
     SELECT c.id, $2, $3, $4, $5::jsonb, $6::jsonb FROM categories c
     WHERE c.slug = $1
       AND NOT EXISTS (SELECT 1 FROM products x WHERE x.category_id = c.id AND x.name = $2)`,
    [p.category, p.name, p.price_cents, p.image_url, JSON.stringify(p.variations), JSON.stringify(p.tags)],
  );
}

// Admin só é criado se não existir (re-seed não reseta a senha trocada).
const repo = createNeonRepository(databaseUrl);
if (!(await repo.getAdminByEmail(adminEmail))) {
  await repo.upsertAdminUser(adminEmail, await hashPassword(adminPassword));
  console.log("Admin criado.");
} else {
  console.log("Admin já existe — mantido.");
}
console.log("Seed concluído.");
