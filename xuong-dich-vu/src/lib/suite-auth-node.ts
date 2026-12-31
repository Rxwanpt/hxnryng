import fs from "fs";
import path from "path";
import type { NextRequest, NextResponse } from "next/server";
import { SUITE_COOKIE_NAME } from "./suite-auth-edge";

const failedAttempts = new Map<string, number[]>();
const MAX_FAILS = 10;
const WINDOW_MS = 5 * 60 * 1000;

function readRootEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  const envPath = path.resolve(process.cwd(), "..", ".env");
  try {
    if (!fs.existsSync(envPath)) return out;
    const raw = fs.readFileSync(envPath, "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const idx = trimmed.indexOf("=");
      const k = trimmed.slice(0, idx).trim();
      const v = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      out[k] = v;
    }
  } catch {
    // ignore
  }
  return out;
}

export function getSuiteEnv(key: string, fallback = ""): string {
  if (typeof process.env[key] === "string") {
    return process.env[key] as string;
  }
  const disk = readRootEnv();
  return typeof disk[key] === "string" ? disk[key] : fallback;
}

export function getSuiteConfig() {
  const password = (
    getSuiteEnv("XUONG_ACCESS_PASSWORD", "").trim() ||
    getSuiteEnv("DONGNAM_ACCESS_PASSWORD", "").trim()
  );
  const secret =
    getSuiteEnv("DONGNAM_AUTH_SECRET", "").trim() ||
    "dongnam-default-fallback-secret-change-me";
  const hoursRaw = Number(getSuiteEnv("DONGNAM_SESSION_HOURS", "24"));
  const sessionHours = Number.isFinite(hoursRaw) && hoursRaw >= 1 && hoursRaw <= 720 ? hoursRaw : 24;
  const cookieDomain = getSuiteEnv("DONGNAM_COOKIE_DOMAIN", "").trim() || undefined;
  const cookieSecureFlag = getSuiteEnv("DONGNAM_COOKIE_SECURE", "").trim().toLowerCase();
  const rawPortal = getSuiteEnv("PORTAL_PUBLIC_URL", "").trim().replace(/\/+$/, "");
  const portalUrl =
    rawPortal.includes("quantri-portal") || rawPortal.includes("dongnam-portal")
      ? "https://hxnryng.onrender.com"
      : rawPortal && !rawPortal.startsWith("http://") && !rawPortal.startsWith("https://")
        ? `https://${rawPortal}`
        : rawPortal;
  return {
    password,
    secret,
    sessionHours,
    cookieDomain,
    cookieSecureFlag,
    portalUrl,
    lockEnabled: Boolean(password),
  };
}

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return (fwd.split(",")[0] ?? "").trim() || "local";
  return req.headers.get("x-real-ip") || "local";
}

export function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (failedAttempts.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  failedAttempts.set(ip, recent);
  return recent.length >= MAX_FAILS;
}

export function recordFail(ip: string): void {
  const recent = failedAttempts.get(ip) || [];
  recent.push(Date.now());
  failedAttempts.set(ip, recent);
}

export function clearFails(ip: string): void {
  failedAttempts.delete(ip);
}

export function isSecureCookie(req: NextRequest, flag: string): boolean {
  if (flag === "true") return true;
  if (flag === "false") return false;
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "");
  return proto === "https";
}

export function setSuiteCookieOnResponse(
  res: NextResponse,
  req: NextRequest,
  token: string,
  maxAge: number
) {
  const cfg = getSuiteConfig();
  res.cookies.set({
    name: SUITE_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(req, cfg.cookieSecureFlag),
    path: "/",
    maxAge,
  });
}

export function clearSuiteCookieOnResponse(res: NextResponse, req: NextRequest) {
  const cfg = getSuiteConfig();
  res.cookies.set({
    name: SUITE_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(req, cfg.cookieSecureFlag),
    path: "/",
    maxAge: 0,
  });
}
