import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cleanHiddenUnicode, removeVietnameseTones } from "@/lib/normalizers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const ticketStatus = searchParams.get("ticket_status") || "";
    const workshopBranch = searchParams.get("workshop_branch") || "";
    const severity = searchParams.get("severity") || "";
    const overdueOnly = searchParams.get("overdue_only") === "1";
    const q = (searchParams.get("q") || "").trim();

    const now = new Date();
    const threeDaysAgo = new Date(now.getTime() - 3 * 86400 * 1000);

    const whereAnd: Prisma.PostServiceFeedbackWhereInput[] = [];
    if (ticketStatus) {
      whereAnd.push({ ticket_status: ticketStatus });
    }
    if (workshopBranch) {
      whereAnd.push({ workshop_branch: workshopBranch });
    }
    if (severity) {
      whereAnd.push({ severity });
    }
    if (overdueOnly) {
      whereAnd.push({
        ticket_status: { not: "DA_GIAI_QUYET" },
        reported_date: { lt: threeDaysAgo },
      });
    }
    if (q) {
      const qNorm = removeVietnameseTones(q);
      whereAnd.push({
        OR: [
          { issue_summary: { contains: q } },
          { resolution_note: { contains: q } },
          {
            vehicle_customer: {
              search_index: { contains: qNorm },
            },
          },
        ],
      });
    }

    const where: Prisma.PostServiceFeedbackWhereInput =
      whereAnd.length > 0 ? { AND: whereAnd } : {};

    const [rawItems, statusCounts, overdueTotal] = await Promise.all([
      prisma.postServiceFeedback.findMany({
        where,
        orderBy: [{ reported_date: "asc" }, { id: "desc" }],
        include: {
          vehicle_customer: {
            select: {
              id: true,
              customer_name: true,
              primary_phone: true,
              phones_raw: true,
              license_plate: true,
              brand: true,
              vehicle_model: true,
              route_code: true,
              province: true,
              district: true,
            },
          },
          care_log: {
            select: {
              id: true,
              care_round: true,
              care_date: true,
              staff_name: true,
            },
          },
        },
      }),
      prisma.postServiceFeedback.groupBy({
        by: ["ticket_status"],
        _count: { _all: true },
      }),
      prisma.postServiceFeedback.count({
        where: {
          ticket_status: { not: "DA_GIAI_QUYET" },
          reported_date: { lt: threeDaysAgo },
        },
      }),
    ]);

    const items = rawItems.map((item) => {
      const daysOpen = Math.max(
        0,
        Math.floor(
          (now.getTime() - new Date(item.reported_date).getTime()) / 86400000
        )
      );
      const isOverdue =
        item.ticket_status !== "DA_GIAI_QUYET" && daysOpen > 3;
      return {
        ...item,
        daysOpen,
        isOverdue,
      };
    });

    // Sort: unresolved overdue first, then unresolved recent, then resolved
    items.sort((a, b) => {
      const aResolved = a.ticket_status === "DA_GIAI_QUYET" ? 1 : 0;
      const bResolved = b.ticket_status === "DA_GIAI_QUYET" ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;
      if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
      return (
        new Date(b.reported_date).getTime() -
        new Date(a.reported_date).getTime()
      );
    });

    const counts: Record<string, number> = {
      MOI_GHI_NHAN: 0,
      DANG_XU_LY: 0,
      CHO_KIEM_TRA_LAI: 0,
      DA_GIAI_QUYET: 0,
    };
    let totalAll = 0;
    for (const s of statusCounts) {
      counts[s.ticket_status] = s._count._all;
      totalAll += s._count._all;
    }

    return NextResponse.json({
      items,
      summary: {
        total: totalAll,
        pendingTotal: totalAll - (counts.DA_GIAI_QUYET || 0),
        overdueTotal,
        byStatus: counts,
      },
    });
  } catch (error) {
    console.error("GET /api/feedbacks error:", error);
    return NextResponse.json(
      { error: "Lỗi khi tải danh sách phản hồi sau bảo dưỡng" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const customerId = parseInt(String(body.vehicle_customer_id), 10);
    const issueSummary = cleanHiddenUnicode(body.issue_summary);

    if (isNaN(customerId) || !issueSummary) {
      return NextResponse.json(
        { error: "Vui lòng chọn khách hàng/xe và nhập tóm tắt sự cố" },
        { status: 400 }
      );
    }

    const reportedDate = body.reported_date
      ? new Date(body.reported_date)
      : new Date();

    const created = await prisma.postServiceFeedback.create({
      data: {
        vehicle_customer_id: customerId,
        care_log_id: body.care_log_id ? parseInt(String(body.care_log_id), 10) : null,
        reported_date: reportedDate,
        workshop_branch:
          cleanHiddenUnicode(body.workshop_branch) || "Xưởng Ngọc Hồi",
        issue_summary: issueSummary,
        severity: cleanHiddenUnicode(body.severity) || "TRUNG_BINH",
        ticket_status: cleanHiddenUnicode(body.ticket_status) || "MOI_GHI_NHAN",
        resolution_note: cleanHiddenUnicode(body.resolution_note) || null,
      },
      include: {
        vehicle_customer: {
          select: {
            id: true,
            customer_name: true,
            primary_phone: true,
            license_plate: true,
            brand: true,
            vehicle_model: true,
            route_code: true,
          },
        },
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/feedbacks error:", error);
    return NextResponse.json(
      { error: "Không thể tạo phiếu phản hồi sự cố" },
      { status: 500 }
    );
  }
}
