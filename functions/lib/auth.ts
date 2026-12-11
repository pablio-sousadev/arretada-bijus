import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { signSessionToken, verifySessionToken, type SessionPayload } from "./crypto";
import type { Env } from "./env";

export const SESSION_COOKIE = "arretada_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type AppVars = { admin: SessionPayload };
type AppContext = Context<{ Bindings: Env; Variables: AppVars }>;

export const unauthorized = (c: Context) =>
  c.json({ error: { code: "UNAUTHORIZED", message: "Sessão inválida ou expirada" } }, 401);

const isHttps = (c: Context) => new URL(c.req.url).protocol === "https:";

export async function startSession(c: AppContext, admin: { id: string; email: string }): Promise<boolean> {
  const secret = c.env?.ADMIN_AUTH_SECRET;
  if (!secret) return false;
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = await signSessionToken({ sub: admin.id, email: admin.email, exp }, secret);
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    secure: isHttps(c),
    maxAge: SESSION_TTL_SECONDS,
  });
  return true;
}

export function endSession(c: AppContext): void {
  deleteCookie(c, SESSION_COOKIE, { path: "/", secure: isHttps(c) });
}

/** 401 se cookie ausente, adulterado, expirado ou se ADMIN_AUTH_SECRET não estiver configurado. */
export const requireAdmin: MiddlewareHandler<{ Bindings: Env; Variables: AppVars }> = async (c, next) => {
  const secret = c.env?.ADMIN_AUTH_SECRET;
  const token = getCookie(c, SESSION_COOKIE);
  if (!secret || !token) return unauthorized(c);
  const session = await verifySessionToken(token, secret);
  if (!session) return unauthorized(c);
  c.set("admin", session);
  await next();
  c.header("Cache-Control", "no-store");
};
