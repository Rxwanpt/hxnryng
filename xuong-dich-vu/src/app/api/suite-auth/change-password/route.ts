import { NextRequest, NextResponse } from "next/server";
import {
  getAppAuthState,
  saveAppPassword,
  verifyAppPassword,
} from "@/lib/suite-auth-db";
import {
  createSuiteToken,
  SUITE_COOKIE_NAME,
  verifySuiteToken,
} from "@/lib/suite-auth-edge";
import {
  getSuiteConfig,
  setSuiteCookieOnResponse,
} from "@/lib/suite-auth-node";

export async function POST(req: NextRequest) {
  const cfg = getSuiteConfig();
  const state = await getAppAuthState();

  if (state.lockEnabled) {
    const token = req.cookies.get(SUITE_COOKIE_NAME)?.value;
    const ok = await verifySuiteToken(token, cfg.secret, state.pwVersion);
    if (!ok) {
      return NextResponse.json(
        {
          ok: false,
          error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        },
        { status: 401 }
      );
    }
  }

  let currentPassword = "";
  let newPassword = "";
  let confirmPassword: string | undefined;
  try {
    const body = await req.json();
    currentPassword = String(body?.currentPassword ?? "");
    newPassword = String(body?.newPassword ?? "");
    confirmPassword =
      body?.confirmPassword !== undefined
        ? String(body.confirmPassword)
        : undefined;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }

  if (state.lockEnabled) {
    const check = await verifyAppPassword(currentPassword);
    if (!check.ok) {
      return NextResponse.json(
        { ok: false, error: "Mật khẩu hiện tại không đúng." },
        { status: 400 }
      );
    }
  }

  if (newPassword.length < 4) {
    return NextResponse.json(
      { ok: false, error: "Mật khẩu mới phải có ít nhất 4 ký tự." },
      { status: 400 }
    );
  }
  if (newPassword.length > 128) {
    return NextResponse.json(
      { ok: false, error: "Mật khẩu mới tối đa 128 ký tự." },
      { status: 400 }
    );
  }
  if (confirmPassword !== undefined && confirmPassword !== newPassword) {
    return NextResponse.json(
      { ok: false, error: "Xác nhận mật khẩu mới không khớp." },
      { status: 400 }
    );
  }

  const { pwVersion } = await saveAppPassword(newPassword);
  const { token, maxAge } = await createSuiteToken(
    pwVersion,
    cfg.secret,
    cfg.sessionHours
  );
  const res = NextResponse.json({
    ok: true,
    message: "Đã đổi mật khẩu truy cập Xưởng Dịch vụ thành công.",
  });
  setSuiteCookieOnResponse(res, req, token, maxAge);
  return res;
}
