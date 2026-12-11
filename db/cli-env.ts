/// <reference types="node" />
// APENAS para scripts CLI (db:migrate / db:seed). Nunca importar em functions/ ou repository.
import { existsSync } from "node:fs";

/** Carrega `.env` e `.dev.vars` (se existirem) sem sobrescrever variáveis já definidas. */
export function loadLocalEnv(): void {
  for (const file of [".env", ".dev.vars"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Variável de ambiente ausente: ${name} (defina em .env, .dev.vars ou no shell)`);
    process.exit(1);
  }
  return value;
}
