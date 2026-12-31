import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cleanHiddenUnicode, parseLatestKm } from "@/lib/normalizers";
import { inferWorkshopFromRouteOrText } from "@/lib/route-matcher";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customerId = parseInt(params.id, 10);
    if (isNaN(customerId)) {
      return NextResponse.json({ error: "ID không hợp lệ" }, { status: 400 });
    }

    const customer = await prisma.vehicleCustomer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      return NextResponse.json(
        { error: "Không tìm thấy khách hàng" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const careContent = cleanHiddenUnicode(body.care_content);
    if (!careContent) {
      return NextResponse.json(
        { error: "Vui lòng nhập nội dung chăm sóc (NDCS)" },
        { status: 400 }
      );
    }

    const careDate = body.care_date ? new Date(body.care_date) : new Date();
    const nextFollowupDate = body.next_followup_date
      ? new Date(body.next_followup_date)
      : null;
    const maintenanceItems = cleanHiddenUnicode(body.maintenance_items) || null;
    const staffName = cleanHiddenUnicode(body.staff_name) || "CSKH Hương";
    const createTicket = Boolean(body.create_feedback_ticket);

    const result = await prisma.$transaction(async (tx) => {
      const maxRoundAgg = await tx.careLog.aggregate({
        where: { vehicle_customer_id: customerId },
        _max: { care_round: true },
      });
      const nextRound = (maxRoundAgg._max.care_round || 0) + 1;

      const createdLog = await tx.careLog.create({
        data: {
          vehicle_customer_id: customerId,
          care_round: nextRound,
          care_date: careDate,
          care_date_raw: careDate.toLocaleDateString("vi-VN"),
          next_followup_date: nextFollowupDate,
          maintenance_items: maintenanceItems,
          care_content: careContent,
          staff_name: staffName,
          has_issue: createTicket || Boolean(body.has_issue),
        },
      });

      let createdTicket = null;
      if (createTicket) {
        const workshopBranch =
          cleanHiddenUnicode(body.workshop_branch) ||
          inferWorkshopFromRouteOrText(customer.route_code, careContent);
        const issueSummary =
          cleanHiddenUnicode(body.issue_summary) || careContent;
        const severity = cleanHiddenUnicode(body.severity) || "CAO";

        createdTicket = await tx.postServiceFeedback.create({
          data: {
            vehicle_customer_id: customerId,
            care_log_id: createdLog.id,
            reported_date: careDate,
            workshop_branch: workshopBranch,
            issue_summary: issueSummary,
            severity,
            ticket_status: "MOI_GHI_NHAN",
          },
        });
      }

      // Sync denormalized summary & optional inline updates on VehicleCustomer
      const customerUpdates: Record<string, unknown> = {
        last_care_date: careDate,
        last_care_summary: careContent,
        next_followup_date: nextFollowupDate,
      };

      if (body.latest_km !== undefined && body.latest_km !== "") {
        const parsedKm = parseLatestKm(body.latest_km);
        if (parsedKm !== null) customerUpdates.latest_km = parsedKm;
      }
      if (body.care_status) {
        customerUpdates.care_status = cleanHiddenUnicode(body.care_status);
      }
      if (body.zalo_status !== undefined && body.zalo_status !== "") {
        customerUpdates.zalo_status = cleanHiddenUnicode(body.zalo_status);
      }
      if (body.service_status !== undefined && body.service_status !== "") {
        customerUpdates.service_status = cleanHiddenUnicode(body.service_status);
      }

      const updatedCustomer = await tx.vehicleCustomer.update({
        where: { id: customerId },
        data: customerUpdates,
        include: {
          care_logs: {
            orderBy: [{ care_round: "desc" }, { care_date: "desc" }, { id: "desc" }],
          },
          post_service_feedbacks: {
            orderBy: [{ reported_date: "desc" }, { id: "desc" }],
          },
        },
      });

      return {
        careLog: createdLog,
        feedbackTicket: createdTicket,
        customer: updatedCustomer,
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/customers/[id]/care-logs error:", error);
    return NextResponse.json(
      { error: "Lỗi khi lưu lịch sử chăm sóc" },
      { status: 500 }
    );
  }
}
