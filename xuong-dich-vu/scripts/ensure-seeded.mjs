import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

function cleanTursoVal(raw, key) {
  return String(raw || "")
    .trim()
    .replace(new RegExp(`^${key}\\s*[:=]\\s*`, "i"), "")
    .replace(/[\s"']+/g, "");
}

function resolveLibSqlConfig() {
  const tursoUrl = cleanTursoVal(process.env.TURSO_DATABASE_URL, "TURSO_DATABASE_URL");
  const authToken = cleanTursoVal(process.env.TURSO_AUTH_TOKEN, "TURSO_AUTH_TOKEN");
  if (tursoUrl && authToken) {
    return { url: tursoUrl, authToken, isRemote: true };
  }

  const envDb = cleanTursoVal(process.env.DATABASE_URL, "DATABASE_URL");
  if (
    envDb &&
    authToken &&
    (envDb.startsWith("libsql://") ||
      envDb.startsWith("https://") ||
      envDb.startsWith("http://"))
  ) {
    return { url: envDb, authToken, isRemote: true };
  }

  let filePath;
  if (envDb && envDb.startsWith("file:")) {
    const rawPath = envDb.slice("file:".length);
    filePath = path.isAbsolute(rawPath)
      ? rawPath
      : path.resolve(process.cwd(), rawPath);
  } else {
    filePath = path.resolve(process.cwd(), "data", "xuong_dich_vu.db");
  }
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
  const client = createClient({
    url: cfg.url,
    ...(cfg.authToken ? { authToken: cfg.authToken } : {}),
  });

  try {
    const sqlPath = path.resolve(process.cwd(), "prisma", "turso-init.sql");
    const statements = splitSqlStatements(fs.readFileSync(sqlPath, "utf8"));

    if (statements.length > 0) {
      const batchSize = 40;
      for (let i = 0; i < statements.length; i += batchSize) {
        await client.batch(statements.slice(i, i + batchSize), "write");
      }
    }

    const res = await client.execute('SELECT COUNT(*) AS cnt FROM "CompanySetting"');
    const count = Number(res.rows[0]?.cnt ?? res.rows[0]?.[0] ?? 0);
    if (count > 0) {
      return;
    }

    const fastSeedPath = path.resolve(process.cwd(), "prisma", "fast-seed.json");
    if (!fs.existsSync(fastSeedPath)) {
      return;
    }

    const tables = JSON.parse(fs.readFileSync(fastSeedPath, "utf8"));
    for (const entry of tables) {
      const colList = entry.cols.map((c) => `"${c}"`).join(", ");
      const placeholders = entry.cols.map(() => "?").join(", ");
      const sql = `INSERT OR IGNORE INTO "${entry.table}" (${colList}) VALUES (${placeholders})`;

      for (let i = 0; i < entry.rows.length; i += 40) {
        const chunk = entry.rows.slice(i, i + 40);
        const batch = [
          "PRAGMA foreign_keys = OFF",
          ...chunk.map((args) => ({ sql, args })),
        ];
        await client.batch(batch, "write");
      }
    }
  } finally {
    client.close();
  }
}

main().catch((err) => {
  process.stderr.write(`Seed check warning: ${err?.message || err}\n`);
});
