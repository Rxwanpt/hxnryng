import { NextRequest, NextResponse } from "next/server";
import { getAppAuthState } from "@/lib/suite-auth-db";
import { SUITE_COOKIE_NAME, verifySuiteToken } from "@/lib/suite-auth-edge";
import {
  clearSuiteCookieOnResponse,
  getSuiteConfig,
} from "@/lib/suite-auth-node";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const cfg = getSuiteConfig();
  const state = await getAppAuthState();
  const token = req.cookies.get(SUITE_COOKIE_NAME)?.value;
  const authenticated = state.lockEnabled
    ? await verifySuiteToken(token, cfg.secret, state.pwVersion)
    : true;

  const res = NextResponse.json({
    authenticated,
    lockEnabled: state.lockEnabled,
    portalUrl: cfg.portalUrl,
  });

  if (state.lockEnabled && !authenticated && token) {
    clearSuiteCookieOnResponse(res, req);
  }

  return res;
}
