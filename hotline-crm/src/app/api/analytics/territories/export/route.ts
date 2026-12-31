import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import {
  computeLocationTimeMatrix,
  parseMatrixParams,
  recordMatchesCellSelection,
} from "@/lib/territory-analytics";
import { generateCustomersExcelBuffer } from "@/lib/excel-processor";
import {
  CARE_STATUS_LABELS,
  CareStatusCode,
  removeVietnameseTones,
} from "@/lib/normalizers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const params = parseMatrixParams(searchParams);

    const locationKey = searchParams.get("locationKey") || "";
    const periodKey = searchParams.get("periodKey") || "";
    const label = searchParams.get("label") || "Bao_Cao_Khu_Vuc";
    const contactFilter = searchParams.get("contactFilter") || "all";
    const qualityCategory = searchParams.get("quality") || "ALL";

    const [rawCandidates, allCareLogs, allFeedbacks] = await Promise.all([
      prisma.vehicleCustomer.findMany({
        where: params.where,
        orderBy: [{ last_care_date: "desc" }, { year: "desc" }, { id: "desc" }],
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

    const candidates = rawCandidates.map((c) => ({
      ...c,
      care_logs: logsMap.get(c.id) || [],
      post_service_feedbacks: fbMap.get(c.id) || [],
    }));

    const matched = candidates.filter((rec) =>
      recordMatchesCellSelection(rec, params, {
        locationKey: locationKey || undefined,
        periodKey: periodKey || undefined,
        contactFilter,
        qualityCategory,
      })
    );

    let buffer: Buffer;

    if (locationKey) {
      buffer = await generateCustomersExcelBuffer(
        matched,
        `Chi tiết phản hồi khu vực: ${label}`
      );
    } else {
      const matrix = computeLocationTimeMatrix(candidates, params);
      const wb = new ExcelJS.Workbook();
      wb.creator = "CRM Hotline";
      wb.created = new Date();

      const sumSheet = wb.addWorksheet("1. Tổng hợp khu vực", {
        views: [{ state: "frozen", ySplit: 2 }],
      });

      const sumCols = [
        { header: "STT", width: 7 },
        { header: "Khu vực", width: 26 },
        { header: "Trực thuộc", width: 20 },
        { header: "Tổng xe", width: 12 },
        { header: "Đã liên hệ", width: 13 },
        { header: "Đã phản hồi", width: 13 },
        { header: "Tỷ lệ phản hồi (%)", width: 18 },
        { header: "Phản hồi tốt", width: 14 },
        { header: "Có phản ánh / Lỗi", width: 17 },
        { header: "Không nghe máy / TB", width: 19 },
      ];

      sumSheet.mergeCells(1, 1, 1, sumCols.length);
      const tCell = sumSheet.getCell(1, 1);
      tCell.value = `BÁO CÁO PHẢN HỒI HOTLINE THEO KHU VỰC (${label.toUpperCase()}) — XUẤT NGÀY ${new Date().toLocaleDateString(
        "vi-VN"
      )}`;
      tCell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
      tCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1E3A8A" },
      };
      sumSheet.getRow(1).height = 28;

      const hRow = sumSheet.getRow(2);
      sumCols.forEach((c, idx) => {
        sumSheet.getColumn(idx + 1).width = c.width;
        const cell = hRow.getCell(idx + 1);
        cell.value = c.header;
        cell.font = { bold: true, size: 10, color: { argb: "FF0F172A" } };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFDBEAFE" },
        };
      });
      hRow.height = 22;

      matrix.rows
        .filter((r) => !r.isUnknownLocation)
        .forEach((r, idx) => {
          const row = sumSheet.addRow([
            idx + 1,
            r.name,
            r.parentLabel,
            r.total,
            r.attemptedCount,
            r.respondedCount,
            r.responseRate,
            r.positiveCount,
            r.issueCount,
            r.noResponseCount,
          ]);
          row.font = { size: 10 };
        });

      const detSheet = wb.addWorksheet("2. Chi tiết khách hàng", {
        views: [{ state: "frozen", ySplit: 2, xSplit: 2 }],
      });
      const detCols = [
        { header: "STT", width: 7 },
        { header: "Năm", width: 7 },
        { header: "Khách hàng", width: 28 },
        { header: "SĐT Liên hệ", width: 15 },
        { header: "Biển kiểm soát", width: 15 },
        { header: "Loại xe", width: 15 },
        { header: "Xã / Phường", width: 18 },
        { header: "Tỉnh / Thành phố", width: 16 },
        { header: "Trạng thái CSKH", width: 18 },
        { header: "Nội dung phản hồi / CSKH gần nhất", width: 42 },
        { header: "Ghi chú vận hành", width: 34 },
      ];

      detSheet.mergeCells(1, 1, 1, detCols.length);
      const dtCell = detSheet.getCell(1, 1);
      dtCell.value = `DANH SÁCH CHI TIẾT (${matched.length} XE)`;
      dtCell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
      dtCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1E3A8A" },
      };
      detSheet.getRow(1).height = 28;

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

      matched.forEach((rec, idx) => {
        detSheet.addRow([
          idx + 1,
          rec.year ?? "",
          rec.customer_name,
          rec.primary_phone ?? "",
          rec.license_plate ?? "",
          rec.vehicle_model ?? "",
          rec.district ?? "",
          rec.province ?? "",
          CARE_STATUS_LABELS[rec.care_status as CareStatusCode] ||
            rec.care_status,
          rec.last_care_summary ?? "",
          rec.operation_notes ?? "",
        ]);
      });

      buffer = Buffer.from(await wb.xlsx.writeBuffer());
    }

    const safeSlug = removeVietnameseTones(label)
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const dateTag = new Date().toISOString().slice(0, 10);
    const fileName = `CRM_${safeSlug || "BieuDoKhuVuc"}_${dateTag}.xlsx`;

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
    console.error("GET /api/analytics/territories/export error:", error);
    return NextResponse.json(
      { error: "Không thể xuất file Excel" },
      { status: 500 }
    );
  }
}
