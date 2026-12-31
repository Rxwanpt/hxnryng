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
  if (tursoUrl) {
    const authToken = cleanTursoVal(process.env.TURSO_AUTH_TOKEN, "TURSO_AUTH_TOKEN") || undefined;
    return {
      url: tursoUrl,
      ...(authToken ? { authToken } : {}),
      isRemote: true,
    };
  }

  const envDb = cleanTursoVal(process.env.DATABASE_URL, "DATABASE_URL");
  if (
    envDb &&
    (envDb.startsWith("libsql://") ||
      envDb.startsWith("https://") ||
      envDb.startsWith("http://"))
  ) {
    const authToken = cleanTursoVal(process.env.TURSO_AUTH_TOKEN, "TURSO_AUTH_TOKEN") || undefined;
    return {
      url: envDb,
      ...(authToken ? { authToken } : {}),
      isRemote: true,
    };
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
  const t0 = Date.now();
  const cfg = resolveLibSqlConfig();
  console.log(`[INIT] Connecting to ${cfg.isRemote ? "Turso Cloud" : cfg.url}...`);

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
      console.log(`[INIT] Verified schema (${statements.length} DDL statements).`);
    }

    const res = await client.execute('SELECT COUNT(*) AS cnt FROM "CompanySetting"');
    const count = Number(res.rows[0]?.cnt ?? res.rows[0]?.[0] ?? 0);

    if (count > 0) {
      console.log(`[INIT] Database ready (${Date.now() - t0}ms).`);
      return;
    }

    const fastSeedPath = path.resolve(process.cwd(), "prisma", "fast-seed.json");
    if (!fs.existsSync(fastSeedPath)) {
      console.warn("[INIT] fast-seed.json not found, skipping initial seed.");
      return;
    }

    console.log("[INIT] Empty database detected — applying fast-seed.json...");
    const tables = JSON.parse(fs.readFileSync(fastSeedPath, "utf8"));
    let seededRows = 0;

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
        seededRows += chunk.length;
      }
    }

    console.log(
      `[INIT] Fast seed completed: ${seededRows} rows in ${Date.now() - t0}ms.`
    );
  } finally {
    client.close();
  }
}

main().catch((err) => {
  console.error("[INIT WARNING] Non-fatal init error, proceeding to start server:", err);
});
