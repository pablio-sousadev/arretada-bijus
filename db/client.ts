import { neon } from "@neondatabase/serverless";

/** Cliente SQL HTTP do Neon (sem TCP, compatível com Cloudflare Workers). */
export function createSql(databaseUrl: string) {
  if (!databaseUrl) throw new Error("DATABASE_URL não configurada");
  // Nunca inclua `databaseUrl` em mensagens de erro: contém a senha.
  let valid = false;
  try {
    const u = new URL(databaseUrl);
    valid = (u.protocol === "postgres:" || u.protocol === "postgresql:") && !!u.username && !!u.hostname;
  } catch {
    valid = false;
  }
  if (!valid) throw new Error("DATABASE_URL inválida");
  return neon(databaseUrl);
}

export type Sql = ReturnType<typeof createSql>;
