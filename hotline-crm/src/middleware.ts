import { NextResponse, type NextRequest } from "next/server";
import { SUITE_COOKIE_NAME, verifySuiteToken } from "./lib/suite-auth-edge";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (
    pathname === "/suite-login" ||
    pathname === "/api/health" ||
    pathname.startsWith("/api/suite-auth/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/images/") ||
    pathname === "/favicon.ico" ||
    pathname === "/favicon.svg"
  ) {
    return NextResponse.next();
  }

  const password = (
    (process.env.CRM_ACCESS_PASSWORD || "").trim() ||
    (process.env.DONGNAM_ACCESS_PASSWORD || "").trim()
  );
  if (!password) {
    return NextResponse.next();
  }

  const secret =
    (process.env.DONGNAM_AUTH_SECRET || "").trim() ||
    "dongnam-default-fallback-secret-change-me";
  const token = request.cookies.get(SUITE_COOKIE_NAME)?.value;
  const ok = await verifySuiteToken(token, secret);

  if (!ok) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để truy cập." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/suite-login", request.url);
    loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|favicon.svg).*)"],
};
