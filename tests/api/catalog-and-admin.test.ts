/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect } from "vitest";
import { hashPassword } from "../../functions/lib/crypto";
import { buildUploadSignatureResponse, signCloudinaryUpload } from "../../functions/lib/cloudinary";
import { createInMemoryRepository } from "../../db/repository";
import { createApp } from "../../functions/api/[[route]]";

const devEnv = { ADMIN_AUTH_SECRET: "test-secret-32-chars-minimum-12345", ENVIRONMENT: "development" } as never;
const prodEnv = { ADMIN_AUTH_SECRET: "test-secret-32-chars-minimum-12345", ENVIRONMENT: "production" } as never;

async function setup(env = devEnv) {
  const repo = createInMemoryRepository();
  await repo.upsertAdminUser("dona@arretada.com", await hashPassword("123456"));
  const app = createApp({ getRepo: () => repo });
  const login = await app.request("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "dona@arretada.com", password: "123456" }),
  }, env);
  const cookie = login.headers.get("Set-Cookie")!.split(";")[0];
  const call = (path: string, method = "GET", body?: unknown, e = env) =>
    app.request(path, {
      method,
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    }, e);
  return { app, repo, cookie, call };
}

const product = {
  category_id: 4, name: "Bolsa Tote", price_cents: 5990,
  image_url: "/seed/bolsa.jpg", variations: ["Marrom", "Preta"], tags: [],
};

describe("catalog & admin routes", () => {
  it("creates, toggles availability, hides from public catalog and returns dev_stub signature", async () => {
    const { app, cookie } = await setup();
    const created = await app.request("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify(product),
    }, devEnv);
    expect(created.status).toBe(201);
    const { product: p } = await created.json() as any;

    const toggled = await app.request(`/api/admin/products/${p.id}/availability`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ is_available: false }),
    }, devEnv);
    expect(toggled.status).toBe(200);

    const catalog = await app.request("/api/catalog", {}, devEnv);
    const body = await catalog.json() as any;
    expect(body.products.some((x: { id: string }) => x.id === p.id)).toBe(false);
    expect(body.categories).toHaveLength(4);
    expect(body.settings.store_name).toBe("Arretada Bijus");

    const sig = await app.request("/api/admin/upload-signature", { method: "POST", headers: { Cookie: cookie } }, devEnv);
    expect(sig.status).toBe(200);
    expect((await sig.json() as any).mode).toBe("dev_stub");
  });

  it("admin list shows unavailable products; public catalog is open without auth", async () => {
    const { call, app } = await setup();
    const { product: p } = await (await call("/api/admin/products", "POST", product)).json() as any;
    await call(`/api/admin/products/${p.id}/availability`, "PATCH", { is_available: false });
    const all = await (await call("/api/admin/products")).json() as any;
    expect(all.products.find((x: { id: string }) => x.id === p.id)?.variations).toEqual(["Marrom", "Preta"]);
    expect((await app.request("/api/catalog", {}, devEnv)).status).toBe(200);
  });

  it("returns 400 on invalid payloads and 401 without session for every admin route", async () => {
    const { call, app } = await setup();
    expect((await call("/api/admin/products", "POST", { ...product, price_cents: -1 })).status).toBe(400);
    expect((await call("/api/admin/products", "POST", { ...product, image_url: "javascript:alert(1)" })).status).toBe(400);
    expect((await call("/api/admin/products", "POST", { ...product, category_id: 99 })).status).toBe(400);
    expect((await call("/api/admin/products/x/availability", "PATCH", { is_available: "no" })).status).toBe(400);
    expect((await call("/api/admin/settings", "PUT", { payment_methods: [] })).status).toBe(400);

    for (const [method, path] of [
      ["GET", "/api/admin/products"], ["POST", "/api/admin/products"], ["PUT", "/api/admin/products/1"],
      ["PATCH", "/api/admin/products/1/availability"], ["DELETE", "/api/admin/products/1"],
      ["POST", "/api/admin/upload-signature"], ["PUT", "/api/admin/settings"],
    ] as const) {
      expect((await app.request(path, { method }, devEnv)).status, `${method} ${path}`).toBe(401);
    }
  });

  it("returns 404 for unknown products on PUT, PATCH and DELETE", async () => {
    const { call } = await setup();
    expect((await call("/api/admin/products/nope", "PUT", { name: "x" })).status).toBe(404);
    expect((await call("/api/admin/products/nope/availability", "PATCH", { is_available: true })).status).toBe(404);
    expect((await call("/api/admin/products/nope", "DELETE")).status).toBe(404);
  });

  it("updates and deletes products", async () => {
    const { call } = await setup();
    const { product: p } = await (await call("/api/admin/products", "POST", product)).json() as any;
    const put = await call(`/api/admin/products/${p.id}`, "PUT", { price_cents: 4500 });
    expect(put.status).toBe(200);
    expect((await put.json() as any).product).toMatchObject({ price_cents: 4500, name: "Bolsa Tote" });
    const del = await call(`/api/admin/products/${p.id}`, "DELETE");
    expect(del.status).toBe(200);
    expect(await del.json() as any).toEqual({ deleted: true });
    expect((await call(`/api/admin/products/${p.id}`, "DELETE")).status).toBe(404);
  });

  it("PUT with a partial body preserves variations, tags and is_available", async () => {
    const { call } = await setup();
    const { product: p } = await (await call("/api/admin/products", "POST", { ...product, tags: ["aco-inox"] })).json() as any;
    await call(`/api/admin/products/${p.id}/availability`, "PATCH", { is_available: false });
    const res = await call(`/api/admin/products/${p.id}`, "PUT", { price_cents: 4500 });
    expect(res.status).toBe(200);
    expect((await res.json() as any).product).toMatchObject({
      price_cents: 4500, variations: ["Marrom", "Preta"], tags: ["aco-inox"], is_available: false,
    });
  });

  it("does not leak connection strings in logs", async () => {
    const app = createApp({ getRepo: () => { throw new Error("fail postgresql://u:SECRETPASS@host/db"); } });
    const logs: unknown[][] = [];
    const orig = console.error;
    console.error = (...a: unknown[]) => { logs.push(a); };
    try {
      expect((await app.request("/api/catalog", {}, devEnv)).status).toBe(500);
    } finally {
      console.error = orig;
    }
    expect(logs.length).toBe(1);
    expect(JSON.stringify(logs)).not.toContain("SECRETPASS");
  });

  it("updates settings (PUT) and exposes them in the public catalog", async () => {
    const { call, app } = await setup();
    const res = await call("/api/admin/settings", "PUT", {
      whatsapp_number: "  (89) 99999-1234 ", promo_banner: "Frete grátis hoje", promo_banner_active: true,
    });
    expect(res.status).toBe(200);
    const { settings } = await res.json() as any;
    expect(settings).toMatchObject({ whatsapp_number: "(89) 99999-1234", promo_banner_active: true });
    const pub = await (await app.request("/api/catalog", {}, devEnv)).json() as any;
    expect(pub.settings.promo_banner).toBe("Frete grátis hoje");
    const cleared = await (await call("/api/admin/settings", "PUT", { whatsapp_number: "  " })).json() as any;
    expect(cleared.settings.whatsapp_number).toBeNull();
  });

  it("upload-signature: 503 in production without Cloudinary secrets, signed with them", async () => {
    const { call } = await setup(prodEnv);
    const res = await call("/api/admin/upload-signature", "POST", undefined, prodEnv);
    expect(res.status).toBe(503);
    expect(JSON.stringify(await res.json() as any)).not.toContain("dev_stub");

    const cloudEnv = {
      ...(prodEnv as object), CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "key", CLOUDINARY_API_SECRET: "shh",
    } as never;
    const ok = await call("/api/admin/upload-signature", "POST", undefined, cloudEnv);
    expect(ok.status).toBe(200);
    expect(await ok.json() as any).toMatchObject({ mode: "cloudinary", cloud_name: "demo", api_key: "key", folder: "arretada-bijus" });
  });
});

