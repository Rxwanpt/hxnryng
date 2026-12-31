import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  classifyHotlineRecord,
  extractWardFromAddress,
  parseMatrixParams,
  recordMatchesCellSelection,
} from "@/lib/territory-analytics";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = parseMatrixParams(searchParams);

    const locationKey = searchParams.get("locationKey") || "";
    const wardKey = searchParams.get("wardKey") || "";
    const periodKey = searchParams.get("periodKey") || "";
    const contactFilter = searchParams.get("contactFilter") || "all";
    const qualityCategory = searchParams.get("quality") || "ALL";

    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const pageSize = Math.min(
      100,
      Math.max(5, parseInt(searchParams.get("pageSize") || "10", 10))
    );

    const [rawCandidates, allCareLogs, allFeedbacks] = await Promise.all([
      prisma.vehicleCustomer.findMany({
        where: params.where,
        orderBy: [{ last_care_date: "desc" }, { year: "desc" }, { id: "desc" }],
        select: {
          id: true,
          year: true,
          contract_no: true,
          contract_date: true,
          invoice_date: true,
          delivery_date: true,
          customer_name: true,
          primary_phone: true,
          address: true,
          district: true,
          province: true,
          brand: true,
          vehicle_model: true,
          body_type: true,
          license_plate: true,
          latest_km: true,
          route_code: true,
          care_status: true,
          zalo_status: true,
          service_status: true,
          last_care_date: true,
          last_care_summary: true,
          operation_notes: true,
          general_notes: true,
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
          issue_summary: true,
        },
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

    const fbMap = new Map<
      number,
      Array<{ id: number; issue_summary: string }>
    >();
    for (const f of allFeedbacks) {
      const arr = fbMap.get(f.vehicle_customer_id);
      if (arr) arr.push(f);
      else fbMap.set(f.vehicle_customer_id, [f]);
    }

    const candidates = rawCandidates.map((c) => ({
      ...c,
      care_logs: logsMap.get(c.id) || [],
      post_service_feedbacks: fbMap.get(c.id) || [],
    }));

    const matched = candidates.filter((rec) =>
      recordMatchesCellSelection(rec, params, {
        locationKey: locationKey || undefined,
        wardKey: wardKey || undefined,
        periodKey: periodKey || undefined,
        contactFilter,
        qualityCategory,
      })
    );

    const total = matched.length;
    const paged = matched
      .slice((page - 1) * pageSize, page * pageSize)
      .map((rec) => {
        const fb = classifyHotlineRecord(rec);
        const ward = extractWardFromAddress(
          rec.address,
          rec.district,
          rec.province,
          rec.year
        );
        const latestFeedback =
          rec.post_service_feedbacks?.[0]?.issue_summary ||
          rec.care_logs?.[0]?.care_content ||
          rec.last_care_summary ||
          "";
        return {
          ...rec,
          ward_display: ward.isMissing ? rec.district || "" : ward.name,
          feedbackCategory: fb.category,
          feedbackLabel: fb.label,
          latestFeedback,
        };
      });

    return NextResponse.json({
      items: paged,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    console.error("GET /api/analytics/territories/customers error:", error);
    return NextResponse.json(
      { error: "Lỗi khi tải danh sách chi tiết khu vực" },
      { status: 500 }
    );
  }
}
