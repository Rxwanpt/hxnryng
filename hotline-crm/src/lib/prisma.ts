import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

export function cleanTursoVal(raw: string | undefined, key: string): string {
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
  if (
    envDb &&
    authToken &&
    (envDb.startsWith("libsql://") ||
      envDb.startsWith("https://") ||
      envDb.startsWith("http://"))
  ) {
    return { url: envDb, authToken };
  }

  let filePath: string;
  if (envDb && envDb.startsWith("file:")) {
    const rawPath = envDb.slice("file:".length);
    if (path.isAbsolute(rawPath)) {
      filePath = rawPath;
    } else {
      const prismaRel = path.resolve(process.cwd(), "prisma", rawPath);
      const rootRel = path.resolve(process.cwd(), rawPath);
      filePath = fs.existsSync(prismaRel)
        ? prismaRel
        : fs.existsSync(rootRel)
          ? rootRel
          : prismaRel;
    }
  } else {
    filePath = path.resolve(process.cwd(), "prisma", "dev.db");
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return { url: `file:${filePath}` };
}

const READ_ONLY_ACTIONS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
  "queryRaw",
]);

const readCache = new Map<string, { exp: number; data: unknown }>();
const MAX_CACHE_ENTRIES = 24;

export function clearCrmReadCache(): void {
  readCache.clear();
}

export function getCrmReadCache<T>(key: string): T | undefined {
  const hit = readCache.get(key);
  if (hit && hit.exp > Date.now()) {
    return hit.data as T;
  }
  return undefined;
}

export function setCrmReadCache<T>(key: string, data: T, ttlMs: number): void {
  if (readCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = readCache.keys().next().value;
    if (oldest !== undefined) readCache.delete(oldest);
  }
  readCache.set(key, { exp: Date.now() + ttlMs, data });
}

export async function withCrmReadCache<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const hit = readCache.get(key);
  if (hit && hit.exp > now) {
    return hit.data as T;
  }
  const data = await loader();
  if (readCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = readCache.keys().next().value;
    if (oldest !== undefined) readCache.delete(oldest);
  }
  readCache.set(key, { exp: now + ttlMs, data });
  return data;
}

function createPrismaClient(): PrismaClient {
  const adapter = new PrismaLibSQL(resolveLibSqlConfig());
  const base = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ operation, args, query }) {
          const result = await query(args);
          if (!READ_ONLY_ACTIONS.has(operation)) {
            readCache.clear();
          }
          return result;
        },
      },
    },
  }) as unknown as PrismaClient;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
