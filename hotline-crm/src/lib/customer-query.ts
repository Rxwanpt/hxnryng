import { Prisma } from "@prisma/client";
import { removeVietnameseTones } from "./normalizers";

export function buildCustomerWhereFromParams(
  searchParams: URLSearchParams
): Prisma.VehicleCustomerWhereInput {
  const andConditions: Prisma.VehicleCustomerWhereInput[] = [];

  const tab = searchParams.get("tab") || "active";
  const careStatus = searchParams.get("care_status") || "";

  if (careStatus) {
    andConditions.push({ care_status: careStatus });
  } else if (tab === "active") {
    andConditions.push({
      care_status: { in: ["DANG_CHAM", "KHONG_LAM_PHIEN"] },
    });
  }

  // Global search (Name accented/unaccented, Any Phone, License Plate, VIN, Contract No)
  const rawQ = (searchParams.get("q") || "").trim();
  if (rawQ) {
    const digitsCandidate = rawQ.replace(/[\s.\-()]/g, "");
    const plateCandidate = removeVietnameseTones(rawQ).replace(/[^a-z0-9]/g, "");

    if (/^\+?\d{7,12}$/.test(digitsCandidate)) {
      const normalizedDigits = digitsCandidate.replace(/^\+?84/, "0");
      andConditions.push({
        search_index: { contains: normalizedDigits },
      });
    } else if (/^\d{2}[a-z]\d{4,6}$/.test(plateCandidate)) {
      andConditions.push({
        search_index: { contains: plateCandidate },
      });
    } else {
      const tokens = removeVietnameseTones(rawQ)
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean);
      for (const tok of tokens) {
        andConditions.push({
          search_index: { contains: tok },
        });
      }
    }
  }

  const yearStr = searchParams.get("year") || "";
  if (yearStr) {
    if (yearStr === "TRONG") {
      andConditions.push({ year: null });
    } else {
      const y = parseInt(yearStr, 10);
      if (!isNaN(y)) andConditions.push({ year: y });
    }
  }

  const brand = searchParams.get("brand") || "";
  if (brand) {
    if (brand === "CHUA_RO") {
      andConditions.push({ OR: [{ brand: null }, { brand: "" }] });
    } else {
      andConditions.push({ brand });
    }
  }

  const bodyType = (searchParams.get("body_type") || "").trim();
  if (bodyType) {
    andConditions.push({ body_type: { contains: bodyType } });
  }

  const routeCode = (searchParams.get("route_code") || "").trim();
  if (routeCode) {
    if (routeCode === "CHUA_PHAN_TUYEN") {
      andConditions.push({ OR: [{ route_code: null }, { route_code: "" }] });
    } else if (/^T[1-6]$/.test(routeCode)) {
      andConditions.push({
        OR: [
          { route_code: routeCode },
          { route_code: { startsWith: `${routeCode} ` } },
        ],
      });
    } else if (routeCode === "T7_ALL") {
      andConditions.push({
        OR: [{ route_code: "T7" }, { route_code: { startsWith: "T7 " } }],
      });
    } else {
      andConditions.push({ route_code: routeCode });
    }
  }

  const province = (searchParams.get("province") || "").trim();
  if (province) {
    const provToken = removeVietnameseTones(province);
    andConditions.push({
      OR: [
        { province: { contains: province } },
        { search_index: { contains: provToken } },
      ],
    });
  }

  const district = (searchParams.get("district") || "").trim();
  if (district) {
    const distToken = removeVietnameseTones(district);
    andConditions.push({
      OR: [
        { district: { contains: district } },
        { search_index: { contains: distToken } },
      ],
    });
  }

  const orderStatus = searchParams.get("order_status") || "";
  if (orderStatus) {
    if (orderStatus === "CHUA_CAP_NHAT") {
      andConditions.push({ OR: [{ order_status: null }, { order_status: "" }] });
    } else {
      andConditions.push({ order_status: orderStatus });
    }
  }

  const hasZalo = searchParams.get("has_zalo") || "";
  if (hasZalo === "yes") {
    andConditions.push({
      AND: [
        { zalo_status: { not: null } },
        { zalo_status: { notIn: ["", "Chưa KB", "Bị chặn", "Không dùng"] } },
      ],
    });
  } else if (hasZalo === "no") {
    andConditions.push({
      OR: [
        { zalo_status: null },
        { zalo_status: { in: ["", "Chưa KB", "Bị chặn", "Không dùng"] } },
      ],
    });
  }

  const hasService = searchParams.get("has_service") || "";
  if (hasService === "yes") {
    andConditions.push({
      AND: [
        { service_status: { not: null } },
        { service_status: { notIn: ["", "Chưa ghé", "0"] } },
      ],
    });
  } else if (hasService === "no") {
    andConditions.push({
      OR: [
        { service_status: null },
        { service_status: { in: ["", "Chưa ghé", "0"] } },
      ],
    });
  }

  const minKmStr = searchParams.get("min_km") || "";
  if (minKmStr) {
    const minKm = parseInt(minKmStr, 10);
    if (!isNaN(minKm)) {
      andConditions.push({ latest_km: { gte: minKm } });
    }
  }

  const maxKmStr = searchParams.get("max_km") || "";
  if (maxKmStr) {
    const maxKm = parseInt(maxKmStr, 10);
    if (!isNaN(maxKm)) {
      andConditions.push({ latest_km: { lte: maxKm } });
    }
  }

  const followupDue = searchParams.get("followup_due") || "";
  if (followupDue === "today") {
    const endToday = new Date();
    endToday.setHours(23, 59, 59, 999);
    andConditions.push({
      next_followup_date: { not: null, lte: endToday },
    });
  } else if (followupDue === "week") {
    const endWeek = new Date(Date.now() + 7 * 86400 * 1000);
    endWeek.setHours(23, 59, 59, 999);
    andConditions.push({
      next_followup_date: { not: null, lte: endWeek },
    });
  } else if (followupDue === "has_followup") {
    andConditions.push({
      next_followup_date: { not: null },
    });
  }

  return andConditions.length > 0 ? { AND: andConditions } : {};
}

export function buildCustomerOrderByFromParams(
  searchParams: URLSearchParams
): Prisma.VehicleCustomerOrderByWithRelationInput[] {
  const sortBy = searchParams.get("sortBy") || "year_desc";
  switch (sortBy) {
    case "year_asc":
      return [{ year: "asc" }, { id: "asc" }];
    case "km_desc":
      return [{ latest_km: "desc" }, { id: "desc" }];
    case "last_care_desc":
      return [{ last_care_date: "desc" }, { id: "desc" }];
    case "followup_asc":
      return [{ next_followup_date: "asc" }, { id: "desc" }];
    case "name_asc":
      return [{ customer_name: "asc" }];
    case "newest":
      return [{ updated_at: "desc" }, { id: "desc" }];
    case "year_desc":
    default:
      return [{ year: "desc" }, { id: "desc" }];
  }
}
