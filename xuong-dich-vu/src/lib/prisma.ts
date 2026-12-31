import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

function cleanTursoVal(raw: string | undefined, key: string): string {
  return (raw ?? "")
    .trim()
    .replace(new RegExp(`^${key}\\s*[:=]\\s*`, "i"), "")
    .replace(/[\s"']+/g, "");
}

export function hasTursoCredentials(): boolean {
  const url = cleanTursoVal(process.env.TURSO_DATABASE_URL, "TURSO_DATABASE_URL");
  const tok = cleanTursoVal(process.env.TURSO_AUTH_TOKEN, "TURSO_AUTH_TOKEN");
  return Boolean(url && tok);
}

function resolveLibSqlConfig(): { url: string; authToken?: string } {
  const tursoUrl = cleanTursoVal(process.env.TURSO_DATABASE_URL, "TURSO_DATABASE_URL");
  const authToken = cleanTursoVal(process.env.TURSO_AUTH_TOKEN, "TURSO_AUTH_TOKEN");
  if (tursoUrl && authToken) {
    return { url: tursoUrl, authToken };
  }

  const envDb = cleanTursoVal(process.env.DATABASE_URL, "DATABASE_URL");
  if (envDb && authToken && (envDb.startsWith("libsql://") || envDb.startsWith("https://") || envDb.startsWith("http://"))) {
    return { url: envDb, authToken };
  }

  let filePath: string;
  if (envDb && envDb.startsWith("file:")) {
    const rawPath = envDb.slice("file:".length);
    filePath = path.isAbsolute(rawPath) ? rawPath : path.resolve(process.cwd(), rawPath);
  } else {
    filePath = path.resolve(process.cwd(), "data", "xuong_dich_vu.db");
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return { url: `file:${filePath}` };
}

function createPrismaClient(): PrismaClient {
  const adapter = new PrismaLibSQL(resolveLibSqlConfig());
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
