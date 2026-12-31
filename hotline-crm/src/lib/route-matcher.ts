import { cleanHiddenUnicode, removeVietnameseTones } from "./normalizers";

export interface RouteConfigSeed {
  route_group: number;
  route_code: string;
  province_name: string;
  plate_prefix: string | null;
  workshop_point: string | null;
  districts: string[];
  notes: string | null;
}

export const DEFAULT_ROUTES_CONFIG: RouteConfigSeed[] = [
  // Tuyến 1 - Tây Bắc
  {
    route_group: 1,
    route_code: "T1 SL",
    province_name: "Sơn La",
    plate_prefix: "26",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 1 - Khu vực Tây Bắc",
  },
  {
    route_group: 1,
    route_code: "T1 ĐB",
    province_name: "Điện Biên",
    plate_prefix: "27",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 1 - Khu vực Tây Bắc",
  },
  {
    route_group: 1,
    route_code: "T1 LC",
    province_name: "Lai Châu",
    plate_prefix: "25",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 1 - Khu vực Tây Bắc",
  },
  {
    route_group: 1,
    route_code: "T1 HB",
    province_name: "Hòa Bình",
    plate_prefix: "28",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 1 - Khu vực Tây Bắc",
  },

  // Tuyến 2 - Đông Bắc gần
  {
    route_group: 2,
    route_code: "T2 BN",
    province_name: "Bắc Ninh",
    plate_prefix: "99",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 2 - Bắc Ninh / Bắc Giang / Thái Nguyên",
  },
  {
    route_group: 2,
    route_code: "T2 BG",
    province_name: "Bắc Giang",
    plate_prefix: "98",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 2 - Bắc Ninh / Bắc Giang / Thái Nguyên",
  },
  {
    route_group: 2,
    route_code: "T2 TN",
    province_name: "Thái Nguyên",
    plate_prefix: "20",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 2 - Bắc Ninh / Bắc Giang / Thái Nguyên",
  },

  // Tuyến 3 - Hành lang Quốc lộ 5 & Đông Bắc ven biển
  {
    route_group: 3,
    route_code: "T3 HY",
    province_name: "Hưng Yên",
    plate_prefix: "89",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 3 - Trục QL5 & Duyên hải Đông Bắc",
  },
  {
    route_group: 3,
    route_code: "T3 HD",
    province_name: "Hải Dương",
    plate_prefix: "34",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 3 - Trục QL5 & Duyên hải Đông Bắc",
  },
  {
    route_group: 3,
    route_code: "T3 HP",
    province_name: "Hải Phòng",
    plate_prefix: "15, 16",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 3 - Trục QL5 & Duyên hải Đông Bắc",
  },
  {
    route_group: 3,
    route_code: "T3 QN",
    province_name: "Quảng Ninh",
    plate_prefix: "14",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 3 - Trục QL5 & Duyên hải Đông Bắc",
  },

  // Tuyến 4 - Trung du & Cao tốc Nội Bài - Lào Cai
  {
    route_group: 4,
    route_code: "T4 VP",
    province_name: "Vĩnh Phúc",
    plate_prefix: "88",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 4 - Trục Nội Bài - Lào Cai & Trung du",
  },
  {
    route_group: 4,
    route_code: "T4 PT",
    province_name: "Phú Thọ",
    plate_prefix: "19",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 4 - Trục Nội Bài - Lào Cai & Trung du",
  },
  {
    route_group: 4,
    route_code: "T4 YB",
    province_name: "Yên Bái",
    plate_prefix: "21",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 4 - Trục Nội Bài - Lào Cai & Trung du",
  },
  {
    route_group: 4,
    route_code: "T4 LC",
    province_name: "Lào Cai",
    plate_prefix: "24",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 4 - Trục Nội Bài - Lào Cai & Trung du",
  },
  {
    route_group: 4,
    route_code: "T4 TQ",
    province_name: "Tuyên Quang",
    plate_prefix: "22",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 4 - Trục Nội Bài - Lào Cai & Trung du",
  },

  // Tuyến 5 - Đồng bằng Nam Sông Hồng & Bắc Trung Bộ
  {
    route_group: 5,
    route_code: "T5 TB",
    province_name: "Thái Bình",
    plate_prefix: "17",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 5 - Nam Đồng bằng Bắc Bộ & Bắc Trung Bộ",
  },
  {
    route_group: 5,
    route_code: "T5 NĐ",
    province_name: "Nam Định",
    plate_prefix: "18",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 5 - Nam Đồng bằng Bắc Bộ & Bắc Trung Bộ",
  },
  {
    route_group: 5,
    route_code: "T5 HN",
    province_name: "Hà Nam",
    plate_prefix: "90",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 5 - Nam Đồng bằng Bắc Bộ & Bắc Trung Bộ",
  },
  {
    route_group: 5,
    route_code: "T5 NB",
    province_name: "Ninh Bình",
    plate_prefix: "35",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 5 - Nam Đồng bằng Bắc Bộ & Bắc Trung Bộ",
  },
  {
    route_group: 5,
    route_code: "T5 TH",
    province_name: "Thanh Hóa",
    plate_prefix: "36",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 5 - Nam Đồng bằng Bắc Bộ & Bắc Trung Bộ",
  },
  {
    route_group: 5,
    route_code: "T5 NA",
    province_name: "Nghệ An",
    plate_prefix: "37",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 5 - Nam Đồng bằng Bắc Bộ & Bắc Trung Bộ",
  },

  // Tuyến 6 - Hà Nội (Phân về 3 Điểm Xưởng Dịch vụ)
  {
    route_group: 6,
    route_code: "T6 NH",
    province_name: "Hà Nội - Điểm Thường Tín / Ngọc Hồi",
    plate_prefix: "29, 30, 31, 32, 33, 40",
    workshop_point: "Xưởng Ngọc Hồi",
    districts: [
      "Ba Đình",
      "Đống Đa",
      "Thanh Xuân",
      "Thường Tín",
      "Thanh Trì",
      "Hoàng Mai",
      "Hai Bà Trưng",
      "Phú Xuyên",
      "Hưng Đạo",
      "Dương Hòa",
    ],
    notes: "Phụ trách khu vực Nam & Trung tâm Hà Nội (Trục Giải Phóng - Ngọc Hồi - Thường Tín)",
  },
  {
    route_group: 6,
    route_code: "T6 CM",
    province_name: "Hà Nội - Điểm Chương Mỹ",
    plate_prefix: "29, 30, 31, 32, 33, 40",
    workshop_point: "Xưởng Chương Mỹ",
    districts: [
      "Chương Mỹ",
      "Thanh Oai",
      "Hà Đông",
      "Phúc Thọ",
      "Sơn Tây",
      "Hoài Đức",
      "Đan Phượng",
      "Mỹ Đức",
      "Ứng Hòa",
      "Ba Vì",
      "Quốc Oai",
      "Thạch Thất",
      "Kiến Hưng",
      "Mỹ Đình",
    ],
    notes: "Phụ trách khu vực Tây & Tây Nam Hà Nội (Trục QL6 - Hà Đông - Chương Mỹ - Đại lộ Thăng Long)",
  },
  {
    route_group: 6,
    route_code: "T6 ML",
    province_name: "Hà Nội - Điểm Mê Linh",
    plate_prefix: "29, 30, 31, 32, 33, 40",
    workshop_point: "Xưởng Mê Linh",
    districts: [
      "Bắc Từ Liêm",
      "Cầu Giấy",
      "Đông Anh",
      "Gia Lâm",
      "Hoàn Kiếm",
      "Long Biên",
      "Mê Linh",
      "Nam Từ Liêm",
      "Sóc Sơn",
      "Tây Hồ",
    ],
    notes: "Phụ trách khu vực Bắc & Đông Bắc Hà Nội (Trục Mê Linh - Đông Anh - Long Biên - Gia Lâm)",
  },

  // Tuyến 7 - Vùng cao phía Bắc & Tỉnh lẻ xa
  {
    route_group: 7,
    route_code: "T7 BC",
    province_name: "Bắc Kạn",
    plate_prefix: "97",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 7 - Vùng cao Đông Bắc",
  },
  {
    route_group: 7,
    route_code: "T7 CB",
    province_name: "Cao Bằng",
    plate_prefix: "11",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 7 - Vùng cao Đông Bắc",
  },
  {
    route_group: 7,
    route_code: "T7 HG",
    province_name: "Hà Giang",
    plate_prefix: "23",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 7 - Vùng cao Đông Bắc",
  },
  {
    route_group: 7,
    route_code: "T7 LS",
    province_name: "Lạng Sơn",
    plate_prefix: "12",
    workshop_point: null,
    districts: [],
    notes: "Tuyến 7 - Vùng cao Đông Bắc",
  },
  {
    route_group: 7,
    route_code: "T7",
    province_name: "Các tỉnh lẻ khác (Miền Trung / Miền Nam)",
    plate_prefix: "38, 43, 51, 60, 61...",
    workshop_point: null,
    districts: [],
    notes: "Khách mua xe từ các tỉnh ngoài 6 tuyến chính",
  },
];

