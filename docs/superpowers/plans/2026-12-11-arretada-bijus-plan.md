# Arretada Bijus Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir a prévia funcional/MVP da loja online da **Arretada Bijus** (Curimatá-PI) com vitrine mobile-first, sacolinha com envio pronto para o WhatsApp e painel `/admin` pelo celular, pronta para execução dividida entre time multi-agentes (Contratos/Banco/API) e Front-end (com auditoria em navegador).

**Architecture:** Monorepo único com Front-end SPA (`src/` em React, Vite, Tailwind CSS e TypeScript), API Back-end (`functions/api/[[route]].ts` em Hono rodando sobre Cloudflare Pages Functions), contratos compartilhados (`shared/` com Zod + tipos TypeScript) e camada de dados (`db/` para Neon Postgres via `@neondatabase/serverless` + upload assinado no Cloudinary). Testes de unidade/API usam repositório em memória injetável para rodar 100% offline.

**Tech Stack:** TypeScript, React 19, Vite, Tailwind CSS, Hono (`hono`, `hono/cloudflare-pages`), Zod, `@neondatabase/serverless`, Web Crypto API (PBKDF2 + HMAC-SHA256), Cloudinary signed upload, Vitest, Wrangler (`wrangler pages dev`).

**Spec:** `docs/superpowers/specs/2026-12-11-arretada-bijus-design.md`

---

## Global Constraints

- Custo zero e uso comercial permitido: hospedagem em **Cloudflare Pages + Pages Functions**, banco em **Neon Postgres**, imagens em **Cloudinary**.
- Runtime Back-end (`functions/`) estritamente compatível com **Cloudflare Workers / Web Standards** (proibido `fs`, `path`, `net`, `tls`, `crypto` nativo do Node; usar `crypto.subtle` / Web Crypto API e `fetch`).
- Preços sempre armazenados como inteiro em centavos (`price_cents >= 0`).
- 4 categorias fixas no MVP (`Bijuterias`, `Makes`, `Acessórios`, `Bolsas`), sem CRUD de categorias no `/admin`.
- Estoque booleano (`is_available: boolean`) + lista opcional de variações (`variations: string[]`); produtos com `is_available = false` nunca aparecem na vitrine pública.
- Segredos (`DATABASE_URL`, `CLOUDINARY_API_SECRET`, `ADMIN_AUTH_SECRET`, `ADMIN_INITIAL_PASSWORD`) jamais podem aparecer em código versionado ou no bundle `src/`.
- `products.image_url` e políticas/CSP devem aceitar URLs `https://res.cloudinary.com/...` e caminhos locais `/seed/...`.

## Review Focus

1. **Sacolinha desatualizada no `localStorage` quando a dona pausa ou remove uma peça:** ao abrir ou finalizar a sacolinha após atualização do catálogo, itens removidos ou com `is_available = false` devem ser bloqueados com aviso claro e removidos/atualizados antes de gerar o link do WhatsApp (testado na Task 5).
2. **Modo prévia sem `whatsapp_number` configurado (ou com pontuação/espaços):** `buildWhatsAppUrl` deve normalizar apenas dígitos e retornar `null` se vazio/inválido, abrindo o modal de prévia copiável da mensagem em vez de `https://wa.me/` quebrado (testado nas Tasks 1 e 5).
3. **Cookie de sessão `/admin` adulterado, expirado ou ausente:** qualquer rota `/api/admin/*` (exceto `/api/admin/login`) deve responder `401 Unauthorized` sem vazar stack trace ou dados internos (testado na Task 3).
4. **Produto com variações adicionado sem seleção (ou com seleção trocada):** o Front-end deve exigir a escolha da variação antes de habilitar a adição e diferenciar na sacolinha itens com mesmo `product_id` e variações distintas (testado na Task 5).
5. **Desenvolvimento e testes sem chaves externas (`CLOUDINARY_*` / `DATABASE_URL`) configuradas:** testes da API devem rodar offline via `createInMemoryRepository()`, e `POST /api/admin/upload-signature` em dev sem `CLOUDINARY_API_SECRET` deve retornar modo `dev_stub` explícito (nunca falhar com `500` silencioso nem expor assinatura falsa em produção) (testado nas Tasks 2 e 4).