describe("cloudinary helpers", () => {
  it("signs folder+timestamp with SHA-1 hex (Cloudinary reference vector)", async () => {
    // sha1("folder=arretada-bijus&timestamp=1700000000shh")
    const expected = await crypto.subtle
      .digest("SHA-1", new TextEncoder().encode("folder=arretada-bijus&timestamp=1700000000shh"))
      .then((d) => [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join(""));
    const sig = await signCloudinaryUpload({ timestamp: 1700000000, folder: "arretada-bijus" }, "shh");
    expect(sig).toBe(expected);
    expect(sig).toMatch(/^[0-9a-f]{40}$/);
  });

  it("never falls back to dev_stub outside development, even with partial credentials", async () => {
    await expect(buildUploadSignatureResponse({ CLOUDINARY_CLOUD_NAME: "x" } as never)).rejects.toThrow();
    await expect(buildUploadSignatureResponse({ ENVIRONMENT: "production" } as never)).rejects.toThrow();
    expect(await buildUploadSignatureResponse({ ENVIRONMENT: "development" } as never)).toEqual({
      mode: "dev_stub", fallback_url: "/seed/placeholder-product.jpg",
    });
    const r = await buildUploadSignatureResponse(
      { CLOUDINARY_CLOUD_NAME: "c", CLOUDINARY_API_KEY: "k", CLOUDINARY_API_SECRET: "s" } as never, 123,
    );
    expect(r).toMatchObject({ mode: "cloudinary", timestamp: 123 });
  });
});
