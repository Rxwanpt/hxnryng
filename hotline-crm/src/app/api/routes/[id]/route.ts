import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cleanHiddenUnicode } from "@/lib/normalizers";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: "ID không hợp lệ" }, { status: 400 });
    }

    const existing = await prisma.routeConfig.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy cấu hình tuyến" },
        { status: 404 }
      );
    }

    const body = await request.json();
    let districtsJson = existing.districts_json;
    if (Array.isArray(body.districts)) {
      const cleanedList = body.districts
        .map((d: unknown) => cleanHiddenUnicode(d))
        .filter(Boolean);
      districtsJson = JSON.stringify(cleanedList);
    }

    const updated = await prisma.routeConfig.update({
      where: { id },
      data: {
        province_name:
          "province_name" in body && cleanHiddenUnicode(body.province_name)
            ? cleanHiddenUnicode(body.province_name)
            : existing.province_name,
        plate_prefix:
          "plate_prefix" in body
            ? cleanHiddenUnicode(body.plate_prefix) || null
            : existing.plate_prefix,
        workshop_point:
          "workshop_point" in body
            ? cleanHiddenUnicode(body.workshop_point) || null
            : existing.workshop_point,
        districts_json: districtsJson,
        notes:
          "notes" in body
            ? cleanHiddenUnicode(body.notes) || null
            : existing.notes,
      },
    });

    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("PATCH /api/routes/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật cấu hình tuyến" },
      { status: 500 }
    );
  }
}
