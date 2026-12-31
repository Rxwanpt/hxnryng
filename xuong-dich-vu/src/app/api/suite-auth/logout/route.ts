import { NextRequest, NextResponse } from "next/server";
import { clearSuiteCookieOnResponse } from "@/lib/suite-auth-node";

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  clearSuiteCookieOnResponse(res, req);
  return res;
}
