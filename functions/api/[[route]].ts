import { Hono } from "hono";
import { handle } from "hono/cloudflare-pages";
import { z } from "zod";
import { createNeonRepository, InvalidCategoryError, type CatalogRepository } from "../../db/repository";
import {
  AdminLoginSchema,
  AvailabilityPatchSchema,
  CreateProductSchema,
  UpdateProductSchema,
  UpdateSettingsSchema,
} from "../../shared/contracts";
import { endSession, requireAdmin, startSession, type AppVars } from "../lib/auth";
import { buildUploadSignatureResponse, UploadNotConfiguredError } from "../lib/cloudinary";
import { hashPassword, verifyPassword } from "../lib/crypto";
import type { Env } from "../lib/env";

type AppDeps = { getRepo?: (env: Env) => CatalogRepository };

/** Remove connection strings/credenciais de mensagens antes de logar. */
const redact = (msg: string) =>
  msg.replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[redacted-url]").replace(/:\/\/[^@\s]+@/g, "://[redacted]@");

const err = (code: string, message: string, details?: unknown) => ({ error: { code, message, details } });

export function createApp(deps: AppDeps = {}) {
  const getRepo =
    deps.getRepo ??
    ((env: Env) => {
      if (!env.DATABASE_URL) throw new Error("DATABASE_URL não configurada");
      return createNeonRepository(env.DATABASE_URL);
    });

  const app = new Hono<{ Bindings: Env; Variables: AppVars }>();

  app.onError((e, c) => {
    if (e instanceof InvalidCategoryError) return c.json(err("INVALID_CATEGORY", "Categoria inexistente"), 400);
    if (e instanceof UploadNotConfiguredError) return c.json(err("UPLOAD_NOT_CONFIGURED", e.message), 503);
    console.error("api error:", e instanceof Error ? redact(e.message) : "unknown"); // sem stack na resposta
    return c.json(err("INTERNAL_ERROR", "Erro interno"), 500);
  });

  /** Lê o JSON e valida; devolve `Response` 400 em payload inválido. */
  async function parse<S extends z.ZodType>(c: { req: { json(): Promise<unknown> }; json: (b: unknown, s: 400) => Response }, schema: S) {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return { error: c.json(err("INVALID_JSON", "Corpo da requisição não é JSON válido"), 400) };
    }
    const result = schema.safeParse(body);
    if (!result.success) {
      return { error: c.json(err("VALIDATION_ERROR", "Dados inválidos", z.flattenError(result.error)), 400) };
    }
    return { data: result.data as z.output<S> };
  }

  // ---- públicas
  app.get("/api/health", async (c) => {
    let ok = false;
    try {
      ok = await getRepo(c.env).ping();
    } catch {
      ok = false;
    }
    return c.json({ ok }, ok ? 200 : 503);
  });

  app.get("/api/catalog", async (c) => c.json(await getRepo(c.env).getCatalog()));

  // ---- auth (registradas ANTES do middleware: o Hono só aplica `use` às rotas registradas depois)
  app.post("/api/admin/login", async (c) => {
    const { data, error } = await parse(c, AdminLoginSchema);
    if (error) return error;
    const admin = await getRepo(c.env).getAdminByEmail(data.email);
    // Sem usuário: gasta o mesmo custo de PBKDF2 para não revelar se o e-mail existe.
    const valid = admin
      ? await verifyPassword(data.password, admin.password_hash)
      : (await hashPassword(data.password), false);
    if (!admin || !valid) return c.json(err("INVALID_CREDENTIALS", "E-mail ou senha incorretos"), 401);
    if (!(await startSession(c, admin))) {
      return c.json(err("AUTH_NOT_CONFIGURED", "Autenticação não configurada"), 503);
    }
    return c.json({ admin: { email: admin.email } });
  });

  app.post("/api/admin/logout", (c) => {
    endSession(c);
    return c.json({ ok: true });
  });

  // ---- protegidas
  app.use("/api/admin/*", requireAdmin);

  app.get("/api/admin/me", (c) => c.json({ admin: { email: c.get("admin").email } }));

  app.get("/api/admin/products", async (c) => c.json({ products: await getRepo(c.env).listAllProducts() }));

  app.post("/api/admin/products", async (c) => {
    const { data, error } = await parse(c, CreateProductSchema);
    if (error) return error;
    return c.json({ product: await getRepo(c.env).createProduct(data) }, 201);
  });

  app.put("/api/admin/products/:id", async (c) => {
    const { data, error } = await parse(c, UpdateProductSchema);
    if (error) return error;
    const product = await getRepo(c.env).updateProduct(c.req.param("id"), data);
    return product ? c.json({ product }) : c.json(err("NOT_FOUND", "Produto não encontrado"), 404);
  });

  app.patch("/api/admin/products/:id/availability", async (c) => {
    const { data, error } = await parse(c, AvailabilityPatchSchema);
    if (error) return error;
    const product = await getRepo(c.env).setProductAvailability(c.req.param("id"), data.is_available);
    return product ? c.json({ product }) : c.json(err("NOT_FOUND", "Produto não encontrado"), 404);
  });

  app.delete("/api/admin/products/:id", async (c) => {
    const { deleted } = await getRepo(c.env).deleteProduct(c.req.param("id"));
    return deleted ? c.json({ deleted: true }) : c.json(err("NOT_FOUND", "Produto não encontrado"), 404);
  });

  app.post("/api/admin/upload-signature", async (c) => c.json(await buildUploadSignatureResponse(c.env)));

  app.put("/api/admin/settings", async (c) => {
    const { data, error } = await parse(c, UpdateSettingsSchema);
    if (error) return error;
    if (typeof data.whatsapp_number === "string") data.whatsapp_number = data.whatsapp_number.trim() || null;
    return c.json({ settings: await getRepo(c.env).updateSettings(data) });
  });

  return app;
}

export const onRequest = handle(createApp());
