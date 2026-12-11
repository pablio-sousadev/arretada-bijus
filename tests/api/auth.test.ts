import { describe, it, expect } from "vitest";
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from "../../functions/lib/crypto";
import { createInMemoryRepository } from "../../db/repository";
import { createApp } from "../../functions/api/[[route]]";

const SECRET = "test-secret-32-chars-minimum-12345";
const env = { ADMIN_AUTH_SECRET: SECRET } as never;
const json = (body: unknown, extra: Record<string, string> = {}) => ({
  method: "POST",
  headers: { "Content-Type": "application/json", ...extra },
  body: JSON.stringify(body),
});

async function setup() {
  const repo = createInMemoryRepository();
  await repo.upsertAdminUser("dona@arretadabijus.com", await hashPassword("SenhaForte123"));
  return createApp({ getRepo: () => repo });
}

describe("crypto", () => {
  it("hashes with random salt and verifies in PBKDF2 format", async () => {
    const a = await hashPassword("SenhaForte123");
    const b = await hashPassword("SenhaForte123");
    expect(a).not.toBe(b);
    expect(a.startsWith("pbkdf2$100000$")).toBe(true);
    expect(await verifyPassword("SenhaForte123", a)).toBe(true);
    expect(await verifyPassword("Errada", a)).toBe(false);
    expect(await verifyPassword("x", "garbage")).toBe(false);
    expect(await verifyPassword("x", "pbkdf2$999999999$aa$bb")).toBe(false);
  });

  it("signs and verifies session tokens; rejects tampered, wrong secret and expired", async () => {
    const exp = Math.floor(Date.now() / 1000) + 60;
    const token = await signSessionToken({ sub: "1", email: "a@b.com", exp }, SECRET);
    expect(await verifySessionToken(token, SECRET)).toEqual({ sub: "1", email: "a@b.com", exp });
    expect(await verifySessionToken(token, "other-secret")).toBeNull();
    expect(await verifySessionToken(token + "x", SECRET)).toBeNull();
    const [body, sig] = token.split(".");
    const forged = btoa(JSON.stringify({ sub: "1", email: "evil@b.com", exp })).replace(/=+$/, "");
    expect(await verifySessionToken(`${forged}.${sig}`, SECRET)).toBeNull();
    expect(await verifySessionToken(`${body}`, SECRET)).toBeNull();
    expect(await verifySessionToken("tampered.token", SECRET)).toBeNull();
    const expired = await signSessionToken({ sub: "1", email: "a@b.com", exp: Math.floor(Date.now() / 1000) - 1 }, SECRET);
    expect(await verifySessionToken(expired, SECRET)).toBeNull();
  });
});

describe("admin auth routes", () => {
  it("rejects unauthenticated or tampered cookies with 401 and accepts valid login", async () => {
    const app = await setup();
    expect((await app.request("/api/admin/products", {}, env)).status).toBe(401);
    expect(
      (await app.request("/api/admin/me", { headers: { Cookie: "arretada_session=tampered.token" } }, env)).status,
    ).toBe(401);

    const login = await app.request("/api/admin/login", json({ email: " dona@arretadabijus.com ", password: "SenhaForte123" }), env);
    expect(login.status).toBe(200);
    const setCookie = login.headers.get("Set-Cookie") ?? "";
    expect(setCookie).toContain("arretada_session=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).not.toContain("Secure");

    const me = await app.request("/api/admin/me", { headers: { Cookie: setCookie.split(";")[0] } }, env);
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({ admin: { email: "dona@arretadabijus.com" } });
  });

  it("sets Secure only on https", async () => {
    const app = await setup();
    const res = await app.request(
      "https://loja.example/api/admin/login",
      json({ email: "dona@arretadabijus.com", password: "SenhaForte123" }),
      env,
    );
    expect(res.headers.get("Set-Cookie")).toContain("Secure");
  });

  it("returns 401 for wrong password / unknown user and 400 for invalid payload", async () => {
    const app = await setup();
    expect((await app.request("/api/admin/login", json({ email: "dona@arretadabijus.com", password: "x" }), env)).status).toBe(401);
    expect((await app.request("/api/admin/login", json({ email: "ghost@x.com", password: "x" }), env)).status).toBe(401);
    expect((await app.request("/api/admin/login", json({ email: "not-an-email", password: "x" }), env)).status).toBe(400);
    const bad = await app.request("/api/admin/login", { method: "POST", body: "{oops" }, env);
    expect(bad.status).toBe(400);
  });

  it("rejects expired session cookie and missing ADMIN_AUTH_SECRET", async () => {
    const app = await setup();
    const expired = await signSessionToken({ sub: "1", email: "a@b.com", exp: Math.floor(Date.now() / 1000) - 10 }, SECRET);
    expect((await app.request("/api/admin/me", { headers: { Cookie: `arretada_session=${expired}` } }, env)).status).toBe(401);

    const valid = await signSessionToken({ sub: "1", email: "a@b.com", exp: Math.floor(Date.now() / 1000) + 60 }, SECRET);
    const noSecret = await app.request("/api/admin/me", { headers: { Cookie: `arretada_session=${valid}` } }, {} as never);
    expect(noSecret.status).toBe(401);
    const login = await app.request("/api/admin/login", json({ email: "dona@arretadabijus.com", password: "SenhaForte123" }), {} as never);
    expect(login.status).toBe(503);
  });

  it("logout clears the cookie without requiring a session", async () => {
    const app = await setup();
    const res = await app.request("/api/admin/logout", { method: "POST" }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Set-Cookie")).toMatch(/arretada_session=;|Max-Age=0/);
  });

  it("health reflects repository ping and never leaks errors", async () => {
    const ok = await (await setup()).request("/api/health", {}, env);
    expect(ok.status).toBe(200);
    const broken = createApp({ getRepo: () => { throw new Error("boom postgres://secret"); } });
    const res = await broken.request("/api/health", {}, env);
    expect(res.status).toBe(503);
    const catalog = await broken.request("/api/catalog", {}, env);
    expect(catalog.status).toBe(500);
    expect(JSON.stringify(await catalog.json())).not.toContain("secret");
  });
});
