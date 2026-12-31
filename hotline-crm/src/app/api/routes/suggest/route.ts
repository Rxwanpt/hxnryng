import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { suggestRouteCode } from "@/lib/route-matcher";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const province = searchParams.get("province") || "";
    const district = searchParams.get("district") || "";
    const address = searchParams.get("address") || "";
    const licensePlate = searchParams.get("plate") || "";

    const rules = await prisma.routeConfig.findMany({
      orderBy: [{ route_group: "asc" }, { id: "asc" }],
    });

    const suggestion = suggestRouteCode(
      { province, district, address, licensePlate },
      rules
    );

    return NextResponse.json(suggestion);
  } catch (error) {
    console.error("GET /api/routes/suggest error:", error);
    return NextResponse.json(
      { error: "Lỗi khi tra cứu gợi ý tuyến đường" },
      { status: 500 }
    );
  }
}
