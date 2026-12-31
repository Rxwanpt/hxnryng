import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildCustomerOrderByFromParams,
  buildCustomerWhereFromParams,
} from "@/lib/customer-query";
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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const pageSize = Math.min(
      200,
      Math.max(10, parseInt(searchParams.get("pageSize") || "25", 10))
    );
    const includeMeta = searchParams.get("meta") === "1";

    const where = buildCustomerWhereFromParams(searchParams);
    const orderBy = buildCustomerOrderByFromParams(searchParams);

    const [total, items, activeTabTotal, allTabTotal] = await Promise.all([
      prisma.vehicleCustomer.count({ where }),
      prisma.vehicleCustomer.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: {
            select: {
              care_logs: true,
              post_service_feedbacks: true,
            },
          },
        },
      }),
      prisma.vehicleCustomer.count({
        where: { care_status: { in: ["DANG_CHAM", "KHONG_LAM_PHIEN"] } },
      }),
      prisma.vehicleCustomer.count(),
    ]);

    let filterOptions = undefined;
    if (includeMeta) {
      const [years, routes, provinces, bodyTypes] = await Promise.all([
        prisma.vehicleCustomer.findMany({
          where: { year: { not: null } },
          distinct: ["year"],
          select: { year: true },
          orderBy: { year: "desc" },
        }),
        prisma.routeConfig.findMany({
          orderBy: [{ route_group: "asc" }, { id: "asc" }],
          select: {
            route_group: true,
            route_code: true,
            province_name: true,
            workshop_point: true,
          },
        }),
        prisma.vehicleCustomer.findMany({
          where: { province: { not: null } },
          distinct: ["province"],
          select: { province: true },
          orderBy: { province: "asc" },
        }),
        prisma.vehicleCustomer.findMany({
          where: { body_type: { not: null } },
          distinct: ["body_type"],
          select: { body_type: true },
          orderBy: { body_type: "asc" },
        }),
      ]);

      filterOptions = {
        years: years.map((y) => y.year).filter((y): y is number => y !== null),
        brands: ["Dothanh", "Hyundai", "Daewoo", "SRM", "Kimlong"],
        routes,
        provinces: provinces
          .map((p) => p.province?.trim())
          .filter((p): p is string => Boolean(p))
          .slice(0, 80),
        bodyTypes: bodyTypes
          .map((b) => b.body_type?.trim())
          .filter((b): b is string => Boolean(b))
          .slice(0, 40),
      };
    }

    return NextResponse.json({
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      tabCounts: {
        active: activeTabTotal,
        all: allTabTotal,
      },
      filterOptions,
    });
  } catch (error) {
    console.error("GET /api/customers error:", error);
    return NextResponse.json(
      { error: "Lỗi khi truy vấn danh sách khách hàng" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const customerName = cleanHiddenUnicode(body.customer_name);
    if (!customerName) {
      return NextResponse.json(
        { error: "Tên khách hàng là bắt buộc" },
        { status: 400 }
      );
    }

    const phoneNorm = normalizePhones(body.phones_raw, body.primary_phone);
    const brandNorm = normalizeBrand(body.brand);
    const orderStatusNorm = normalizeOrderStatus(
      body.order_status || "Hoàn thành"
    );
    const latestKm = parseLatestKm(body.latest_km);

    const province = cleanHiddenUnicode(body.province) || null;
    const district = cleanHiddenUnicode(body.district) || null;
    const address = cleanHiddenUnicode(body.address) || null;
    const licensePlate = cleanHiddenUnicode(body.license_plate) || null;

    let routeCode = cleanHiddenUnicode(body.route_code).toUpperCase() || null;
    if (!routeCode) {
      const rules = await prisma.routeConfig.findMany();
      routeCode =
        suggestRouteCode(
          { province, district, address, licensePlate },
          rules
        ).route_code || null;
    }

    const yearNum = body.year ? parseInt(String(body.year), 10) : new Date().getFullYear();
    const qtyNum = body.quantity ? Math.max(1, parseInt(String(body.quantity), 10)) : 1;

    const recordData = {
      year: !isNaN(yearNum) ? yearNum : null,
      contract_no: cleanHiddenUnicode(body.contract_no) || null,
      contract_date: cleanHiddenUnicode(body.contract_date) || null,
      invoice_no: cleanHiddenUnicode(body.invoice_no) || null,
      invoice_date: cleanHiddenUnicode(body.invoice_date) || null,
      delivery_date: cleanHiddenUnicode(body.delivery_date) || null,
      order_status: orderStatusNorm.value,
      sales_staff: cleanHiddenUnicode(body.sales_staff) || null,
      customer_name: customerName,
      address,
      district,
      province,
      phones_raw: phoneNorm.phones_raw,
      primary_phone: phoneNorm.primary_phone,
      zalo_name: cleanHiddenUnicode(body.zalo_name) || null,
      driver_phone: cleanHiddenUnicode(body.driver_phone) || null,
      brand: brandNorm.value,
      vehicle_model: cleanHiddenUnicode(body.vehicle_model) || null,
      body_type: cleanHiddenUnicode(body.body_type) || null,
      vin_chassis: cleanHiddenUnicode(body.vin_chassis) || null,
      quantity: qtyNum,
      license_plate: licensePlate,
      latest_km: latestKm,
      route_code: routeCode,
      operation_notes: cleanHiddenUnicode(body.operation_notes) || null,
      general_notes: cleanHiddenUnicode(body.general_notes) || null,
      care_status: cleanHiddenUnicode(body.care_status) || "DANG_CHAM",
      zalo_status: cleanHiddenUnicode(body.zalo_status) || null,
      service_status: cleanHiddenUnicode(body.service_status) || null,
    };

    const searchIndex = buildSearchIndex(recordData);

    const created = await prisma.vehicleCustomer.create({
      data: {
        ...recordData,
        search_index: searchIndex,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/customers error:", error);
    return NextResponse.json(
      { error: "Không thể tạo mới khách hàng" },
      { status: 500 }
    );
  }
}
