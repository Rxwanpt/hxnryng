import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { seedRoutesConfigIfEmpty } from "@/lib/excel-processor";
import { cleanHiddenUnicode } from "@/lib/normalizers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await seedRoutesConfigIfEmpty(prisma);

    const [routes, allCounts, activeCounts] = await Promise.all([
      prisma.routeConfig.findMany({
        orderBy: [{ route_group: "asc" }, { id: "asc" }],
      }),
      prisma.vehicleCustomer.groupBy({
        by: ["route_code"],
        _count: { _all: true },
      }),
      prisma.vehicleCustomer.groupBy({
        by: ["route_code"],
        where: { care_status: { in: ["DANG_CHAM", "KHONG_LAM_PHIEN"] } },
        _count: { _all: true },
      }),
    ]);

    const totalMap: Record<string, number> = {};
    let unassignedTotal = 0;
    for (const c of allCounts) {
      const code = (c.route_code || "").toUpperCase().trim();
      if (!code) unassignedTotal += c._count._all;
      else totalMap[code] = (totalMap[code] || 0) + c._count._all;
    }

    const activeMap: Record<string, number> = {};
    for (const c of activeCounts) {
      const code = (c.route_code || "").toUpperCase().trim();
      if (code) activeMap[code] = (activeMap[code] || 0) + c._count._all;
    }

    const items = routes.map((r) => {
      let districts: string[] = [];
      try {
        districts = r.districts_json ? JSON.parse(r.districts_json) : [];
      } catch {
        districts = [];
      }
      const code = r.route_code.toUpperCase().trim();
      return {
        ...r,
        districts,
        totalCustomers: totalMap[code] || 0,
        activeCustomers: activeMap[code] || 0,
      };
    });

    return NextResponse.json({
      items,
      unassignedTotal,
    });
  } catch (error) {
    console.error("GET /api/routes error:", error);
    return NextResponse.json(
      { error: "Lỗi khi tải danh mục tuyến đường" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const routeCode = cleanHiddenUnicode(body.route_code).toUpperCase();
    const provinceName = cleanHiddenUnicode(body.province_name);
    const routeGroup = parseInt(String(body.route_group || "7"), 10);

    if (!routeCode || !provinceName) {
      return NextResponse.json(
        { error: "Mã tuyến và tên Tỉnh/Điểm xưởng là bắt buộc" },
        { status: 400 }
      );
    }

    const districts: string[] = Array.isArray(body.districts)
      ? body.districts
          .map((d: unknown) => cleanHiddenUnicode(d))
          .filter(Boolean)
      : [];

    const created = await prisma.routeConfig.create({
      data: {
        route_group: !isNaN(routeGroup) ? routeGroup : 7,
        route_code: routeCode,
        province_name: provinceName,
        plate_prefix: cleanHiddenUnicode(body.plate_prefix) || null,
        workshop_point: cleanHiddenUnicode(body.workshop_point) || null,
        districts_json: JSON.stringify(districts),
        notes: cleanHiddenUnicode(body.notes) || null,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/routes error:", error);
    return NextResponse.json(
      { error: "Không thể thêm mã tuyến mới (mã có thể đã tồn tại)" },
      { status: 500 }
    );
  }
}