export interface RouteRuleLike {
  route_group: number;
  route_code: string;
  province_name: string;
  plate_prefix?: string | null;
  workshop_point?: string | null;
  districts_json?: string | null;
}

const HANOI_PREFIXES = new Set(["29", "30", "31", "32", "33", "40"]);

function normalizeDistrictKey(raw: string): string {
  let s = removeVietnameseTones(raw)
    .replace(/\b(quan|huyen|thi xa|phuong|xa|tp|thanh pho)\b/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Fix common typos found in Excel data ("Uứng Hòa" -> "uung hoa", "Hòai Đức" -> "hoai duc")
  s = s.replace(/^uung hoa$/, "ung hoa").replace(/^bac tu niem$/, "bac tu liem");
  return s;
}

export function cleanExistingRouteCode(
  rawRoute: unknown,
  fallbackContext?: {
    province?: string | null;
    district?: string | null;
    address?: string | null;
    licensePlate?: string | null;
  },
  rules?: RouteRuleLike[]
): string | null {
  const cleaned = cleanHiddenUnicode(rawRoute)
    .replace(/[·•.,;]+$/g, "")
    .replace(/\s+/g, " ")
    .toUpperCase()
    .trim();

  // Fix typo like "46246" (Excel serial accidentally typed into route column) or empty
  if (!cleaned || /^\d+$/.test(cleaned)) {
    if (fallbackContext) {
      return suggestRouteCode(fallbackContext, rules).route_code;
    }
    return null;
  }

  // Normalize "T5 ND" -> "T5 NĐ", "T1 DB" -> "T1 ĐB"
  if (cleaned === "T5 ND") return "T5 NĐ";
  if (cleaned === "T1 DB") return "T1 ĐB";
  if (cleaned === "T6" && fallbackContext) {
    const suggested = suggestRouteCode(fallbackContext, rules).route_code;
    if (suggested && suggested.startsWith("T6 ")) return suggested;
    return "T6 NH";
  }

  return cleaned;
}

export function suggestRouteCode(
  input: {
    province?: string | null;
    district?: string | null;
    address?: string | null;
    licensePlate?: string | null;
  },
  customRules?: RouteRuleLike[]
): {
  route_code: string | null;
  reason: string | null;
  workshop_point: string | null;
} {
  const activeRules: RouteRuleLike[] =
    customRules && customRules.length > 0
      ? customRules
      : DEFAULT_ROUTES_CONFIG.map((r) => ({
          ...r,
          districts_json: JSON.stringify(r.districts),
        }));

  const provNorm = removeVietnameseTones(input.province || "");
  const distNorm = normalizeDistrictKey(input.district || "");
  const addrNorm = removeVietnameseTones(input.address || "");
  const plateClean = (input.licensePlate || "").trim().toUpperCase();
  const platePrefixMatch = plateClean.match(/^(\d{2})/);
  const platePrefix = platePrefixMatch ? platePrefixMatch[1] : null;

  const isHanoi =
    provNorm.includes("ha noi") ||
    provNorm === "hn" ||
    (!provNorm && platePrefix !== null && HANOI_PREFIXES.has(platePrefix));

  // 1. Hanoi 3-workshop district matching (T6 NH, T6 CM, T6 ML)
  if (isHanoi) {
    const t6Rules = activeRules.filter((r) => r.route_group === 6);
    for (const r of t6Rules) {
      let districts: string[] = [];
      try {
        districts = r.districts_json ? JSON.parse(r.districts_json) : [];
      } catch {
        districts = [];
      }
      for (const d of districts) {
        const dKey = normalizeDistrictKey(d);
        if (!dKey) continue;
        if (
          (distNorm && (distNorm === dKey || distNorm.includes(dKey))) ||
          (!distNorm && addrNorm && addrNorm.includes(dKey))
        ) {
          return {
            route_code: r.route_code,
            reason: `Hà Nội (${d}) → ${r.workshop_point || r.route_code}`,
            workshop_point: r.workshop_point || null,
          };
        }
      }
    }
    // If Hanoi but district unknown, check address fallback or default T6 NH
    return {
      route_code: "T6 NH",
      reason: "Hà Nội (chưa rõ Quận/Huyện → mặc định Điểm Ngọc Hồi)",
      workshop_point: "Xưởng Ngọc Hồi",
    };
  }

  // 2. Match non-Hanoi Province Name
  if (provNorm) {
    for (const r of activeRules) {
      if (r.route_group === 6 || r.route_code === "T7") continue;
      const ruleProv = removeVietnameseTones(r.province_name);
      if (
        ruleProv &&
        (provNorm === ruleProv ||
          provNorm.includes(ruleProv) ||
          ruleProv.includes(provNorm))
      ) {
        return {
          route_code: r.route_code,
          reason: `Tỉnh ${r.province_name} → ${r.route_code}`,
          workshop_point: null,
        };
      }
    }
  }

  // 3. Match by License Plate Prefix (2 digits)
  if (platePrefix) {
    if (HANOI_PREFIXES.has(platePrefix)) {
      return {
        route_code: "T6 NH",
        reason: `Biển số đầu ${platePrefix} (Hà Nội)`,
        workshop_point: "Xưởng Ngọc Hồi",
      };
    }
    for (const r of activeRules) {
      if (!r.plate_prefix || r.route_group === 6 || r.route_code === "T7") {
        continue;
      }
      const prefixes = r.plate_prefix
        .split(/[,\/\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (prefixes.includes(platePrefix)) {
        return {
          route_code: r.route_code,
          reason: `Đầu biển số ${platePrefix} (${r.province_name}) → ${r.route_code}`,
          workshop_point: null,
        };
      }
    }
  }

  // 4. Non-northern province present -> T7 (Các tỉnh lẻ khác)
  if (provNorm) {
    return {
      route_code: "T7",
      reason: `Tỉnh ngoài 6 tuyến miền Bắc (${input.province}) → T7`,
      workshop_point: null,
    };
  }

  return { route_code: null, reason: null, workshop_point: null };
}

export function inferWorkshopFromRouteOrText(
  routeCode?: string | null,
  hintText?: string | null
): string {
  if (hintText) {
    const n = removeVietnameseTones(hintText);
    if (n.includes("ngoc hoi") || n.includes("thuong tin")) return "Xưởng Ngọc Hồi";
    if (n.includes("chuong my") || n.includes("ha dong")) return "Xưởng Chương Mỹ";
    if (n.includes("me linh") || n.includes("dong anh")) return "Xưởng Mê Linh";
  }
  const rc = (routeCode || "").toUpperCase();
  if (rc === "T6 NH" || rc.startsWith("T3") || rc.startsWith("T5")) {
    return "Xưởng Ngọc Hồi";
  }
  if (rc === "T6 CM" || rc.startsWith("T1")) {
    return "Xưởng Chương Mỹ";
  }
  if (rc === "T6 ML" || rc.startsWith("T2") || rc.startsWith("T4") || rc.startsWith("T7")) {
    return "Xưởng Mê Linh";
  }
  return "Xưởng Ngọc Hồi";
}
