import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getCrmReadCache, prisma, setCrmReadCache } from "@/lib/prisma";
import {
  classifyHotlineRecord,
  extractRecordMonth,
  getYearColumnKey,
  HOTLINE_FEEDBACK_LABELS,
  HotlineFeedbackCategory,
  parseMatrixParams,
} from "@/lib/territory-analytics";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = parseMatrixParams(searchParams);

    const qualityFilter = (
      searchParams.get("quality") || "ALL_ATTEMPTED"
    ).trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const pageSize = Math.min(
      50,
      Math.max(6, parseInt(searchParams.get("pageSize") || "10", 10))
    );
    const isExport = searchParams.get("export") === "1";
    const cacheKey = `hotline-report:${searchParams.toString()}`;
    if (!isExport) {
      const cached = getCrmReadCache<Record<string, unknown>>(cacheKey);
      if (cached) {
        return NextResponse.json(cached);
      }
    }

    const now = new Date();
    const threeDaysAgo = new Date(now.getTime() - 3 * 86400 * 1000);
    const endOfWeek = new Date(now.getTime() + 7 * 86400 * 1000);

    const [
      rawCustomers,
      allCareLogs,
      allFeedbacks,
      distinctYears,
      pendingTicketsCount,
      overdueTicketsCount,
      followupWeekCount,
    ] = await Promise.all([
      prisma.vehicleCustomer.findMany({
        where: params.where,
        orderBy: [{ last_care_date: "desc" }, { year: "desc" }, { id: "desc" }],
        select: {
          id: true,
          year: true,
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
          license_plate: true,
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
          issue_summary: true,
          ticket_status: true,
        },
      }),
      prisma.vehicleCustomer.findMany({
        where: { year: { not: null } },
        distinct: ["year"],
        orderBy: { year: "desc" },
        select: { year: true },
      }),
      prisma.postServiceFeedback.count({
        where: { ticket_status: { not: "DA_GIAI_QUYET" } },
      }),
      prisma.postServiceFeedback.count({
        where: {
          ticket_status: { not: "DA_GIAI_QUYET" },
          reported_date: { lt: threeDaysAgo },
        },
      }),
      prisma.vehicleCustomer.count({
        where: {
          care_status: { in: ["DANG_CHAM", "KHONG_LAM_PHIEN"] },
          next_followup_date: { not: null, lte: endOfWeek },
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
      Array<{ id: number; issue_summary: string; ticket_status: string }>
    >();
    for (const f of allFeedbacks) {
      const arr = fbMap.get(f.vehicle_customer_id);
      if (arr) arr.push(f);
      else fbMap.set(f.vehicle_customer_id, [f]);
    }

    const allCandidates = rawCustomers.map((c) => ({
      ...c,
      care_logs: logsMap.get(c.id) || [],
      post_service_feedbacks: fbMap.get(c.id) || [],
    }));

    const columns =
      params.timeMode === "year"
        ? [
            { key: "LE_2020", label: "≤2020" },
            { key: "2021", label: "2021" },
            { key: "2022", label: "2022" },
            { key: "2023", label: "2023" },
            { key: "2024", label: "2024" },
            { key: "2025", label: "2025" },
            { key: "2026", label: "2026" },
          ]
        : Array.from({ length: 12 }, (_, idx) => ({
            key: String(idx + 1),
            label: `T${idx + 1}`,
          }));

    const trendBuckets = new Map<
      string,
      {
        key: string;
        label: string;
        attempted: number;
        responded: number;
        noResponse: number;
        positive: number;
        neutral: number;
        issue: number;
      }
    >();
    for (const c of columns) {
      trendBuckets.set(c.key, {
        key: c.key,
        label: c.label,
        attempted: 0,
        responded: 0,
        noResponse: 0,
        positive: 0,
        neutral: 0,
        issue: 0,
      });
    }

    for (const rec of allCandidates) {
      const fb = classifyHotlineRecord(rec);
      const colKey =
        params.timeMode === "year"
          ? getYearColumnKey(rec.year)
          : (() => {
              const mo = extractRecordMonth(rec);
              return mo !== null ? String(mo) : null;
            })();
      if (colKey && trendBuckets.has(colKey)) {
        const b = trendBuckets.get(colKey)!;
        if (fb.isAttempted) b.attempted++;
        if (fb.isResponded) b.responded++;
        if (fb.category === "NO_RESPONSE") b.noResponse++;
        if (fb.category === "POSITIVE") b.positive++;
        if (fb.category === "NEUTRAL") b.neutral++;
        if (fb.category === "ISSUE") b.issue++;
      }
    }

    const periodRecords =
      params.selectedMonth !== null
        ? allCandidates.filter(
            (r) => extractRecordMonth(r) === params.selectedMonth
          )
        : allCandidates;

    let totalVehicles = 0;
    let attemptedCount = 0;
    let respondedCount = 0;
    let noResponseCount = 0;
    let notContactedCount = 0;
    let positiveCount = 0;
    let neutralCount = 0;
    let issueCount = 0;
    let dealerServiceCount = 0;
    let outsideServiceCount = 0;

    const enriched = periodRecords.map((rec) => {
      const fb = classifyHotlineRecord(rec);
      totalVehicles++;
      if (fb.isAttempted) attemptedCount++;
      else notContactedCount++;
      if (fb.isResponded) respondedCount++;
      if (fb.category === "NO_RESPONSE") noResponseCount++;
      if (fb.category === "POSITIVE") positiveCount++;
      if (fb.category === "NEUTRAL") neutralCount++;
      if (fb.category === "ISSUE") issueCount++;
      if (fb.isDealerService) dealerServiceCount++;
      if (fb.isOutsideService) outsideServiceCount++;

      const latestFeedbackText =
        rec.post_service_feedbacks?.[0]?.issue_summary ||
        rec.care_logs?.[0]?.care_content ||
        rec.last_care_summary ||
        rec.operation_notes ||
        "";

      return {
        id: rec.id,
        year: rec.year,
        delivery_date: rec.delivery_date || rec.contract_date,
        customer_name: rec.customer_name,
        primary_phone: rec.primary_phone,
        district: rec.district,
        province: rec.province,
        brand: rec.brand,
        vehicle_model: rec.vehicle_model,
        license_plate: rec.license_plate,
        last_care_summary: rec.last_care_summary,
        operation_notes: rec.operation_notes,
        feedbackText: latestFeedbackText,
        feedbackCategory: fb.category,
        feedbackLabel: fb.label,
        isAttempted: fb.isAttempted,
        isResponded: fb.isResponded,
      };
    });

    const responseRate =
      attemptedCount > 0
        ? Math.round((respondedCount / attemptedCount) * 1000) / 10
        : 0;
    const noResponseRate =
      attemptedCount > 0
        ? Math.round((noResponseCount / attemptedCount) * 1000) / 10
        : 0;
    const positiveRate =
      respondedCount > 0
        ? Math.round((positiveCount / respondedCount) * 1000) / 10
        : 0;
    const neutralRate =
      respondedCount > 0
        ? Math.round((neutralCount / respondedCount) * 1000) / 10
        : 0;
    const issueRate =
      respondedCount > 0
        ? Math.round((issueCount / respondedCount) * 1000) / 10
        : 0;

    const filteredList = enriched.filter((item) => {
      if (qualityFilter === "ALL_ATTEMPTED") return item.isAttempted;
      if (qualityFilter === "ALL_RESPONDED") return item.isResponded;
      if (qualityFilter === "ALL") return true;
      return item.feedbackCategory === qualityFilter;
    });

    if (isExport) {
      const wb = new ExcelJS.Workbook();
      wb.creator = "CRM Hotline";
      wb.created = new Date();

      const sumSheet = wb.addWorksheet("1. Tổng hợp phản hồi", {
        views: [{ state: "frozen", ySplit: 2 }],
      });
      sumSheet.getColumn(1).width = 38;
      sumSheet.getColumn(2).width = 16;
      sumSheet.getColumn(3).width = 24;

      sumSheet.mergeCells(1, 1, 1, 3);
      const tCell = sumSheet.getCell(1, 1);
      tCell.value = `BÁO CÁO TỶ LỆ & CHẤT LƯỢNG PHẢN HỒI HOTLINE — XUẤT NGÀY ${new Date().toLocaleDateString(
        "vi-VN"
      )}`;
      tCell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
      tCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1E3A8A" },
      };
      sumSheet.getRow(1).height = 26;

      const hRow = sumSheet.addRow(["Chỉ tiêu Hotline", "Số lượng", "Tỷ lệ (%)"]);
      hRow.font = { bold: true };

      const summaryRows: Array<[string, number, string]> = [
        ["Tổng hồ sơ xe đang quản lý trong kỳ", totalVehicles, "100%"],
        [
          "Tổng khách hàng Hotline đã liên hệ",
          attemptedCount,
          `${totalVehicles > 0 ? Math.round((attemptedCount / totalVehicles) * 1000) / 10 : 0}%`,
        ],
        ["Khách hàng ĐÃ PHẢN HỒI (Kết nối thành công)", respondedCount, `${responseRate}%`],
        ["Khách hàng KHÔNG PHẢN HỒI (Không nghe máy / Thuê bao / Sai số)", noResponseCount, `${noResponseRate}%`],
        ["Chất lượng: Phản hồi tốt / Xe chạy ổn định", positiveCount, `${positiveRate}% (trên số phản hồi)`],
        ["Chất lượng: Ghi nhận thông tin vận hành", neutralCount, `${neutralRate}% (trên số phản hồi)`],
        ["Chất lượng: Có phản ánh lỗi / Cần lưu ý", issueCount, `${issueRate}% (trên số phản hồi)`],
      ];
      summaryRows.forEach((r) => sumSheet.addRow(r));

      const detSheet = wb.addWorksheet("2. Chi tiết phản hồi", {
        views: [{ state: "frozen", ySplit: 2 }],
      });
      const detCols = [
        { header: "STT", width: 7 },
        { header: "Năm", width: 7 },
        { header: "Khách hàng", width: 28 },
        { header: "Số điện thoại", width: 15 },
        { header: "Biển số", width: 14 },
        { header: "Loại xe", width: 14 },
        { header: "Tỉnh / Thành phố", width: 16 },
        { header: "Xã / Phường", width: 18 },
        { header: "Phân loại chất lượng phản hồi", width: 26 },
        { header: "Nội dung khách phản hồi / Ghi chú Hotline", width: 48 },
      ];
      detSheet.mergeCells(1, 1, 1, detCols.length);
      const dtCell = detSheet.getCell(1, 1);
      dtCell.value = `CHI TIẾT PHẢN HỒI HOTLINE (${filteredList.length} KHÁCH HÀNG)`;
      dtCell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
      dtCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1E3A8A" },
      };
      detSheet.getRow(1).height = 26;

      const dhRow = detSheet.getRow(2);
      detCols.forEach((c, idx) => {
        detSheet.getColumn(idx + 1).width = c.width;
        const cell = dhRow.getCell(idx + 1);
        cell.value = c.header;
        cell.font = { bold: true, size: 10 };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFDBEAFE" },
        };
      });

      filteredList.forEach((item, idx) => {
        detSheet.addRow([
          idx + 1,
          item.year ?? "",
          item.customer_name,
          item.primary_phone ?? "",
          item.license_plate ?? "",
          item.vehicle_model ?? item.brand ?? "",
          item.province ?? "",
          item.district ?? "",
          HOTLINE_FEEDBACK_LABELS[
            item.feedbackCategory as HotlineFeedbackCategory
          ],
          [item.feedbackText, item.operation_notes]
            .filter(Boolean)
            .join(" | "),
        ]);
      });

      const buf = Buffer.from(await wb.xlsx.writeBuffer());
      const dateTag = new Date().toISOString().slice(0, 10);
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="BaoCao_PhanHoi_Hotline_${dateTag}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const trendSeries = Array.from(trendBuckets.values()).map((b) => ({
      ...b,
      responseRate:
        b.attempted > 0
          ? Math.round((b.responded / b.attempted) * 1000) / 10
          : 0,
    }));

    const qualityBreakdown = [
      {
        category: "POSITIVE",
        label: "Phản hồi tốt",
        count: positiveCount,
        rateOfResponded: positiveRate,
        rateOfAttempted:
          attemptedCount > 0
            ? Math.round((positiveCount / attemptedCount) * 1000) / 10
            : 0,
      },
      {
        category: "NEUTRAL",
        label: "Ghi nhận vận hành",
        count: neutralCount,
        rateOfResponded: neutralRate,
        rateOfAttempted:
          attemptedCount > 0
            ? Math.round((neutralCount / attemptedCount) * 1000) / 10
            : 0,
      },
      {
        category: "ISSUE",
        label: "Phản ánh / Lỗi",
        count: issueCount,
        rateOfResponded: issueRate,
        rateOfAttempted:
          attemptedCount > 0
            ? Math.round((issueCount / attemptedCount) * 1000) / 10
            : 0,
      },
      {
        category: "NO_RESPONSE",
        label: "Không nghe máy",
        count: noResponseCount,
        rateOfResponded: 0,
        rateOfAttempted: noResponseRate,
      },
    ];

    const totalFiltered = filteredList.length;
    const pagedItems = filteredList.slice(
      (page - 1) * pageSize,
      page * pageSize
    );

    const responsePayload = {
      timeMode: params.timeMode,
      yearFilterKey: params.yearFilterKey,
      selectedMonth: params.selectedMonth,
      availableYears: distinctYears
        .map((y) => y.year)
        .filter((y): y is number => y !== null && y >= 2021),
      kpis: {
        totalVehicles,
        attemptedCount,
        respondedCount,
        noResponseCount,
        notContactedCount,
        responseRate,
        noResponseRate,
        positiveCount,
        positiveRate,
        neutralCount,
        neutralRate,
        issueCount,
        issueRate,
        pendingTicketsCount,
        overdueTicketsCount,
        followupWeekCount,
        dealerServiceCount,
        outsideServiceCount,
      },
      trendSeries,
      qualityBreakdown,
      items: pagedItems,
      pagination: {
        page,
        pageSize,
        total: totalFiltered,
        totalPages: Math.max(1, Math.ceil(totalFiltered / pageSize)),
      },
    };
    if (!isExport) {
      setCrmReadCache(cacheKey, responsePayload, 25_000);
    }
    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error("GET /api/hotline-report error:", error);
    return NextResponse.json(
      { error: "Không thể tải báo cáo phản hồi Hotline" },
      { status: 500 }
    );
  }
}
