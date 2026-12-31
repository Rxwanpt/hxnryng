import { NextRequest, NextResponse } from "next/server";
import { verifyAppPassword } from "@/lib/suite-auth-db";
import { createSuiteToken } from "@/lib/suite-auth-edge";
import {
  clearFails,
  getClientIp,
  getSuiteConfig,
  isRateLimited,
  recordFail,
  setSuiteCookieOnResponse,
} from "@/lib/suite-auth-node";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: "Nhập sai quá nhiều lần. Vui lòng thử lại sau 5 phút." },
      { status: 429 }
    );
  }

  const cfg = getSuiteConfig();
  let password = "";
  try {
    const body = await req.json();
    password = String(body?.password ?? "");
  } catch {
    password = "";
  }

  const check = await verifyAppPassword(password);
  if (!check.ok) {
    recordFail(ip);
    return NextResponse.json(
      { ok: false, error: "Mật khẩu không đúng. Vui lòng thử lại." },
      { status: 401 }
    );
  }

  clearFails(ip);
  const { token, maxAge } = await createSuiteToken(
    check.pwVersion,
    cfg.secret,
    cfg.sessionHours
  );
  const res = NextResponse.json({ ok: true });
  setSuiteCookieOnResponse(res, req, token, maxAge);
  return res;
}
