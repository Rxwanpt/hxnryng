import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "CRMHotline",
    storage: process.env.TURSO_DATABASE_URL ? "turso" : "sqlite",
  });
}
