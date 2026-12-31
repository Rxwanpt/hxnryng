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

    const existing = await prisma.postServiceFeedback.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy phiếu phản hồi" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const nextStatus =
      "ticket_status" in body && cleanHiddenUnicode(body.ticket_status)
        ? cleanHiddenUnicode(body.ticket_status)
        : existing.ticket_status;

    let resolvedAt = existing.resolved_at;
    if (nextStatus === "DA_GIAI_QUYET" && !resolvedAt) {
      resolvedAt = new Date();
    } else if (nextStatus !== "DA_GIAI_QUYET") {
      resolvedAt = null;
    }

    const updated = await prisma.postServiceFeedback.update({
      where: { id },
      data: {
        ticket_status: nextStatus,
        workshop_branch:
          "workshop_branch" in body && cleanHiddenUnicode(body.workshop_branch)
            ? cleanHiddenUnicode(body.workshop_branch)
            : existing.workshop_branch,
        severity:
          "severity" in body && cleanHiddenUnicode(body.severity)
            ? cleanHiddenUnicode(body.severity)
            : existing.severity,
        issue_summary:
          "issue_summary" in body && cleanHiddenUnicode(body.issue_summary)
            ? cleanHiddenUnicode(body.issue_summary)
            : existing.issue_summary,
        resolution_note:
          "resolution_note" in body
            ? cleanHiddenUnicode(body.resolution_note) || null
            : existing.resolution_note,
        resolved_at: resolvedAt,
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

    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("PATCH /api/feedbacks/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật phiếu phản hồi" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: "ID không hợp lệ" }, { status: 400 });
    }
    await prisma.postServiceFeedback.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/feedbacks/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa phiếu phản hồi" },
      { status: 500 }
    );
  }
}
