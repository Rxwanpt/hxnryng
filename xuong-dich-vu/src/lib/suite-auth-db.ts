import crypto from "crypto";
import { prisma } from "./prisma";
import { verifySuitePasswordConstantTime } from "./suite-auth-edge";
import { getSuiteConfig } from "./suite-auth-node";

const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_KEYLEN = 32;

let tableReadyPromise: Promise<void> | null = null;

async function ensureAuthTable(): Promise<void> {
  if (!tableReadyPromise) {
    tableReadyPromise = prisma
      .$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS app_access_auth (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          password_hash TEXT NOT NULL,
          pw_version TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `)
      .then(() => undefined)
      .catch((err) => {
        tableReadyPromise = null;
        throw err;
      });
  }
  await tableReadyPromise;
}

export function hashPasswordPbkdf2(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, "sha256")
    .toString("hex");
  return `pbkdf2$${salt}$${derived}`;
}

export function verifyPasswordPbkdf2(password: string, stored: string): boolean {
  const parts = stored.split("$");
  const scheme = parts[0];
  const salt = parts[1];
  const expectedHex = parts[2];
  if (parts.length !== 3 || scheme !== "pbkdf2" || !salt || !expectedHex) {
    return false;
  }
  try {
    const derived = crypto.pbkdf2Sync(
      password,
      salt,
      PBKDF2_ITERATIONS,
      PBKDF2_KEYLEN,
      "sha256"
    );
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export interface AppAuthState {
  lockEnabled: boolean;
  hasDbPassword: boolean;
  passwordHash?: string;
  fallbackPassword?: string;
  pwVersion: string;
}

export async function getAppAuthState(): Promise<AppAuthState> {
  const cfg = getSuiteConfig();
  try {
    await ensureAuthTable();
    const rows = await prisma.$queryRaw<
      Array<{ password_hash: string; pw_version: string }>
    >`SELECT password_hash, pw_version FROM app_access_auth WHERE id = 1 LIMIT 1`;
    const row = rows[0];
    if (row && row.password_hash && row.pw_version) {
      return {
        lockEnabled: true,
        hasDbPassword: true,
        passwordHash: row.password_hash,
        pwVersion: row.pw_version,
      };
    }
  } catch (err) {
    console.error("[Xuong suite-auth-db] read failed, falling back to env:", err);
  }

  if (cfg.password) {
    const envVersion =
      "env_" +
      crypto
        .createHash("sha256")
        .update(cfg.password)
        .digest("hex")
        .slice(0, 12);
    return {
      lockEnabled: true,
      hasDbPassword: false,
      fallbackPassword: cfg.password,
      pwVersion: envVersion,
    };
  }

  return {
    lockEnabled: false,
    hasDbPassword: false,
    pwVersion: "none",
  };
}

export async function verifyAppPassword(
  input: string
): Promise<{ ok: boolean; pwVersion: string; lockEnabled: boolean }> {
  const state = await getAppAuthState();
  if (!state.lockEnabled) {
    return { ok: true, pwVersion: state.pwVersion, lockEnabled: false };
  }
  const ok =
    state.hasDbPassword && state.passwordHash
      ? verifyPasswordPbkdf2(input, state.passwordHash)
      : verifySuitePasswordConstantTime(input, state.fallbackPassword ?? "");
  return { ok, pwVersion: state.pwVersion, lockEnabled: true };
}

export async function saveAppPassword(
  newPassword: string
): Promise<{ pwVersion: string }> {
  await ensureAuthTable();
  const passwordHash = hashPasswordPbkdf2(newPassword);
  const pwVersion = crypto.randomBytes(8).toString("hex");
  const updatedAt = new Date().toISOString();
  await prisma.$executeRaw`
    INSERT INTO app_access_auth (id, password_hash, pw_version, updated_at)
    VALUES (1, ${passwordHash}, ${pwVersion}, ${updatedAt})
    ON CONFLICT(id) DO UPDATE SET
      password_hash = excluded.password_hash,
      pw_version = excluded.pw_version,
      updated_at = excluded.updated_at
  `;
  return { pwVersion };
}
