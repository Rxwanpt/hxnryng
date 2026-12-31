import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildCustomerOrderByFromParams,
  buildCustomerWhereFromParams,
} from "@/lib/customer-query";
import { generateCustomersExcelBuffer } from "@/lib/excel-processor";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tab = searchParams.get("tab") || "active";
    const where = buildCustomerWhereFromParams(searchParams);
    const orderBy = buildCustomerOrderByFromParams(searchParams);

    const records = await prisma.vehicleCustomer.findMany({
      where,
      orderBy,
    });

    const title =
      tab === "active"
        ? "Danh sách Khách hàng Đang chăm sóc"
        : "Tổng Danh sách Khách hàng";

    const buffer = await generateCustomersExcelBuffer(records, title);

    const dateTag = new Date().toISOString().slice(0, 10);
    const fileName =
      tab === "active"
        ? `CRM_KH_Dang_Cham_${dateTag}.xlsx`
        : `CRM_Tong_DSKH_${dateTag}.xlsx`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/excel/export error:", error);
    return NextResponse.json(
      { error: "Lỗi khi xuất file báo cáo Excel" },
      { status: 500 }
    );
  }
}
