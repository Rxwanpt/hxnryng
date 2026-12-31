import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildSearchIndex,
  cleanHiddenUnicode,
  normalizeBrand,
  normalizeOrderStatus,
  normalizePhones,
  parseLatestKm,
} from "@/lib/normalizers";
import { suggestRouteCode } from "@/lib/route-matcher";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: "ID không hợp lệ" }, { status: 400 });
    }

    const item = await prisma.vehicleCustomer.findUnique({
      where: { id },
      include: {
        care_logs: {
          orderBy: [{ care_round: "desc" }, { care_date: "desc" }, { id: "desc" }],
        },
        post_service_feedbacks: {
          orderBy: [{ reported_date: "desc" }, { id: "desc" }],
        },
      },
    });

    if (!item) {
      return NextResponse.json(
        { error: "Không tìm thấy hồ sơ khách hàng" },
        { status: 404 }
      );
    }

    return NextResponse.json({ item });
  } catch (error) {
    console.error("GET /api/customers/[id] error:", error);
    return NextResponse.json(
      { error: "Lỗi khi tải chi tiết khách hàng" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: "ID không hợp lệ" }, { status: 400 });
    }

    const existing = await prisma.vehicleCustomer.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy hồ sơ khách hàng" },
        { status: 404 }
      );
    }

    const body = await request.json();

    const phonesChanged =
      "phones_raw" in body || "primary_phone" in body;
    const phoneNorm = phonesChanged
      ? normalizePhones(
          "phones_raw" in body ? body.phones_raw : existing.phones_raw,
          "primary_phone" in body ? body.primary_phone : existing.primary_phone
        )
      : {
          phones_raw: existing.phones_raw,
          primary_phone: existing.primary_phone,
        };

    const province =
      "province" in body
        ? cleanHiddenUnicode(body.province) || null
        : existing.province;
    const district =
      "district" in body
        ? cleanHiddenUnicode(body.district) || null
        : existing.district;
    const address =
      "address" in body
        ? cleanHiddenUnicode(body.address) || null
        : existing.address;
    const licensePlate =
      "license_plate" in body
        ? cleanHiddenUnicode(body.license_plate) || null
        : existing.license_plate;

    let routeCode =
      "route_code" in body
        ? cleanHiddenUnicode(body.route_code).toUpperCase() || null
        : existing.route_code;

    if (body.auto_suggest_route || (!routeCode && (province || district || licensePlate))) {
      const rules = await prisma.routeConfig.findMany();
      const suggested = suggestRouteCode(
        { province, district, address, licensePlate },
        rules
      );
      if (suggested.route_code) {
        routeCode = suggested.route_code;
      }
    }

    const updatedFields = {
      year:
        "year" in body
          ? body.year
            ? parseInt(String(body.year), 10)
            : null
          : existing.year,
      contract_no:
        "contract_no" in body
          ? cleanHiddenUnicode(body.contract_no) || null
          : existing.contract_no,
      contract_date:
        "contract_date" in body
          ? cleanHiddenUnicode(body.contract_date) || null
          : existing.contract_date,
      invoice_no:
        "invoice_no" in body
          ? cleanHiddenUnicode(body.invoice_no) || null
          : existing.invoice_no,
      invoice_date:
        "invoice_date" in body
          ? cleanHiddenUnicode(body.invoice_date) || null
          : existing.invoice_date,
      delivery_date:
        "delivery_date" in body
          ? cleanHiddenUnicode(body.delivery_date) || null
          : existing.delivery_date,
      order_status:
        "order_status" in body
          ? normalizeOrderStatus(body.order_status).value
          : existing.order_status,
      sales_staff:
        "sales_staff" in body
          ? cleanHiddenUnicode(body.sales_staff) || null
          : existing.sales_staff,
      customer_name:
        "customer_name" in body && cleanHiddenUnicode(body.customer_name)
          ? cleanHiddenUnicode(body.customer_name)
          : existing.customer_name,
      address,
      district,
      province,
      phones_raw: phoneNorm.phones_raw,
      primary_phone: phoneNorm.primary_phone,
      zalo_name:
        "zalo_name" in body
          ? cleanHiddenUnicode(body.zalo_name) || null
          : existing.zalo_name,
      driver_phone:
        "driver_phone" in body
          ? cleanHiddenUnicode(body.driver_phone) || null
          : existing.driver_phone,
      brand:
        "brand" in body
          ? normalizeBrand(body.brand).value
          : existing.brand,
      vehicle_model:
        "vehicle_model" in body
          ? cleanHiddenUnicode(body.vehicle_model) || null
          : existing.vehicle_model,
      body_type:
        "body_type" in body
          ? cleanHiddenUnicode(body.body_type) || null
          : existing.body_type,
      vin_chassis:
        "vin_chassis" in body
          ? cleanHiddenUnicode(body.vin_chassis) || null
          : existing.vin_chassis,
      quantity:
        "quantity" in body
          ? Math.max(1, parseInt(String(body.quantity || "1"), 10))
          : existing.quantity,
      license_plate: licensePlate,
      latest_km:
        "latest_km" in body
          ? parseLatestKm(body.latest_km)
          : existing.latest_km,
      route_code: routeCode,
      operation_notes:
        "operation_notes" in body
          ? cleanHiddenUnicode(body.operation_notes) || null
          : existing.operation_notes,
      general_notes:
        "general_notes" in body
          ? cleanHiddenUnicode(body.general_notes) || null
          : existing.general_notes,
      care_status:
        "care_status" in body && cleanHiddenUnicode(body.care_status)
          ? cleanHiddenUnicode(body.care_status)
          : existing.care_status,
      zalo_status:
        "zalo_status" in body
          ? cleanHiddenUnicode(body.zalo_status) || null
          : existing.zalo_status,
      service_status:
        "service_status" in body
          ? cleanHiddenUnicode(body.service_status) || null
          : existing.service_status,
      next_followup_date:
        "next_followup_date" in body
          ? body.next_followup_date
            ? new Date(body.next_followup_date)
            : null
          : existing.next_followup_date,
    };

    const searchIndex = buildSearchIndex(updatedFields);

    const updated = await prisma.vehicleCustomer.update({
      where: { id },
      data: {
        ...updatedFields,
        search_index: searchIndex,
      },
      include: {
        care_logs: {
          orderBy: [{ care_round: "desc" }, { care_date: "desc" }, { id: "desc" }],
        },
        post_service_feedbacks: {
          orderBy: [{ reported_date: "desc" }, { id: "desc" }],
        },
      },
    });

    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("PATCH /api/customers/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật thông tin khách hàng" },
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
    await prisma.vehicleCustomer.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/customers/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa hồ sơ khách hàng" },
      { status: 500 }
    );
  }
}
