import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

function resolveLibSqlConfig() {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  if (tursoUrl) {
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;
    return { url: tursoUrl, ...(authToken ? { authToken } : {}), isRemote: true };
  }
  const envDb = process.env.DATABASE_URL?.trim();
  if (
    envDb &&
    (envDb.startsWith("libsql://") ||
      envDb.startsWith("https://") ||
      envDb.startsWith("http://"))
  ) {
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;
    return { url: envDb, ...(authToken ? { authToken } : {}), isRemote: true };
  }
  const filePath = path.resolve(process.cwd(), "prisma", "dev.db");
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return { url: `file:${filePath}`, isRemote: false };
}

function splitSqlStatements(sqlText) {
  const stripped = sqlText
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  return stripped
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

async function main() {
  const cfg = resolveLibSqlConfig();
  console.log(`[CRM-INIT] Connecting to ${cfg.isRemote ? "Turso Cloud" : cfg.url}...`);
  const client = createClient({
    url: cfg.url,
    ...(cfg.authToken ? { authToken: cfg.authToken } : {}),
  });
  try {
    const sqlPath = path.resolve(process.cwd(), "prisma", "turso-init.sql");
    const statements = splitSqlStatements(fs.readFileSync(sqlPath, "utf8"));
    if (statements.length > 0) {
      await client.batch(statements, "write");
      console.log(`[CRM-INIT] Verified CRM schema (${statements.length} DDL statements).`);
    }
    const res = await client.execute('SELECT COUNT(*) AS cnt FROM "vehicles_customers"');
    const count = Number(res.rows[0]?.cnt ?? res.rows[0]?.[0] ?? 0);
    console.log(`[CRM-INIT] vehicles_customers count = ${count}`);
  } finally {
    client.close();
  }
}

main().catch((err) => {
  console.error("[CRM-INIT] Non-fatal init error, proceeding to start server:", err);
});
