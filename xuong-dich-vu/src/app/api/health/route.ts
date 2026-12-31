import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "ServiceWorkshop",
    storage: process.env.TURSO_DATABASE_URL ? "turso" : "sqlite",
    timestamp: new Date().toISOString(),
  });
}