---

## Mapa de Arquivos e Divisão Multi-Agentes

- **Fase 1 (Contrato & Fundação — Codex / Executor):**
  - `package.json`, `tsconfig.json`, `vitest.config.ts`, `wrangler.toml`, `.env.example`, `.dev.vars.example`, `.gitignore`
  - `shared/contracts.ts`, `shared/whatsapp.ts`
- **Fase 2 (Back-end & Banco — em paralelo ao Front após Fase 1 — Dev Principal / Codex):**
  - `db/schema.sql`, `db/client.ts`, `db/repository.ts`, `db/seed.ts`
  - `functions/lib/crypto.ts`, `functions/lib/auth.ts`, `functions/lib/cloudinary.ts`
  - `functions/api/[[route]].ts`
- **Fase 3 (Front-end & Auditoria Visual — após Fase 1 — Dev Front / Antigravity):**
  - `index.html`, `src/index.css`, `src/main.tsx`, `src/App.tsx`
  - `src/lib/api.ts`, `src/lib/bag.ts`, `src/lib/upload.ts`
  - `src/components/*`, `src/pages/admin/*`
  - `public/logo.jpg`, `public/seed/*`

---

### Task 1: Configuração Base do Projeto e Contratos Compartilhados (`shared/`)

**Files:**
- Create: `package.json`, `tsconfig.json`, `vitest.config.ts`, `wrangler.toml`, `.env.example`, `.dev.vars.example`
- Create: `shared/contracts.ts`, `shared/whatsapp.ts`
- Test: `tests/shared/contracts.test.ts`

**Interfaces:**
- Produces em `shared/contracts.ts`:
  - `CategorySchema`, `Category`
  - `ProductSchema`, `CreateProductSchema`, `UpdateProductSchema`, `AvailabilityPatchSchema`, `Product`
  - `StoreSettingsSchema`, `UpdateSettingsSchema`, `StoreSettings`
  - `AdminLoginSchema`, `CatalogResponseSchema`, `UploadSignatureResponseSchema`
  - `formatPriceCents(priceCents: number): string`
- Produces em `shared/whatsapp.ts`:
  - `WhatsAppOrderItem`, `WhatsAppOrderInput`
  - `normalizeWhatsAppNumber(raw: string | null | undefined): string | null`
  - `buildWhatsAppOrderMessage(input: WhatsAppOrderInput): string`
  - `buildWhatsAppUrl(phone: string | null | undefined, message: string): string | null`

- [ ] **Step 1: Escrever testes falhando para contratos, formatação de centavos e gerador de mensagem/URL do WhatsApp**

```ts
// tests/shared/contracts.test.ts
import { describe, it, expect } from "vitest";
import { CreateProductSchema, formatPriceCents } from "../../shared/contracts";
import { buildWhatsAppOrderMessage, buildWhatsAppUrl, normalizeWhatsAppNumber } from "../../shared/whatsapp";

describe("shared contracts & whatsapp", () => {
  it("rejects negative price_cents and formats BRL", () => {
    expect(() => CreateProductSchema.parse({
      category_id: 1, name: "Brinco", price_cents: -10, image_url: "/seed/brinco.jpg"
    })).toThrow();
    expect(formatPriceCents(1590)).toBe("R$ 15,90");
  });

  it("returns null for empty or invalid whatsapp numbers and encodes full order message", () => {
    expect(normalizeWhatsAppNumber("")).toBeNull();
    expect(normalizeWhatsAppNumber("(89) 99999-1234")).toBe("5589999991234");
    expect(buildWhatsAppUrl(null, "Oi")).toBeNull();

    const msg = buildWhatsAppOrderMessage({
      customerName: "Maria",
      deliveryType: "delivery",
      address: "Centro, perto da praça",
      paymentMethod: "Pix",
      items: [{ name: "Bolsa Tote", variation: "Caramelo", quantity: 1, priceCents: 4500 }],
      deliveryNote: "Taxa a combinar no WhatsApp",
    });
    expect(msg).toContain("Bolsa Tote (Caramelo)");
    expect(msg).toContain("R$ 45,00");
    expect(msg).toContain("Entrega em Curimatá: Centro, perto da praça");
    expect(buildWhatsAppUrl("5589999991234", msg)).toMatch(/^https:\/\/wa\.me\/5589999991234\?text=/);
  });
});
```

