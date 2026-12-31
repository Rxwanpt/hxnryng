export const SUITE_COOKIE_NAME = "dn_crm_session";
const TOKEN_PURPOSE = "dn-crm";

function toHex(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += (bytes[i] ?? 0).toString(16).padStart(2, "0");
  }
  return out;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toHex(sig);
}

async function signPayload(
  exp: number,
  pwVersion: string,
  secret: string
): Promise<string> {
  const payload = `${TOKEN_PURPOSE}:${exp}:${pwVersion}`;
  return hmacSha256Hex(secret, payload);
}

export function parseSuiteToken(
  token: string | undefined
): { exp: number; pwVersion: string; sig: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const expStr = parts[0] ?? "";
  const pwVersion = parts[1] ?? "";
  const sig = parts[2] ?? "";
  if (!expStr || !pwVersion || !sig) return null;
  const exp = Number(expStr);
  if (!Number.isInteger(exp) || exp <= Math.floor(Date.now() / 1000)) {
    return null;
  }
  return { exp, pwVersion, sig };
}

export async function createSuiteToken(
  pwVersion: string,
  secret: string,
  ttlHours = 24
): Promise<{ token: string; maxAge: number }> {
  const validHours =
    Number.isFinite(ttlHours) && ttlHours >= 1 && ttlHours <= 720
      ? ttlHours
      : 24;
  const maxAge = Math.floor(validHours * 3600);
  const exp = Math.floor(Date.now() / 1000) + maxAge;
  const sig = await signPayload(exp, pwVersion, secret);
  return { token: `${exp}.${pwVersion}.${sig}`, maxAge };
}

export async function verifySuiteToken(
  token: string | undefined,
  secret: string,
  expectedVersion?: string
): Promise<boolean> {
  const parsed = parseSuiteToken(token);
  if (!parsed) return false;
  if (
    expectedVersion !== undefined &&
    !timingSafeEqualStr(parsed.pwVersion, expectedVersion)
  ) {
    return false;
  }
  const expectedSig = await signPayload(parsed.exp, parsed.pwVersion, secret);
  return timingSafeEqualStr(parsed.sig, expectedSig);
}

export function verifySuitePasswordConstantTime(
  input: string,
  expected: string
): boolean {
  if (!expected) return true;
  return timingSafeEqualStr(input, expected);
}
