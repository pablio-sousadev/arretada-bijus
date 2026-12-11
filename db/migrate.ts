/// <reference types="node" />
import { readFileSync } from "node:fs";
import { createSql } from "./client";
import { loadLocalEnv, requireEnv } from "./cli-env";

loadLocalEnv();
const sql = createSql(requireEnv("DATABASE_URL"));

// O driver HTTP executa um statement por chamada: separa o arquivo por ';'.
const statements = readFileSync(new URL("./schema.sql", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

for (const statement of statements) await sql(statement);
console.log(`Migração aplicada (${statements.length} statements).`);
