import { NextRequest, NextResponse } from "next/server";
import { prisma, withCrmReadCache } from "@/lib/prisma";
import {
  computeLocationTimeMatrix,
  parseMatrixParams,
} from "@/lib/territory-analytics";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const cacheKey = `territories:${searchParams.toString()}`;
    const payload = await withCrmReadCache(cacheKey, 25_000, async () => {
    const params = parseMatrixParams(searchParams);

    const [rawRecords, allCareLogs, allFeedbacks, distinctYears] =
      await Promise.all([
        prisma.vehicleCustomer.findMany({
          where: params.where,
          select: {
            id: true,
            year: true,
            contract_date: true,
            invoice_date: true,
            delivery_date: true,
            brand: true,
            vehicle_model: true,
            address: true,
            district: true,
            province: true,
            route_code: true,
            care_status: true,
            service_status: true,
            last_care_date: true,
            last_care_summary: true,
            operation_notes: true,
          },
        }),
        prisma.careLog.findMany({
          orderBy: { care_date: "desc" },
          select: {
            vehicle_customer_id: true,
            care_content: true,
            has_issue: true,
          },
        }),
        prisma.postServiceFeedback.findMany({
          select: {
            id: true,
            vehicle_customer_id: true,
          },
        }),
        prisma.vehicleCustomer.findMany({
          where: { year: { not: null } },
          distinct: ["year"],
          orderBy: { year: "desc" },
          select: { year: true },
        }),
      ]);

    const logsMap = new Map<
      number,
      Array<{ care_content: string | null; has_issue: boolean }>
    >();
    for (const l of allCareLogs) {
      const arr = logsMap.get(l.vehicle_customer_id);
      if (arr) arr.push(l);
      else logsMap.set(l.vehicle_customer_id, [l]);
    }

    const fbMap = new Map<number, Array<{ id: number }>>();
    for (const f of allFeedbacks) {
      const arr = fbMap.get(f.vehicle_customer_id);
      if (arr) arr.push({ id: f.id });
      else fbMap.set(f.vehicle_customer_id, [{ id: f.id }]);
    }

    const records = rawRecords.map((r) => ({
      ...r,
      care_logs: logsMap.get(r.id) || [],
      post_service_feedbacks: fbMap.get(r.id) || [],
    }));

    const matrix = computeLocationTimeMatrix(records, params);

    return {
      geoLevel: params.geoLevel,
      timeMode: params.timeMode,
      selectedYear: params.selectedYear,
      yearFilterKey: params.yearFilterKey,
      selectedMonth: params.selectedMonth,
      metricMode: params.metricMode,
      availableYears: distinctYears
        .map((y) => y.year)
        .filter((y): y is number => y !== null && y >= 2021),
      ...matrix,
    };
    });

    return NextResponse.json(payload);
  } catch (error) {
    console.error("GET /api/analytics/territories error:", error);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu biểu đồ khu vực" },
      { status: 500 }
    );
  }
}
