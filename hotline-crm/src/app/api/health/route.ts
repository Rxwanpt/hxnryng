import { NextResponse } from "next/server";
import { hasTursoCredentials } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "CRMHotline",
    storage: hasTursoCredentials() ? "turso" : "sqlite",
  });
}