- [ ] **Step 2: Rodar o teste e confirmar falha antes da implementação**

Run: `npx vitest run tests/shared/contracts.test.ts`
Expected: FAIL porque `shared/contracts` e `shared/whatsapp` ainda não existem.

- [ ] **Step 3: Criar `package.json`, configs base (`tsconfig.json`, `vitest.config.ts`, `wrangler.toml`, `.env.example`, `.dev.vars.example`) e implementar `shared/contracts.ts` e `shared/whatsapp.ts`**

Configurar scripts `dev`, `build`, `test`, `db:migrate`, `db:seed` no `package.json`, `compatibility_date` e `pages_build_output_dir = "dist"` no `wrangler.toml`, schemas Zod compatíveis com a spec e normalização brasileira de número WhatsApp (`10–11` dígitos recebem prefixo `55`, `12–13` dígitos já começando com `55` mantêm).

- [ ] **Step 4: Rodar os testes de `shared/` para confirmar que passam**

Run: `npx vitest run tests/shared/contracts.test.ts`
Expected: PASS (all tests green).

- [ ] **Step 5: Commit**

```bash
git add package.json tsconfig.json vitest.config.ts wrangler.toml .env.example .dev.vars.example shared/ tests/shared/
git commit -m "chore: bootstrap project config and shared Zod/WhatsApp contracts"
```

---

### Task 2: Schema Neon Postgres, Abstração de Repositório e Seed Inicial (`db/`)

**Files:**
- Create: `db/schema.sql`, `db/client.ts`, `db/repository.ts`, `db/seed.ts`
- Create: `public/logo.jpg` (copiado da raiz `logo.jpg`), `public/seed/` (fotos reais de Makes das marcas vistas + fotos ilustrativas fiéis de Bijuterias, Acessórios e Bolsas)
- Test: `tests/db/repository.test.ts`

**Interfaces:**
- Consumes: `shared/contracts.ts` (`Category`, `Product`, `CreateProductInput`, `UpdateProductInput`, `StoreSettings`, `UpdateSettingsInput`)
- Produces em `db/repository.ts`:
  - `AdminUserRecord` (`id`, `email`, `password_hash`, `created_at`)
  - `CatalogRepository` interface:
    - `ping(): Promise<boolean>`
    - `getCatalog(): Promise<{ settings: StoreSettings; categories: Category[]; products: Product[] }>`
    - `listAllProducts(): Promise<Product[]>`
    - `getProductById(id: string): Promise<Product | null>`
    - `createProduct(input: CreateProductInput): Promise<Product>`
    - `updateProduct(id: string, input: UpdateProductInput): Promise<Product | null>`
    - `setProductAvailability(id: string, isAvailable: boolean): Promise<Product | null>`
    - `deleteProduct(id: string): Promise<{ deleted: boolean; imagePublicId: string | null }>`
    - `updateSettings(input: UpdateSettingsInput): Promise<StoreSettings>`
    - `getAdminByEmail(email: string): Promise<AdminUserRecord | null>`
    - `upsertAdminUser(email: string, passwordHash: string): Promise<void>`
  - `createInMemoryRepository(seed?: Partial<InMemorySeed>): CatalogRepository`
  - `createNeonRepository(databaseUrl: string): CatalogRepository`

- [ ] **Step 1: Escrever testes falhando para `CatalogRepository` (visibilidade pública vs admin e idempotência)**

