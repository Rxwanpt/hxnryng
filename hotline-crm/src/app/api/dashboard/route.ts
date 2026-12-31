import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const now = new Date();
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);

    const endOfWeek = new Date(now.getTime() + 7 * 86400 * 1000);
    endOfWeek.setHours(23, 59, 59, 999);

    const threeDaysAgo = new Date(now.getTime() - 3 * 86400 * 1000);

    const [
      totalRecords,
      quantityAgg,
      careStatusGroups,
      yearGroups,
      brandGroups,
      routeGroups,
      activeZaloConnected,
      activeServiceVisited,
      caredCustomersCount,
      totalCareLogs,
      pendingFeedbacksCount,
      overdueFeedbacksCount,
      followupTodayCount,
      followupWeekCount,
      urgentTickets,
      upcomingFollowups,
    ] = await Promise.all([
      prisma.vehicleCustomer.count(),
      prisma.vehicleCustomer.aggregate({ _sum: { quantity: true } }),
      prisma.vehicleCustomer.groupBy({
        by: ["care_status"],
        _count: { _all: true },
      }),
      prisma.vehicleCustomer.groupBy({
        by: ["year"],
        _count: { _all: true },
        orderBy: { year: "asc" },
      }),
      prisma.vehicleCustomer.groupBy({
        by: ["brand"],
        _count: { _all: true },
      }),
      prisma.vehicleCustomer.groupBy({
        by: ["route_code"],
        _count: { _all: true },
      }),
      prisma.vehicleCustomer.count({
        where: {
          care_status: { in: ["DANG_CHAM", "KHONG_LAM_PHIEN"] },
          zalo_status: {
            not: null,
            notIn: ["", "Chưa KB", "Bị chặn", "Không dùng"],
          },
        },
      }),
      prisma.vehicleCustomer.count({
        where: {
          care_status: { in: ["DANG_CHAM", "KHONG_LAM_PHIEN"] },
          service_status: {
            not: null,
            notIn: ["", "Chưa ghé", "0"],
          },
        },
      }),
      prisma.vehicleCustomer.count({
        where: { last_care_date: { not: null } },
      }),
      prisma.careLog.count(),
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
          next_followup_date: { not: null, lte: endOfToday },
        },
      }),
      prisma.vehicleCustomer.count({
        where: {
          care_status: { in: ["DANG_CHAM", "KHONG_LAM_PHIEN"] },
          next_followup_date: { not: null, lte: endOfWeek },
        },
      }),
      prisma.postServiceFeedback.findMany({
        where: { ticket_status: { not: "DA_GIAI_QUYET" } },
        orderBy: { reported_date: "asc" },
        take: 6,
        include: {
          vehicle_customer: {
            select: {
              id: true,
              customer_name: true,
              primary_phone: true,
              license_plate: true,
              vehicle_model: true,
              route_code: true,
            },
          },
        },
      }),
      prisma.vehicleCustomer.findMany({
        where: {
          care_status: { in: ["DANG_CHAM", "KHONG_LAM_PHIEN"] },
          next_followup_date: {
            not: null,
            gte: new Date("2025-01-01T00:00:00.000Z"),
          },
        },
        orderBy: { next_followup_date: "asc" },
        take: 8,
        select: {
          id: true,
          customer_name: true,
          primary_phone: true,
          license_plate: true,
          vehicle_model: true,
          brand: true,
          route_code: true,
          next_followup_date: true,
          last_care_summary: true,
        },
      }),
    ]);

    const statusMap: Record<string, number> = {};
    for (const g of careStatusGroups) {
      statusMap[g.care_status] = g._count._all;
    }

    const dangCham = statusMap["DANG_CHAM"] || 0;
    const khongLamPhien = statusMap["KHONG_LAM_PHIEN"] || 0;
    const activeCareCount = dangCham + khongLamPhien;
    const soldCount = statusMap["DA_BAN_XE"] || 0;
    const wrongNumberCount = statusMap["SAI_SO_THUE_BAO"] || 0;
    const ineligibleCount = statusMap["CHUA_DU_DIEU_KIEN"] || 0;

    const byYear = yearGroups
      .filter((y) => y.year !== null)
      .map((y) => ({
        year: String(y.year),
        count: y._count._all,
      }));

    const brandOrder = ["Dothanh", "Hyundai", "Daewoo", "SRM", "Kimlong"];
    const brandCountMap: Record<string, number> = {};
    let otherBrandCount = 0;
    for (const b of brandGroups) {
      if (b.brand && brandOrder.includes(b.brand)) {
        brandCountMap[b.brand] = (brandCountMap[b.brand] || 0) + b._count._all;
      } else {
        otherBrandCount += b._count._all;
      }
    }
    const byBrand = [
      ...brandOrder
        .filter((name) => (brandCountMap[name] || 0) > 0)
        .map((name) => ({ name, count: brandCountMap[name] || 0 })),
      ...(otherBrandCount > 0 ? [{ name: "Khác / Chưa rõ", count: otherBrandCount }] : []),
    ];

    // Aggregate 7 Routes + 3 Hanoi Workshops (T6 NH, T6 CM, T6 ML)
    const routeSummaryMap: Record<string, number> = {
      "T1 (Tây Bắc)": 0,
      "T2 (BN-BG-TN)": 0,
      "T3 (QL5-Đông Bắc)": 0,
      "T4 (Trung du)": 0,
      "T5 (Nam ĐB-Bắc Trung)": 0,
      "T6 NH (Ngọc Hồi)": 0,
      "T6 CM (Chương Mỹ)": 0,
      "T6 ML (Mê Linh)": 0,
      "T7 (Vùng cao & Tỉnh lẻ)": 0,
    };
    let unassignedRouteCount = 0;

    for (const r of routeGroups) {
      const rc = (r.route_code || "").toUpperCase().trim();
      const cnt = r._count._all;
      if (!rc) {
        unassignedRouteCount += cnt;
      } else if (rc === "T6 NH") {
        routeSummaryMap["T6 NH (Ngọc Hồi)"] += cnt;
      } else if (rc === "T6 CM") {
        routeSummaryMap["T6 CM (Chương Mỹ)"] += cnt;
      } else if (rc === "T6 ML") {
        routeSummaryMap["T6 ML (Mê Linh)"] += cnt;
      } else if (rc.startsWith("T6")) {
        routeSummaryMap["T6 NH (Ngọc Hồi)"] += cnt;
      } else if (rc.startsWith("T1")) {
        routeSummaryMap["T1 (Tây Bắc)"] += cnt;
      } else if (rc.startsWith("T2")) {
        routeSummaryMap["T2 (BN-BG-TN)"] += cnt;
      } else if (rc.startsWith("T3")) {
        routeSummaryMap["T3 (QL5-Đông Bắc)"] += cnt;
      } else if (rc.startsWith("T4")) {
        routeSummaryMap["T4 (Trung du)"] += cnt;
      } else if (rc.startsWith("T5")) {
        routeSummaryMap["T5 (Nam ĐB-Bắc Trung)"] += cnt;
      } else if (rc.startsWith("T7")) {
        routeSummaryMap["T7 (Vùng cao & Tỉnh lẻ)"] += cnt;
      } else {
        unassignedRouteCount += cnt;
      }
    }

    const byRoute = Object.entries(routeSummaryMap).map(([route, count]) => ({
      route,
      count,
      isHanoiWorkshop: route.startsWith("T6 "),
    }));

    const formattedUrgentTickets = urgentTickets.map((t) => {
      const daysOpen = Math.max(
        0,
        Math.floor((now.getTime() - new Date(t.reported_date).getTime()) / 86400000)
      );
      return {
        ...t,
        daysOpen,
        isOverdue: daysOpen > 3,
      };
    });

    return NextResponse.json({
      kpis: {
        totalRecords,
        totalVehiclesQuantity: quantityAgg._sum.quantity || totalRecords,
        activeCareCount,
        dangCham,
        khongLamPhien,
        lostOrSoldCount: soldCount + wrongNumberCount,
        soldCount,
        wrongNumberCount,
        ineligibleCount,
        pendingFeedbacksCount,
        overdueFeedbacksCount,
        followupTodayCount,
        followupWeekCount,
        caredCustomersCount,
        totalCareLogs,
      },
      charts: {
        byYear,
        byBrand,
        byRoute,
        unassignedRouteCount,
        engagement: [
          {
            name: "Đã kết nối Zalo",
            connected: activeZaloConnected,
            remaining: Math.max(0, activeCareCount - activeZaloConnected),
            rate:
              activeCareCount > 0
                ? Math.round((activeZaloConnected / activeCareCount) * 1000) / 10
                : 0,
          },
          {
            name: "Đã quay lại Xưởng DV",
            connected: activeServiceVisited,
            remaining: Math.max(0, activeCareCount - activeServiceVisited),
            rate:
              activeCareCount > 0
                ? Math.round((activeServiceVisited / activeCareCount) * 1000) / 10
                : 0,
          },
          {
            name: "Đã có nhật ký CSKH",
            connected: caredCustomersCount,
            remaining: Math.max(0, activeCareCount - caredCustomersCount),
            rate:
              activeCareCount > 0
                ? Math.round((caredCustomersCount / activeCareCount) * 1000) / 10
                : 0,
          },
        ],
      },
      urgentTickets: formattedUrgentTickets,
      upcomingFollowups,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu Dashboard" },
      { status: 500 }
    );
  }
}
