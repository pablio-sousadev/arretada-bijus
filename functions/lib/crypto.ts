// Somente Web Crypto (crypto.subtle / getRandomValues): roda em Workers e Node 20+.
const ITERATIONS = 100_000; // limite máximo do PBKDF2 no Cloudflare Workers
const enc = new TextEncoder();

export interface SessionPayload {
  sub: string;
  email: string;
  /** Expiração em segundos desde a epoch (Unix time). */
  exp: number;
}

function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(value: string): Uint8Array | null {
  try {
    const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

/** Formato: `pbkdf2$<iterações>$<salt b64url>$<hash b64url>`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toB64Url(salt)}$${toB64Url(hash)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [scheme, iterRaw, saltRaw, hashRaw] = storedHash.split("$");
  const iterations = Number(iterRaw);
  if (scheme !== "pbkdf2" || !Number.isInteger(iterations) || iterations < 1 || iterations > ITERATIONS) return false;
  const salt = fromB64Url(saltRaw ?? "");
  const expected = fromB64Url(hashRaw ?? "");
  if (!salt || !expected) return false;
  return timingSafeEqual(await pbkdf2(password, salt, iterations), expected);
}

function hmacKey(secret: string, usage: "sign" | "verify"): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
}

/** Token: `<payload b64url>.<assinatura HMAC-SHA256 b64url>`. */
export async function signSessionToken(payload: SessionPayload, secret: string): Promise<string> {
  const body = toB64Url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret, "sign"), enc.encode(body));
  return `${body}.${toB64Url(new Uint8Array(sig))}`;
}

export async function verifySessionToken(token: string, secret: string): Promise<SessionPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 2 || !secret) return null;
  const [body, sigRaw] = parts as [string, string];
  const sig = fromB64Url(sigRaw);
  if (!sig) return null;
  // subtle.verify compara em tempo constante.
  const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret, "verify"), sig as BufferSource, enc.encode(body));
  if (!ok) return null;
  const raw = fromB64Url(body);
  if (!raw) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(raw)) as Partial<SessionPayload>;
    if (typeof p.sub !== "string" || typeof p.email !== "string" || typeof p.exp !== "number") return null;
    if (p.exp <= Math.floor(Date.now() / 1000)) return null;
    return { sub: p.sub, email: p.email, exp: p.exp };
  } catch {
    return null;
  }
}