```ts
// tests/db/repository.test.ts
import { describe, it, expect } from "vitest";
import { createInMemoryRepository } from "../../db/repository";

describe("CatalogRepository visibility & CRUD", () => {
  it("excludes unavailable products from public getCatalog while keeping them in listAllProducts", async () => {
    const repo = createInMemoryRepository();
    const created = await repo.createProduct({
      category_id: 1,
      name: "Bracelete Aço Inox",
      price_cents: 2200,
      image_url: "/seed/bracelete.jpg",
      variations: ["Dourado", "Prateado"],
      tags: ["aco-inox"],
      is_available: true,
    });

    await repo.setProductAvailability(created.id, false);
    const pub = await repo.getCatalog();
    const admin = await repo.listAllProducts();

    expect(pub.products.some((p) => p.id === created.id)).toBe(false);
    expect(admin.find((p) => p.id === created.id)?.is_available).toBe(false);
    expect(admin.find((p) => p.id === created.id)?.variations).toEqual(["Dourado", "Prateado"]);
  });
});
```

- [ ] **Step 2: Rodar o teste e confirmar falha**

Run: `npx vitest run tests/db/repository.test.ts`
Expected: FAIL porque `db/repository.ts` ainda não existe.

- [ ] **Step 3: Criar `db/schema.sql`, `db/client.ts`, `db/repository.ts`, `db/seed.ts` e assets `public/logo.jpg` + `public/seed/`**

- `db/schema.sql`: tabelas `categories`, `products`, `store_settings`, `admin_users` com índices e constraint `price_cents >= 0`.
- `db/client.ts`: usa `@neondatabase/serverless` (`neon(databaseUrl)`) sem drivers TCP.
- `db/seed.ts`: idempotente (`ON CONFLICT DO NOTHING / DO UPDATE`), popula as 4 categorias (`Bijuterias`, `Makes`, `Acessórios`, `Bolsas`), configurações iniciais da Arretada (Av. Barão do Paraim, horários reais Seg–Sex `08:00–12:30 / 14:00–18:00`, Sáb `08:00–14:00`), admin lido de `ADMIN_EMAIL` / `ADMIN_INITIAL_PASSWORD` e ~12 produtos baseados no `@arretadabijus` apontando para `/seed/...`.

- [ ] **Step 4: Rodar os testes de repositório e build de TypeScript**

Run: `npx vitest run tests/db/repository.test.ts && npx tsc --noEmit`
Expected: PASS e zero erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add db/ public/ tests/db/
git commit -m "feat(db): add Neon Postgres schema, repository abstraction and preview seed"
```

---

### Task 3: Autenticação Web Crypto (`PBKDF2` + HMAC Cookie) e Rotas `/api/admin/*` Auth

**Files:**
- Create: `functions/lib/crypto.ts`, `functions/lib/auth.ts`, `functions/api/[[route]].ts`
- Test: `tests/api/auth.test.ts`

**Interfaces:**
- Consumes: `shared/contracts.ts` (`AdminLoginSchema`), `db/repository.ts` (`CatalogRepository`)
- Produces em `functions/lib/crypto.ts`:
  - `hashPassword(password: string): Promise<string>`
  - `verifyPassword(password: string, storedHash: string): Promise<boolean>`
  - `signSessionToken(payload: { sub: string; email: string; exp: number }, secret: string): Promise<string>`
  - `verifySessionToken(token: string, secret: string): Promise<{ sub: string; email: string; exp: number } | null>`
- Produces em `functions/api/[[route]].ts`:
  - `createApp(deps?: { getRepo?: (env: Env) => CatalogRepository }): Hono<{ Bindings: Env; Variables: AppVars }>`
  - `onRequest` exportado para Cloudflare Pages Functions (`handle(app)`).

- [ ] **Step 1: Escrever testes falhando de hash Web Crypto, sessão assinada e proteção `401` das rotas admin**

```ts
// tests/api/auth.test.ts
import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "../../functions/lib/crypto";
import { createInMemoryRepository } from "../../db/repository";
import { createApp } from "../../functions/api/[[route]]";

describe("admin auth with Web Crypto", () => {
  it("hashes/verifies password and rejects unauthenticated or tampered cookies with 401", async () => {
    const hash = await hashPassword("SenhaForte123");
    expect(await verifyPassword("SenhaForte123", hash)).toBe(true);
    expect(await verifyPassword("Errada", hash)).toBe(false);

    const repo = createInMemoryRepository();
    await repo.upsertAdminUser("dona@arretadabijus.com", hash);
    const app = createApp({ getRepo: () => repo });
    const env = { ADMIN_AUTH_SECRET: "test-secret-32-chars-minimum-12345" } as never;

    const unauth = await app.request("/api/admin/products", {}, env);
    expect(unauth.status).toBe(401);

    const badCookie = await app.request("/api/admin/me", {
      headers: { Cookie: "arretada_session=tampered.token" }
    }, env);
    expect(badCookie.status).toBe(401);

    const loginRes = await app.request("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "dona@arretadabijus.com", password: "SenhaForte123" }),
    }, env);
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get("Set-Cookie") ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
  });
});
```

- [ ] **Step 2: Rodar o teste e confirmar falha**

Run: `npx vitest run tests/api/auth.test.ts`
Expected: FAIL porque `functions/lib/crypto.ts` e `functions/api/[[route]].ts` ainda não existem.

- [ ] **Step 3: Implementar `functions/lib/crypto.ts`, `functions/lib/auth.ts` e núcleo do `createApp` (`/api/health`, `/api/admin/login`, `/api/admin/logout`, `/api/admin/me`)**

Usar exclusivamente `crypto.subtle` (`PBKDF2` SHA-256 com 100.000 iterações + salt aleatório 16 bytes; HMAC-SHA256 com comparação em tempo constante). Definir `Secure` no cookie apenas quando `request.url` for `https://`.

- [ ] **Step 4: Rodar os testes de autenticação para confirmar que passam**

Run: `npx vitest run tests/api/auth.test.ts`
Expected: PASS (all assertions green).

- [ ] **Step 5: Commit**

```bash
git add functions/lib/crypto.ts functions/lib/auth.ts functions/api/[[route]].ts tests/api/auth.test.ts
git commit -m "feat(api): add Web Crypto PBKDF2/HMAC admin authentication routes"
```

---

### Task 4: Endpoints Públicos e Admin de Catálogo, Produtos, Configurações e Upload Cloudinary

**Files:**
- Create: `functions/lib/cloudinary.ts`
- Modify: `functions/api/[[route]].ts`
- Test: `tests/api/catalog-and-admin.test.ts`

**Interfaces:**
- Consumes: `shared/contracts.ts`, `db/repository.ts`, `functions/lib/auth.ts`
- Produces em `functions/lib/cloudinary.ts`:
  - `signCloudinaryUpload(params: { timestamp: number; folder: string }, apiSecret: string): Promise<string>`
  - `buildUploadSignatureResponse(env: Env, timestamp?: number): Promise<UploadSignatureResponse>`
- Produces rotas em `functions/api/[[route]].ts`:
  - `GET /api/catalog` -> `200` `{ settings, categories, products }`
  - `GET /api/admin/products` -> `200` `{ products }`
  - `POST /api/admin/products` -> `201` `{ product }` | `400`
  - `PUT /api/admin/products/:id` -> `200` `{ product }` | `404`
  - `PATCH /api/admin/products/:id/availability` -> `200` `{ product }` | `404`
  - `DELETE /api/admin/products/:id` -> `200` `{ deleted: true }` | `404`
  - `POST /api/admin/upload-signature` -> `200` `UploadSignatureResponse`
  - `PUT /api/admin/settings` -> `200` `{ settings }` | `400`

- [ ] **Step 1: Escrever testes falhando cobrindo catálogo público, CRUD, toggle em 1 toque, settings e assinatura Cloudinary (real vs `dev_stub`)**

```ts
// tests/api/catalog-and-admin.test.ts
import { describe, it, expect } from "vitest";
import { hashPassword } from "../../functions/lib/crypto";
import { createInMemoryRepository } from "../../db/repository";
import { createApp } from "../../functions/api/[[route]]";

describe("catalog and admin API routes", () => {
  it("supports admin CRUD, availability toggle without wiping variations, settings update, and upload signature dev_stub", async () => {
    const repo = createInMemoryRepository();
    await repo.upsertAdminUser("dona@arretada.com", await hashPassword("123456"));
    const app = createApp({ getRepo: () => repo });
    const env = { ADMIN_AUTH_SECRET: "test-secret-32-chars-minimum-12345", ENVIRONMENT: "development" } as never;

    const login = await app.request("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "dona@arretada.com", password: "123456" }),
    }, env);
    const cookie = login.headers.get("Set-Cookie")!.split(";")[0];

    const created = await app.request("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        category_id: 4, name: "Bolsa Tote", price_cents: 5990,
        image_url: "/seed/bolsa.jpg", variations: ["Marrom", "Preta"], tags: []
      }),
    }, env);
    expect(created.status).toBe(201);
    const { product } = await created.json();

    const toggled = await app.request(`/api/admin/products/${product.id}/availability`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ is_available: false }),
    }, env);
    expect(toggled.status).toBe(200);

    const catalog = await app.request("/api/catalog", {}, env);
    const catalogBody = await catalog.json();
    expect(catalogBody.products.some((p: { id: string }) => p.id === product.id)).toBe(false);

    const sig = await app.request("/api/admin/upload-signature", {
      method: "POST",
      headers: { Cookie: cookie },
    }, env);
    expect(sig.status).toBe(200);
    expect((await sig.json()).mode).toBe("dev_stub");
  });
});
```

- [ ] **Step 2: Rodar o teste e confirmar falha**

Run: `npx vitest run tests/api/catalog-and-admin.test.ts`
Expected: FAIL porque as rotas ainda não foram registradas.

- [ ] **Step 3: Implementar `functions/lib/cloudinary.ts` e todas as rotas públicas/admin em `functions/api/[[route]].ts`**

- Assinatura SHA-1 via `crypto.subtle.digest("SHA-1", ...)` para Cloudinary (`folder=arretada-bijus&timestamp=...<apiSecret>`).
- Se `CLOUDINARY_API_SECRET` não estiver definido: retornar `{ mode: "dev_stub", ... }` apenas quando `env.ENVIRONMENT === "development"` (em produção retornar `503` com erro claro de configuração).
- Validar todos os payloads com `zValidator` / `safeParse` usando os schemas de `shared/contracts.ts`.

- [ ] **Step 4: Rodar toda a suíte Back-end/Shared e typecheck**

Run: `npx vitest run tests/shared tests/db tests/api && npx tsc --noEmit`
Expected: PASS em todos os testes.

- [ ] **Step 5: Commit**

```bash
git add functions/ tests/api/
git commit -m "feat(api): add public catalog and authenticated admin product/settings/upload routes"
```

---

### Task 5: Front-end Vitrine Mobile-First, Filtros, Seleção de Variação e Sacolinha WhatsApp (`src/`)

**Files:**
- Create: `index.html`, `src/index.css`, `src/main.tsx`, `src/App.tsx`
- Create: `src/lib/api.ts`, `src/lib/bag.ts`
- Create: `src/components/Header.tsx`, `src/components/ProductCard.tsx`, `src/components/ProductModal.tsx`, `src/components/BagDrawer.tsx`, `src/components/WhatsAppPreviewModal.tsx`
- Test: `tests/frontend/bag-and-catalog.test.ts`

**Interfaces:**
- Consumes: `shared/contracts.ts`, `shared/whatsapp.ts`, `GET /api/catalog`
- Produces em `src/lib/bag.ts`:
  - `BagItem` (`productId`, `name`, `priceCents`, `imageUrl`, `variation`, `quantity`)
  - `addToBag(items: BagItem[], candidate: Omit<BagItem, "quantity">): BagItem[]`
  - `reconcileBagWithCatalog(items: BagItem[], liveProducts: Product[]): { validItems: BagItem[]; removedNames: string[] }`
  - `filterProducts(products: Product[], filter: { categoryId: number | null; query: string; quickChip: "all" | "under30" | "aco-inox" | "infantil" }): Product[]`

- [ ] **Step 1: Escrever testes falhando para lógica de filtros, diferenciação de variações e reconciliação de sacolinha com catálogo vivo**

```ts
// tests/frontend/bag-and-catalog.test.ts
import { describe, it, expect } from "vitest";
import { addToBag, filterProducts, reconcileBagWithCatalog } from "../../src/lib/bag";

describe("storefront bag and catalog filtering", () => {
  it("separates different variations of the same product and removes unavailable items on reconcile", () => {
    let bag = addToBag([], { productId: "p1", name: "Bolsa Tote", priceCents: 5990, imageUrl: "/seed/b.jpg", variation: "Marrom" });
    bag = addToBag(bag, { productId: "p1", name: "Bolsa Tote", priceCents: 5990, imageUrl: "/seed/b.jpg", variation: "Preta" });
    expect(bag).toHaveLength(2);

    const { validItems, removedNames } = reconcileBagWithCatalog(bag, []);
    expect(validItems).toHaveLength(0);
    expect(removedNames).toEqual(["Bolsa Tote (Marrom)", "Bolsa Tote (Preta)"]);
  });

  it("filters 'under30' (<= 3000 cents), categoryId and tags", () => {
    const sample = [
      { id: "1", category_id: 1, name: "Bracelete", description: null, price_cents: 2200, image_url: "/a.jpg", image_public_id: null, variations: [], tags: ["aco-inox"], is_available: true },
      { id: "2", category_id: 4, name: "Bolsa", description: null, price_cents: 6500, image_url: "/b.jpg", image_public_id: null, variations: [], tags: [], is_available: true },
    ];
    expect(filterProducts(sample, { categoryId: null, query: "", quickChip: "under30" }).map((p) => p.id)).toEqual(["1"]);
    expect(filterProducts(sample, { categoryId: 4, query: "", quickChip: "all" }).map((p) => p.id)).toEqual(["2"]);
    expect(filterProducts(sample, { categoryId: null, query: "", quickChip: "aco-inox" }).map((p) => p.id)).toEqual(["1"]);
  });
});
```

- [ ] **Step 2: Rodar o teste e confirmar falha**

Run: `npx vitest run tests/frontend/bag-and-catalog.test.ts`
Expected: FAIL porque `src/lib/bag.ts` ainda não existe.

- [ ] **Step 3: Implementar `src/lib/bag.ts`, `src/lib/api.ts`, tema/identidade Arretada (`index.html`, `src/index.css`) e componentes da vitrine + sacolinha + modal de prévia WhatsApp**

- Paleta fiel à `logo.jpg`: pink/magenta vibrante (`#E6268B`), marrom terroso (`#5C3317`), fundo branco limpo e rosa suave nos destaques; rodapé com endereço `Av. Barão do Paraim, Curimatá-PI` e horários de `settings.opening_hours`.
- Produto com `variations.length > 0` exige escolha no modal/card antes de adicionar; sacolinha reconcilia itens contra `catalog.products` antes de enviar; se `settings.whatsapp_number` estiver vazio, abre `WhatsAppPreviewModal` com a mensagem pronta e botão copiar.

- [ ] **Step 4: Rodar testes Front-end + build Vite**

Run: `npx vitest run tests/frontend/bag-and-catalog.test.ts && npm run build`
Expected: PASS e build `dist/` concluído sem erros.

- [ ] **Step 5: Commit**

```bash
git add index.html src/ tests/frontend/
git commit -m "feat(web): build mobile-first Arretada Bijus storefront and WhatsApp bag"
```

---

### Task 6: Front-end Painel Administrativo Mobile-First (`/admin`) e Upload Direto

**Files:**
- Create: `src/lib/upload.ts`, `src/pages/admin/AdminLoginPage.tsx`, `src/pages/admin/AdminDashboardPage.tsx`, `src/pages/admin/ProductFormModal.tsx`, `src/pages/admin/StoreSettingsForm.tsx`
- Modify: `src/App.tsx`, `src/lib/api.ts`
- Test: `tests/frontend/admin-helpers.test.ts`

**Interfaces:**
- Consumes: `/api/admin/*`, `shared/contracts.ts`
- Produces em `src/lib/upload.ts`:
  - `uploadProductImage(file: File, requestSignature: () => Promise<UploadSignatureResponse>): Promise<{ imageUrl: string; imagePublicId: string | null }>`

- [ ] **Step 1: Escrever testes falhando para conversão de preço `R$ <-> centavos`, parse de variações e fluxo de upload (`cloudinary` vs `dev_stub`)**

```ts
// tests/frontend/admin-helpers.test.ts
import { describe, it, expect } from "vitest";
import { parsePriceInputToCents, uploadProductImage } from "../../src/lib/upload";

describe("admin helpers & upload", () => {
  it("parses Brazilian decimal strings into integer cents and handles dev_stub upload", async () => {
    expect(parsePriceInputToCents("15,90")).toBe(1590);
    expect(parsePriceInputToCents("30")).toBe(3000);

    const file = new File(["img"], "foto.jpg", { type: "image/jpeg" });
    const uploaded = await uploadProductImage(file, async () => ({
      mode: "dev_stub",
      fallback_url: "/seed/placeholder-product.jpg",
    }));
    expect(uploaded.imageUrl).toBe("/seed/placeholder-product.jpg");
  });
});
```

- [ ] **Step 2: Rodar o teste e confirmar falha**

Run: `npx vitest run tests/frontend/admin-helpers.test.ts`
Expected: FAIL porque `src/lib/upload.ts` ainda não existe.

- [ ] **Step 3: Implementar `src/lib/upload.ts` e páginas do `/admin` (`AdminLoginPage`, `AdminDashboardPage`, `ProductFormModal`, `StoreSettingsForm`) + roteamento em `src/App.tsx`**

- Lista de produtos no celular com busca, filtro e interruptor **Disponível / Esgotado** em 1 toque chamando `PATCH /api/admin/products/:id/availability`.
- Formulário com upload direto de imagem da galeria do celular, chips editáveis de variações, tags (`aco-inox`, `infantil`, `kit`) e aba Configurações da Loja (`whatsapp_number`, `promo_banner`, `opening_hours`, `delivery_note`, `payment_methods`).

- [ ] **Step 4: Rodar toda a suíte de testes e build completo**

Run: `npm test && npm run build`
Expected: PASS em todas as suítes e `dist/` gerado sem erros.

- [ ] **Step 5: Commit**

```bash
git add src/ tests/frontend/admin-helpers.test.ts
git commit -m "feat(admin): add mobile-first /admin dashboard, 1-tap availability and settings"
```

---

### Task 7: Verificação Ponta a Ponta Local (`wrangler pages dev`) e Auditoria em Navegador

**Files:**
- Modify/Verify: fluxo completo em execução local (`wrangler pages dev dist`)

- [ ] **Step 1: Garantir build atualizado e subir ambiente local Cloudflare Pages**

Run: `npm run build && npx wrangler pages dev dist --port 8788`
Expected: servidor respondendo em `http://localhost:8788` com `/api/health` retornando `200 OK`.

- [ ] **Step 2: Auditar fluxo completo em navegador real (Computer Use / Browser)**

Verificar e registrar evidências nos viewports mobile (`390x844`) e desktop (`1280x800`):
1. Vitrine carrega logo, horário, 4 categorias e produtos sem erro de console/imagem quebrada.
2. Filtros *Até R$ 30*, *Aço Inox*, busca e seleção de variação funcionam.
3. Sacolinha calcula subtotal, alterna Retirar/Entrega em Curimatá e abre a prévia (ou link) do WhatsApp.
4. Login em `/admin` -> desligar um produto em 1 toque -> confirmar que sumiu da vitrine pública -> religar e confirmar retorno -> editar aviso de topo nas Configurações.

- [ ] **Step 3: Rodar checagem final completa antes de liberar**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: todos os testes verdes, zero erros TypeScript, build limpo.
