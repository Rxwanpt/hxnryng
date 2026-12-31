import { Prisma, VehicleCustomer } from "@prisma/client";
import { removeVietnameseTones } from "./normalizers";

export type GeoLevel = "province" | "ward";
export type TimeMode = "year" | "month";
export type MetricMode = "all" | "uncontacted" | "contacted";
export type HotlineFeedbackCategory =
  | "POSITIVE"
  | "NEUTRAL"
  | "ISSUE"
  | "NO_RESPONSE"
  | "NOT_CONTACTED";

export const HOTLINE_FEEDBACK_LABELS: Record<HotlineFeedbackCategory, string> =
  {
    POSITIVE: "Phản hồi tốt",
    NEUTRAL: "Ghi nhận vận hành",
    ISSUE: "Phản ánh / Lỗi",
    NO_RESPONSE: "Không nghe máy",
    NOT_CONTACTED: "Chưa gọi",
  };

export interface MatrixColumnDef {
  key: string;
  label: string;
}

export interface ModelStatItem {
  model: string;
  count: number;
}

export interface PeriodBreakdownItem {
  key: string;
  label: string;
  count: number;
  responded: number;
  attempted: number;
}

export interface SubWardStatItem {
  key: string;
  name: string;
  total: number;
  attemptedCount: number;
  respondedCount: number;
  noResponseCount: number;
  responseRate: number;
  positiveCount: number;
  issueCount: number;
}

export interface LocationMatrixRow {
  key: string;
  name: string;
  parentLabel: string;
  provinceKey: string;
  provinceName: string;
  isUnknownLocation: boolean;
  cells: Record<string, number>;
  respondedCells: Record<string, number>;
  noResponseCells: Record<string, number>;
  unknownPeriodCount: number;
  total: number;
  sharePercent: number;
  allVehiclesCount: number;
  attemptedCount: number;
  respondedCount: number;
  noResponseCount: number;
  notContactedCount: number;
  responseRate: number;
  positiveCount: number;
  neutralCount: number;
  issueCount: number;
  positiveRate: number;
  neutralRate: number;
  issueRate: number;
  contactedCount: number;
  uncontactedCount: number;
  contactedRate: number;
  dealerServiceCount: number;
  outsideServiceCount: number;
  topModels: ModelStatItem[];
  topModelsText: string;
  cargoTags: string[];
  hotlineSummaryText: string;
  periodBreakdown: PeriodBreakdownItem[];
  topWards: SubWardStatItem[];
}

const PROVINCE_CANONICAL_MAP: Record<string, string> = {
  "ha noi": "Hà Nội",
  "tp ha noi": "Hà Nội",
  hn: "Hà Nội",
  "quang bi": "Hà Nội",
  "phu tho": "Phú Thọ",
  "son la": "Sơn La",
  "hung yen": "Hưng Yên",
  "bac ninh": "Bắc Ninh",
  "vinh phuc": "Vĩnh Phúc",
  "hai phong": "Hải Phòng",
  "tp hai phong": "Hải Phòng",
  "bac giang": "Bắc Giang",
  "hai duong": "Hải Dương",
  "lao cai": "Lào Cai",
  "thanh hoa": "Thanh Hóa",
  "tinh thanh hoa": "Thanh Hóa",
  "thai binh": "Thái Bình",
  "quang ninh": "Quảng Ninh",
  "ninh binh": "Ninh Bình",
  "thai nguyen": "Thái Nguyên",
  "hoa binh": "Hòa Bình",
  "nam dinh": "Nam Định",
  "tuyen quang": "Tuyên Quang",
  "yen bai": "Yên Bái",
  "nghe an": "Nghệ An",
  "dien bien": "Điện Biên",
  "ha nam": "Hà Nam",
  "ha giang": "Hà Giang",
  "lang son": "Lạng Sơn",
  "lai chau": "Lai Châu",
  "ha tinh": "Hà Tĩnh",
  "cao bang": "Cao Bằng",
  "bac can": "Bắc Kạn",
  "bac kan": "Bắc Kạn",
  "ho chi minh": "TP. Hồ Chí Minh",
  "tp hcm": "TP. Hồ Chí Minh",
  "tp ho chi minh": "TP. Hồ Chí Minh",
  hcm: "TP. Hồ Chí Minh",
  "vung tau": "Bà Rịa - Vũng Tàu",
  "ba ria vung tau": "Bà Rịa - Vũng Tàu",
  "lam dong": "Lâm Đồng",
  "an giang": "An Giang",
  "quang binh": "Quảng Bình",
  "da nang": "Đà Nẵng",
  hue: "Thừa Thiên Huế",
  "thua thien hue": "Thừa Thiên Huế",
  "quang ngai": "Quảng Ngãi",
  "tay ninh": "Tây Ninh",
  "dak lak": "Đắk Lắk",
  "dac lak": "Đắk Lắk",
  "buon ma thuot": "Đắk Lắk",
  "dak nong": "Đắk Nông",
  "dac nong": "Đắk Nông",
  "dong nai": "Đồng Nai",
  "binh dinh": "Bình Định",
  "gia lai": "Gia Lai",
  "khanh hoa": "Khánh Hòa",
  "long an": "Long An",
};

function toCleanTitleCase(input: string): string {
  return input
    .trim()
    .replace(/\.+$/, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const upper = w.toUpperCase();
      if (upper === "TP" || upper === "TP." || upper === "TX") {
        return upper.replace(".", "");
      }
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ");
}

export function canonicalizeProvince(raw?: string | null): {
  key: string;
  name: string;
  isMissing: boolean;
} {
  if (!raw) {
    return {
      key: "__UNKNOWN_PROV__",
      name: "Chưa rõ Tỉnh / TP",
      isMissing: true,
    };
  }
  const norm = removeVietnameseTones(raw)
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!norm || /^\d+$/.test(norm)) {
    return {
      key: "__UNKNOWN_PROV__",
      name: "Chưa rõ Tỉnh / TP",
      isMissing: true,
    };
  }

  const mapped = PROVINCE_CANONICAL_MAP[norm];
  if (mapped) {
    return {
      key: removeVietnameseTones(mapped).replace(/[^a-z0-9]+/g, "_"),
      name: mapped,
      isMissing: false,
    };
  }

  const title = toCleanTitleCase(raw);
  return {
    key: norm.replace(/\s+/g, "_"),
    name: title,
    isMissing: false,
  };
}

const SPECIAL_AREA_SPELLING: Record<string, string> = {
  "ung hoa": "Ứng Hòa",
  "hoai duc": "Hoài Đức",
  "chuong my": "Chương Mỹ",
  "thuong tin": "Thường Tín",
  "thanh tri": "Thanh Trì",
  "dong anh": "Đông Anh",
  "me linh": "Mê Linh",
  "soc son": "Sóc Sơn",
  "gia lam": "Gia Lâm",
  "long bien": "Long Biên",
  "ha dong": "Hà Đông",
  "thanh oai": "Thanh Oai",
  "quoc oai": "Quốc Oai",
  "thach that": "Thạch Thất",
  "ba vi": "Ba Vì",
  "son tay": "Sơn Tây",
  "phuc tho": "Phúc Thọ",
  "dan phuong": "Đan Phượng",
  "my duc": "Mỹ Đức",
  "phu xuyen": "Phú Xuyên",
  "hoang mai": "Hoàng Mai",
  "bac tu liem": "Bắc Từ Liêm",
  "nam tu liem": "Nam Từ Liêm",
  "cau giay": "Cầu Giấy",
  "thanh xuan": "Thanh Xuân",
  "dong da": "Đống Đa",
  "hai ba trung": "Hai Bà Trưng",
  "ba dinh": "Ba Đình",
  "hoan kiem": "Hoàn Kiếm",
  "tay ho": "Tây Hồ",
  "my dinh": "Mỹ Đình",
  "tu liem": "Từ Liêm",
  "dinh cong": "Định Công",
  "thanh liet": "Thanh Liệt",
  "phu dong": "Phù Đổng",
  "ha bang": "Hạ Bằng",
  "kieu phu": "Kiều Phú",
  "ngoc hoi": "Ngọc Hồi",
  "phu nghia": "Phú Nghĩa",
  "phuc loc": "Phúc Lộc",
  "dan hoa": "Dân Hòa",
  "an khanh": "An Khánh",
  "tu son": "Từ Sơn",
  "viet tri": "Việt Trì",
};

const HANOI_PRE2025_DISTRICTS = new Set([
  "ba dinh",
  "hoan kiem",
  "tay ho",
  "long bien",
  "cau giay",
  "dong da",
  "hai ba trung",
  "hoang mai",
  "thanh xuan",
  "soc son",
  "dong anh",
  "gia lam",
  "nam tu liem",
  "thanh tri",
  "bac tu liem",
  "me linh",
  "ha dong",
  "son tay",
  "ba vi",
  "phuc tho",
  "dan phuong",
  "hoai duc",
  "quoc oai",
  "thach that",
  "chuong my",
  "thanh oai",
  "thuong tin",
  "phu xuyen",
  "ung hoa",
  "my duc",
]);

// Supports "Xã Kiều Phú", "Phường Thanh Liệt", "P Từ Liêm", "P. Định Công", "Thị trấn Xuân Mai"
const EXPLICIT_WARD_RE =
  /(?:^|[,;\s-])(xã|phường|thị trấn|p\.?|x\.?)\s+([A-ZÀ-Ỹ][A-ZÀ-Ỹa-zà-ỹ0-9\s]{1,24}?)(?:,|;|-|\)|\||\.|$)/i;

const NON_WARD_TOKENS_RE =
  /\b(so nha|sn|ngo|ngach|hem|duong|pho|thon|xom|doi|to|tdp|ap|ban|lang|tieu khu|khu|cum|kcn|lo|km|ql|quoc lo|tinh lo|toa nha|chung cu|tap the|dai hoc|cty|cong ty|vietnam|\d+)\b/;

function formatWardBaseName(rawBase: string): { key: string; baseName: string } {
  let norm = removeVietnameseTones(rawBase)
    .replace(/^(quan|huyen|thi xa|tx|thanh pho|tp|xa|phuong|thi tran)\s+/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  norm = norm
    .replace(/^uung hoa$/, "ung hoa")
    .replace(/^bac tu niem$/, "bac tu liem");

  const baseName =
    SPECIAL_AREA_SPELLING[norm] ||
    toCleanTitleCase(
      rawBase
        .replace(
          /^(quận|huyện|thị xã|tx\.?|thành phố|tp\.?|xã|phường|thị trấn|p\.?|x\.?)\s+/i,
          ""
        )
        .trim()
    );

  return {
    key: norm.replace(/\s+/g, "_"),
    baseName,
  };
}

export function extractWardFromAddress(
  address?: string | null,
  districtCol?: string | null,
  province?: string | null,
  year?: number | null
): {
  key: string;
  name: string;
  hasExplicitPrefix: boolean;
  isMissing: boolean;
} {
  // 1. Explicit Xã / Phường / P / Thị trấn in Col K (districtCol)
  if (districtCol) {
    const dm = districtCol
      .trim()
      .match(/^(xã|phường|thị trấn|p\.?|x\.?)\s+([A-ZÀ-Ỹa-zà-ỹ].+)$/i);
    if (dm) {
      const pNorm = removeVietnameseTones(dm[1]);
      const prefix = pNorm.startsWith("p")
        ? "Phường"
        : pNorm.startsWith("thi")
        ? "Thị trấn"
        : "Xã";
      const { key, baseName } = formatWardBaseName(dm[2]);
      if (key && !/^\d+$/.test(key)) {
        return {
          key,
          name: `${prefix} ${baseName}`,
          hasExplicitPrefix: true,
          isMissing: false,
        };
      }
    }
  }

  // 2. Explicit Xã / Phường / P / Thị trấn inside full address
  if (address) {
    const m = address.match(EXPLICIT_WARD_RE);
    if (m) {
      const rawPrefix = removeVietnameseTones(m[1]);
      let prefix = "Xã";
      if (rawPrefix.startsWith("p")) prefix = "Phường";
      else if (rawPrefix.startsWith("thi tran")) prefix = "Thị trấn";

      const cut = m[2]
        .split(/\b(?:huyện|quận|thị xã|tp\.?|thành phố|tỉnh)\b/i)[0]
        .trim();
      const { key, baseName } = formatWardBaseName(cut);

      if (
        cut.length >= 2 &&
        cut.length <= 25 &&
        key &&
        key.split("_").length <= 4 &&
        !/^\d+$/.test(key) &&
        !NON_WARD_TOKENS_RE.test(key.replace(/_/g, " "))
      ) {
        return {
          key,
          name: `${prefix} ${baseName}`,
          hasExplicitPrefix: true,
          isMissing: false,
        };
      }
    }
  }

  const provNorm = removeVietnameseTones(province || "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // 3. Post-2025 two-tier era (year >= 2026) or post-merger commune entered directly in Col K
  if (districtCol) {
    const { key, baseName } = formatWardBaseName(districtCol);
    const spaceNorm = key.replace(/_/g, " ");
    const isHanoiNewWard =
      (provNorm.includes("ha noi") || provNorm === "hn") &&
      spaceNorm.length >= 3 &&
      !HANOI_PRE2025_DISTRICTS.has(spaceNorm);

    if (
      key &&
      !/^\d+$/.test(key) &&
      !NON_WARD_TOKENS_RE.test(spaceNorm) &&
      (isHanoiNewWard || (year && year >= 2026))
    ) {
      return {
        key,
        name: baseName,
        hasExplicitPrefix: false,
        isMissing: false,
      };
    }
  }

  // 4. Comma-separated segment in address before Col K (historical 3-tier: "..., Thanh Liệt, Thanh Trì, Hà Nội")
  //    OR immediately before Province/City (modern 2-tier: "..., An Khánh, Hà Nội" / "Lam Sơn, Sơn Đông, Phú Thọ")
  if (address) {
    const parts = address
      .split(/[,;-]+/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (districtCol) {
      const distNorm = formatWardBaseName(districtCol).key.replace(/_/g, " ");
      if (distNorm) {
        for (let i = 1; i < parts.length; i++) {
          const segNorm = formatWardBaseName(parts[i]).key.replace(/_/g, " ");
          if (segNorm === distNorm) {
            const candRaw = parts[i - 1];
            const { key, baseName } = formatWardBaseName(candRaw);
            const candSpace = key.replace(/_/g, " ");
            if (
              candRaw.length >= 3 &&
              candRaw.length <= 24 &&
              candSpace.split(" ").length <= 4 &&
              !NON_WARD_TOKENS_RE.test(candSpace) &&
              candSpace !== distNorm
            ) {
              return {
                key,
                name: baseName,
                hasExplicitPrefix: false,
                isMissing: false,
              };
            }
            break;
          }
        }
      }
    }

    // Modern 2-tier address ending in "[..., Xã/Phường, Tỉnh/TP]" when Col K is blank
    if (!districtCol && provNorm && parts.length >= 2) {
      const provCanonical = canonicalizeProvince(province);
      const targetProvNorm = provCanonical.key.replace(/_/g, " ");
      for (let i = parts.length - 1; i >= 1; i--) {
        const segProv = canonicalizeProvince(parts[i]);
        const segNorm = segProv.key.replace(/_/g, " ");
        if (!segProv.isMissing && segNorm === targetProvNorm) {
          const candRaw = parts[i - 1];
          const { key, baseName } = formatWardBaseName(candRaw);
          const candSpace = key.replace(/_/g, " ");
          if (
            candRaw.length >= 3 &&
            candRaw.length <= 24 &&
            candSpace.split(" ").length <= 4 &&
            !NON_WARD_TOKENS_RE.test(candSpace) &&
            candSpace !== targetProvNorm
          ) {
            return {
              key,
              name: baseName,
              hasExplicitPrefix: false,
              isMissing: false,
            };
          }
          break;
        }
      }
    }
  }

  // 5. Fallback: if historical row only recorded Col K (e.g., Đông Anh, Sóc Sơn, Mê Linh, Thường Tín, Từ Sơn, Việt Trì — now central Xã/Phường names under their Tỉnh/TP)
  if (districtCol) {
    const { key, baseName } = formatWardBaseName(districtCol);
    const spaceNorm = key.replace(/_/g, " ");
    if (
      key &&
      !/^\d+$/.test(key) &&
      spaceNorm.length >= 2 &&
      !NON_WARD_TOKENS_RE.test(spaceNorm)
    ) {
      return {
        key,
        name: baseName,
        hasExplicitPrefix: false,
        isMissing: false,
      };
    }
  }

  return {
    key: "__UNKNOWN_WARD__",
    name: "Chưa rõ Xã / Phường",
    hasExplicitPrefix: false,
    isMissing: true,
  };
}

export function extractRecordMonth(rec: {
  delivery_date?: string | null;
  contract_date?: string | null;
  invoice_date?: string | null;
}): number | null {
  const candidates = [rec.delivery_date, rec.contract_date, rec.invoice_date];
  for (const s of candidates) {
    if (!s) continue;
    const m = String(s).match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);
    if (m) {
      const p1 = parseInt(m[1], 10);
      const p2 = parseInt(m[2], 10);
      const month =
        p2 >= 1 && p2 <= 12 ? p2 : p1 >= 1 && p1 <= 12 ? p1 : null;
      if (month !== null) return month;
    }
  }
  return null;
}

export function hasVisitedService(serviceStatus?: string | null): boolean {
  if (!serviceStatus) return false;
  const s = serviceStatus.trim();
  return s !== "" && s !== "0" && s !== "Chưa ghé";
}

// ============================================================
// HOTLINE RESPONSE RATE & FEEDBACK QUALITY CLASSIFIER
// ============================================================
const NO_RESPONSE_RE =
  /\b(knm|khong nghe may|thue bao|tat may|may ban|duong day ban|khong lien lac duoc|khong lien he duoc|sai so|nham so|nham may|chua nghe may)\b/;

const ISSUE_FEEDBACK_RE =
  /\b(chua het loi|bao loi|co loi|bi loi|khong lam duoc|k lam duoc|k sua dc|khong sua duoc|non tre|khong yen tam|k yen tam|tieng keu|bi keu|khong mat|bi cung|vo lang con hoi cung|bi hong|hong coi|truc trac|phan nan|thai do|cho lau|chay dau|ton dau|hao dau|thay con hoi som|bi rung|bi giat)\b/;

const POSITIVE_FEEDBACK_RE =
  /\b(on dinh|chay on|chay deu|muot|tot|hai long|nhiet tinh|binh thuong|bthg|chua gap van de|chua co van de|chua van de gi|khoe|ok)\b/;

const DEALER_SERVICE_RE =
  /\b(me linh|ngoc hoi|chuong my|thuong tin|dong nam|dai ly|hai nam|an manh|ve xuong|qua xuong|ghe xuong)\b/;
const OUTSIDE_SERVICE_RE =
  /\b(gan nha|gara ngoai|ben ngoai|tu bao duong|tu bd|bd ngoai|sua ngoai)\b/;

const CARGO_RULES: Array<{ label: string; re: RegExp }> = [
  {
    label: "Nông sản / Hoa quả",
    re: /\b(nong san|rau|hoa qua|trai cay|lua|gao|ngo|san)\b/,
  },
  {
    label: "Vật liệu xây dựng",
    re: /\b(vat lieu|vlxd|cat|da|xi mang|gach|sat|thep|nhom kinh)\b/,
  },
  {
    label: "Tạp hóa / Hàng khô",
    re: /\b(tap hoa|do kho|hang kho|banh keo|nuoc ngot|bia|sua|thuc pham)\b/,
  },
  { label: "Nội thất / Gỗ", re: /\b(noi that|go|ban ghe|chan ga|dem)\b/ },
  { label: "Bao bì / Giấy", re: /\b(bao bi|giay|carton|nhua|pallet)\b/ },
  {
    label: "Chăn nuôi / Cám",
    re: /\b(cam|gia suc|gia cam|lon|ga|thuy san|ca)\b/,
  },
  {
    label: "Hàng công ty / KCN",
    re: /\b(hang cty|hang cong ty|kcn|linh kien|dien tu|chuyen phat)\b/,
  },
];

export interface HotlineFeedbackClassification {
  category: HotlineFeedbackCategory;
  label: string;
  isAttempted: boolean;
  isResponded: boolean;
  isDealerService: boolean;
  isOutsideService: boolean;
  cargoLabels: string[];
}

export function classifyHotlineRecord(rec: {
  care_status?: string | null;
  last_care_date?: Date | string | null;
  last_care_summary?: string | null;
  operation_notes?: string | null;
  service_status?: string | null;
  care_logs?: Array<{ care_content: string | null; has_issue: boolean }>;
  post_service_feedbacks?: Array<{ id: number }>;
}): HotlineFeedbackClassification {
  const fullCareRaw =
    rec.care_logs && rec.care_logs.length > 0
      ? rec.care_logs
          .map((c) => c.care_content || "")
          .filter(Boolean)
          .join(" ")
      : rec.last_care_summary || "";

  const careText = removeVietnameseTones(fullCareRaw);
  const opText = removeVietnameseTones(rec.operation_notes || "");
  const combined = `${opText} ${careText}`.trim();

  const hasTicket =
    (rec.post_service_feedbacks && rec.post_service_feedbacks.length > 0) ||
    Boolean(rec.care_logs?.some((c) => c.has_issue));

  const hasAttempt = Boolean(
    rec.last_care_date ||
      careText ||
      opText ||
      hasTicket ||
      rec.care_status === "SAI_SO_THUE_BAO"
  );

  const isDealerService =
    hasVisitedService(rec.service_status) || DEALER_SERVICE_RE.test(combined);
  const isOutsideService = OUTSIDE_SERVICE_RE.test(combined);

  const cargoLabels: string[] = [];
  if (opText) {
    for (const rule of CARGO_RULES) {
      if (rule.re.test(opText)) {
        cargoLabels.push(rule.label);
      }
    }
  }

  let category: HotlineFeedbackCategory = "NOT_CONTACTED";

  if (!hasAttempt) {
    category = "NOT_CONTACTED";
  } else {
    const onlyUnreachable =
      rec.care_status === "SAI_SO_THUE_BAO" ||
      (NO_RESPONSE_RE.test(careText) &&
        !POSITIVE_FEEDBACK_RE.test(careText) &&
        !ISSUE_FEEDBACK_RE.test(careText) &&
        !opText &&
        !hasTicket);

    if (onlyUnreachable) {
      category = "NO_RESPONSE";
    } else if (
      hasTicket ||
      (ISSUE_FEEDBACK_RE.test(careText) &&
        !/\b(chua co loi|khong co loi)\b/.test(careText))
    ) {
      category = "ISSUE";
    } else if (POSITIVE_FEEDBACK_RE.test(careText)) {
      category = "POSITIVE";
    } else {
      category = "NEUTRAL";
    }
  }

  const isAttempted = category !== "NOT_CONTACTED";
  const isResponded =
    category === "POSITIVE" || category === "NEUTRAL" || category === "ISSUE";

  return {
    category,
    label: HOTLINE_FEEDBACK_LABELS[category],
    isAttempted,
    isResponded,
    isDealerService,
    isOutsideService,
    cargoLabels,
  };
}

export function hasHotlineContacted(rec: {
  care_status?: string | null;
  last_care_date?: Date | string | null;
  last_care_summary?: string | null;
  operation_notes?: string | null;
}): boolean {
  return classifyHotlineRecord(rec).isAttempted;
}

export type LocationRecordInput = Pick<
  VehicleCustomer,
  | "id"
  | "year"
  | "contract_date"
  | "invoice_date"
  | "delivery_date"
  | "brand"
  | "vehicle_model"
  | "address"
  | "district"
  | "province"
  | "route_code"
  | "care_status"
  | "service_status"
  | "last_care_date"
  | "last_care_summary"
  | "operation_notes"
> & {
  care_logs?: Array<{ care_content: string | null; has_issue: boolean }>;
  post_service_feedbacks?: Array<{ id: number }>;
};

export interface MatrixQueryParams {
  geoLevel: GeoLevel;
  timeMode: TimeMode;
  selectedYear: number | null;
  yearFilterKey: string;
  selectedMonth: number | null;
  metricMode: MetricMode;
  provinceFilter: string;
  brand: string;
  excludeSold: boolean;
  where: Prisma.VehicleCustomerWhereInput;
}

export function parseMatrixParams(
  searchParams: URLSearchParams
): MatrixQueryParams {
  const geoRaw = searchParams.get("geoLevel") || "province";
  // Post-2025 2-tier system: only "province" (Tỉnh / Thành phố) and "ward" (Xã / Phường thuộc Tỉnh / TP)
  const geoLevel: GeoLevel =
    geoRaw === "ward" || geoRaw === "district" ? "ward" : "province";

  const yrRaw = (searchParams.get("year") || "all").trim();
  const moRaw = (searchParams.get("month") || "").trim();
  const moNum = moRaw ? parseInt(moRaw, 10) : NaN;
  const selectedMonth =
    !isNaN(moNum) && moNum >= 1 && moNum <= 12 ? moNum : null;

  let yearFilterKey = "all";
  let selectedYear: number | null = null;

  if (yrRaw === "LE_2020") {
    yearFilterKey = "LE_2020";
  } else {
    const yrNum = parseInt(yrRaw, 10);
    if (!isNaN(yrNum) && yrNum >= 2015 && yrNum <= 2035) {
      selectedYear = yrNum;
      yearFilterKey = String(yrNum);
    }
  }

  const explicitTimeMode = searchParams.get("timeMode");
  if (
    explicitTimeMode === "month" &&
    yrRaw === "all" &&
    !searchParams.has("year")
  ) {
    selectedYear = 2026;
    yearFilterKey = "2026";
  }

  const timeMode: TimeMode =
    explicitTimeMode === "month" || selectedYear !== null ? "month" : "year";

  const metricRaw = searchParams.get("metric") || "all";
  const metricMode: MetricMode =
    metricRaw === "uncontacted" || metricRaw === "contacted"
      ? metricRaw
      : "all";

  const provinceFilter = (searchParams.get("provinceKey") || "").trim();
  const brand = (searchParams.get("brand") || "").trim();
  const excludeSold = searchParams.get("excludeSold") !== "0";

  const andConds: Prisma.VehicleCustomerWhereInput[] = [];
  if (excludeSold) {
    andConds.push({ care_status: { not: "DA_BAN_XE" } });
  }
  if (brand) {
    andConds.push({ brand });
  }
  if (yearFilterKey === "LE_2020") {
    andConds.push({ year: { lte: 2020 } });
  } else if (selectedYear !== null) {
    andConds.push({ year: selectedYear });
  }

  return {
    geoLevel,
    timeMode,
    selectedYear,
    yearFilterKey,
    selectedMonth,
    metricMode,
    provinceFilter,
    brand,
    excludeSold,
    where: andConds.length > 0 ? { AND: andConds } : {},
  };
}

export function getYearColumnKey(year?: number | null): string | null {
  if (!year) return null;
  if (year <= 2020) return "LE_2020";
  if (year >= 2021 && year <= 2026) return String(year);
  return String(year);
}

export function getLocationIdentity(
  rec: Pick<VehicleCustomer, "address" | "district" | "province" | "year">,
  geoLevel: GeoLevel
): {
  key: string;
  name: string;
  hasExplicitPrefix: boolean;
  parentLabel: string;
  provinceKey: string;
  provinceName: string;
  isUnknown: boolean;
} {
  const prov = canonicalizeProvince(rec.province);

  if (geoLevel === "province") {
    return {
      key: prov.key,
      name: prov.name,
      hasExplicitPrefix: true,
      parentLabel: prov.isMissing
        ? "Hồ sơ thiếu Tỉnh / TP"
        : "Tỉnh / Thành phố",
      provinceKey: prov.key,
      provinceName: prov.name,
      isUnknown: prov.isMissing,
    };
  }

  // Two-tier: Xã / Phường directly under Tỉnh / Thành phố
  const ward = extractWardFromAddress(
    rec.address,
    rec.district,
    rec.province,
    rec.year
  );

  if (ward.isMissing || prov.isMissing) {
    return {
      key: `${prov.key}__UNKNOWN_WARD__`,
      name: !prov.isMissing
        ? `Chưa rõ Xã / Phường (${prov.name})`
        : "Chưa cập nhật Xã / Phường",
      hasExplicitPrefix: false,
      parentLabel: !prov.isMissing ? prov.name : "Thiếu Tỉnh / Thành phố",
      provinceKey: prov.key,
      provinceName: prov.name,
      isUnknown: true,
    };
  }

  return {
    key: `${prov.key}__WARD__${ward.key}`,
    name: ward.name,
    hasExplicitPrefix: ward.hasExplicitPrefix,
    parentLabel: prov.name,
    provinceKey: prov.key,
    provinceName: prov.name,
    isUnknown: false,
  };
}

interface SubWardAccumulator {
  key: string;
  name: string;
  hasExplicitPrefix: boolean;
  total: number;
  attemptedCount: number;
  respondedCount: number;
  noResponseCount: number;
  positiveCount: number;
  issueCount: number;
}

interface RowAccumulator {
  row: LocationMatrixRow;
  hasExplicitPrefix: boolean;
  modelCounts: Map<string, number>;
  cargoCounts: Map<string, number>;
  subWards: Map<string, SubWardAccumulator>;
}

export function computeLocationTimeMatrix(
  records: LocationRecordInput[],
  params: MatrixQueryParams
) {
  const columns: MatrixColumnDef[] =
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

  // Build Province / City list sorted by Hotline attemptedCount then total vehicles
  const provinceOptionsMap = new Map<
    string,
    { key: string; name: string; count: number; attemptedCount: number }
  >();

  for (const rec of records) {
    if (params.selectedMonth !== null) {
      if (extractRecordMonth(rec) !== params.selectedMonth) continue;
    }
    const prov = canonicalizeProvince(rec.province);
    if (!prov.isMissing) {
      const fb = classifyHotlineRecord(rec);
      const existingP = provinceOptionsMap.get(prov.key);
      if (existingP) {
        existingP.count++;
        if (fb.isAttempted) existingP.attemptedCount++;
      } else {
        provinceOptionsMap.set(prov.key, {
          key: prov.key,
          name: prov.name,
          count: 1,
          attemptedCount: fb.isAttempted ? 1 : 0,
        });
      }
    }
  }

  const provinceOptions = Array.from(provinceOptionsMap.values()).sort(
    (a, b) => b.attemptedCount - a.attemptedCount || b.count - a.count
  );

  // When viewing Xã / Phường, always scope to the selected Tỉnh / Thành phố (defaulting to Top #1 Tỉnh/TP if not explicitly "ALL")
  const effectiveProvinceFilter =
    params.geoLevel === "ward"
      ? params.provinceFilter === "ALL"
        ? ""
        : params.provinceFilter || provinceOptions[0]?.key || ""
      : params.provinceFilter;

  const geoScopedRecords = records.filter((rec) => {
    if (effectiveProvinceFilter) {
      const prov = canonicalizeProvince(rec.province);
      if (prov.key !== effectiveProvinceFilter) return false;
    }
    return true;
  });

  const columnTotals: Record<string, number> = {};
  for (const c of columns) columnTotals[c.key] = 0;

  for (const rec of geoScopedRecords) {
    const colKey =
      params.timeMode === "year"
        ? getYearColumnKey(rec.year)
        : (() => {
            const mo = extractRecordMonth(rec);
            return mo !== null ? String(mo) : null;
          })();
    if (colKey && colKey in columnTotals) {
      columnTotals[colKey] = (columnTotals[colKey] || 0) + 1;
    }
  }

  const scopedRecords =
    params.selectedMonth !== null
      ? geoScopedRecords.filter(
          (rec) => extractRecordMonth(rec) === params.selectedMonth
        )
      : geoScopedRecords;

  const accMap = new Map<string, RowAccumulator>();
  const overallModels = new Map<string, number>();

  let summaryAllVehicles = 0;
  let summaryAttempted = 0;
  let summaryResponded = 0;
  let summaryNoResponse = 0;
  let summaryNotContacted = 0;
  let summaryPositive = 0;
  let summaryNeutral = 0;
  let summaryIssue = 0;
  let summaryDealerService = 0;
  let summaryOutsideService = 0;

  for (const rec of scopedRecords) {
    const fb = classifyHotlineRecord(rec);

    summaryAllVehicles++;
    if (fb.isAttempted) summaryAttempted++;
    else summaryNotContacted++;
    if (fb.isResponded) summaryResponded++;
    if (fb.category === "NO_RESPONSE") summaryNoResponse++;
    if (fb.category === "POSITIVE") summaryPositive++;
    if (fb.category === "NEUTRAL") summaryNeutral++;
    if (fb.category === "ISSUE") summaryIssue++;
    if (fb.isDealerService) summaryDealerService++;
    if (fb.isOutsideService) summaryOutsideService++;

    const modelClean = (rec.vehicle_model || "").trim();
    if (modelClean) {
      overallModels.set(modelClean, (overallModels.get(modelClean) || 0) + 1);
    }

    const loc = getLocationIdentity(rec, params.geoLevel);
    let acc = accMap.get(loc.key);
    if (!acc) {
      const emptyCells: Record<string, number> = {};
      const emptyResp: Record<string, number> = {};
      const emptyNoResp: Record<string, number> = {};
      for (const c of columns) {
        emptyCells[c.key] = 0;
        emptyResp[c.key] = 0;
        emptyNoResp[c.key] = 0;
      }
      acc = {
        row: {
          key: loc.key,
          name: loc.name,
          parentLabel: loc.parentLabel,
          provinceKey: loc.provinceKey,
          provinceName: loc.provinceName,
          isUnknownLocation: loc.isUnknown,
          cells: emptyCells,
          respondedCells: emptyResp,
          noResponseCells: emptyNoResp,
          unknownPeriodCount: 0,
          total: 0,
          sharePercent: 0,
          allVehiclesCount: 0,
          attemptedCount: 0,
          respondedCount: 0,
          noResponseCount: 0,
          notContactedCount: 0,
          responseRate: 0,
          positiveCount: 0,
          neutralCount: 0,
          issueCount: 0,
          positiveRate: 0,
          neutralRate: 0,
          issueRate: 0,
          contactedCount: 0,
          uncontactedCount: 0,
          contactedRate: 0,
          dealerServiceCount: 0,
          outsideServiceCount: 0,
          topModels: [],
          topModelsText: "—",
          cargoTags: [],
          hotlineSummaryText: "Chưa có dữ liệu phản hồi",
          periodBreakdown: [],
          topWards: [],
        },
        hasExplicitPrefix: loc.hasExplicitPrefix,
        modelCounts: new Map(),
        cargoCounts: new Map(),
        subWards: new Map(),
      };
      accMap.set(loc.key, acc);
    } else if (!acc.hasExplicitPrefix && loc.hasExplicitPrefix) {
      acc.row.name = loc.name;
      acc.hasExplicitPrefix = true;
    }

    acc.row.allVehiclesCount++;
    acc.row.total++;

    if (fb.isAttempted) {
      acc.row.attemptedCount++;
      acc.row.contactedCount++;
    } else {
      acc.row.notContactedCount++;
      acc.row.uncontactedCount++;
    }
    if (fb.isResponded) acc.row.respondedCount++;
    if (fb.category === "NO_RESPONSE") acc.row.noResponseCount++;
    if (fb.category === "POSITIVE") acc.row.positiveCount++;
    if (fb.category === "NEUTRAL") acc.row.neutralCount++;
    if (fb.category === "ISSUE") acc.row.issueCount++;
    if (fb.isDealerService) acc.row.dealerServiceCount++;
    if (fb.isOutsideService) acc.row.outsideServiceCount++;

    // When aggregating at Tỉnh / Thành phố level, also compute Xã / Phường belonging to each Tỉnh / Thành phố!
    if (params.geoLevel === "province" && !loc.isUnknown) {
      const wLoc = getLocationIdentity(rec, "ward");
      if (!wLoc.isUnknown) {
        let sw = acc.subWards.get(wLoc.key);
        if (!sw) {
          sw = {
            key: wLoc.key,
            name: wLoc.name,
            hasExplicitPrefix: wLoc.hasExplicitPrefix,
            total: 0,
            attemptedCount: 0,
            respondedCount: 0,
            noResponseCount: 0,
            positiveCount: 0,
            issueCount: 0,
          };
          acc.subWards.set(wLoc.key, sw);
        } else if (!sw.hasExplicitPrefix && wLoc.hasExplicitPrefix) {
          sw.name = wLoc.name;
          sw.hasExplicitPrefix = true;
        }
        sw.total++;
        if (fb.isAttempted) sw.attemptedCount++;
        if (fb.isResponded) sw.respondedCount++;
        if (fb.category === "NO_RESPONSE") sw.noResponseCount++;
        if (fb.category === "POSITIVE") sw.positiveCount++;
        if (fb.category === "ISSUE") sw.issueCount++;
      }
    }

    if (modelClean) {
      acc.modelCounts.set(
        modelClean,
        (acc.modelCounts.get(modelClean) || 0) + 1
      );
    }
    for (const cLabel of fb.cargoLabels) {
      acc.cargoCounts.set(cLabel, (acc.cargoCounts.get(cLabel) || 0) + 1);
    }

    const colKey =
      params.timeMode === "year"
        ? getYearColumnKey(rec.year)
        : (() => {
            const mo = extractRecordMonth(rec);
            return mo !== null ? String(mo) : null;
          })();

    if (colKey && colKey in acc.row.cells) {
      acc.row.cells[colKey]++;
      if (fb.isResponded) acc.row.respondedCells[colKey]++;
      if (fb.category === "NO_RESPONSE") acc.row.noResponseCells[colKey]++;
    } else {
      acc.row.unknownPeriodCount++;
    }
  }

  const grandTotal = Math.max(1, summaryAllVehicles);

  const rows = Array.from(accMap.values())
    .filter((a) => a.row.total > 0)
    .map(({ row, modelCounts, cargoCounts, subWards }) => {
      const sharePercent = Math.round((row.total / grandTotal) * 1000) / 10;
      const responseRate =
        row.attemptedCount > 0
          ? Math.round((row.respondedCount / row.attemptedCount) * 1000) / 10
          : 0;
      const positiveRate =
        row.respondedCount > 0
          ? Math.round((row.positiveCount / row.respondedCount) * 1000) / 10
          : 0;
      const neutralRate =
        row.respondedCount > 0
          ? Math.round((row.neutralCount / row.respondedCount) * 1000) / 10
          : 0;
      const issueRate =
        row.respondedCount > 0
          ? Math.round((row.issueCount / row.respondedCount) * 1000) / 10
          : 0;
      const contactedRate =
        row.allVehiclesCount > 0
          ? Math.round((row.attemptedCount / row.allVehiclesCount) * 1000) / 10
          : 0;

      const topModels = Array.from(modelCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([model, count]) => ({ model, count }));

      const topModelsText =
        topModels.length > 0
          ? topModels.map((m) => `${m.model} (${m.count})`).join(", ")
          : "—";

      const cargoTags = Array.from(cargoCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([tag]) => tag);

      const summaryParts: string[] = [];
      if (row.attemptedCount > 0) {
        summaryParts.push(
          `Phản hồi ${row.respondedCount}/${row.attemptedCount} (${responseRate}%)`
        );
      }
      if (row.issueCount > 0) {
        summaryParts.push(`${row.issueCount} phản ánh lỗi`);
      } else if (row.positiveCount > 0) {
        summaryParts.push(`${row.positiveCount} phản hồi tốt`);
      }

      const hotlineSummaryText =
        summaryParts.length > 0
          ? summaryParts.join(" · ")
          : "Chưa có dữ liệu liên hệ";

      const periodBreakdown = columns
        .map((c) => ({
          key: c.key,
          label: c.label,
          count: row.cells[c.key] || 0,
          responded: row.respondedCells[c.key] || 0,
          attempted:
            (row.respondedCells[c.key] || 0) +
            (row.noResponseCells[c.key] || 0),
        }))
        .filter((item) => item.count > 0);

      const topWards: SubWardStatItem[] = Array.from(subWards.values())
        .sort((a, b) => b.attemptedCount - a.attemptedCount || b.total - a.total)
        .slice(0, 12)
        .map((sw) => ({
          key: sw.key,
          name: sw.name,
          total: sw.total,
          attemptedCount: sw.attemptedCount,
          respondedCount: sw.respondedCount,
          noResponseCount: sw.noResponseCount,
          responseRate:
            sw.attemptedCount > 0
              ? Math.round((sw.respondedCount / sw.attemptedCount) * 1000) / 10
              : 0,
          positiveCount: sw.positiveCount,
          issueCount: sw.issueCount,
        }));

      return {
        ...row,
        sharePercent,
        responseRate,
        positiveRate,
        neutralRate,
        issueRate,
        contactedRate,
        topModels,
        topModelsText,
        cargoTags,
        hotlineSummaryText,
        periodBreakdown,
        topWards,
      };
    })
    .sort((a, b) => {
      if (a.isUnknownLocation !== b.isUnknownLocation) {
        return a.isUnknownLocation ? 1 : -1;
      }
      if (b.attemptedCount !== a.attemptedCount) {
        return b.attemptedCount - a.attemptedCount;
      }
      return b.total - a.total;
    });

  const knownRows = rows.filter((r) => !r.isUnknownLocation);
  const overallTopModels = Array.from(overallModels.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([model, count]) => ({ model, count }));

  const responseRate =
    summaryAttempted > 0
      ? Math.round((summaryResponded / summaryAttempted) * 1000) / 10
      : 0;
  const positiveRate =
    summaryResponded > 0
      ? Math.round((summaryPositive / summaryResponded) * 1000) / 10
      : 0;
  const neutralRate =
    summaryResponded > 0
      ? Math.round((summaryNeutral / summaryResponded) * 1000) / 10
      : 0;
  const issueRate =
    summaryResponded > 0
      ? Math.round((summaryIssue / summaryResponded) * 1000) / 10
      : 0;
  const contactedRate =
    summaryAllVehicles > 0
      ? Math.round((summaryAttempted / summaryAllVehicles) * 1000) / 10
      : 0;

  return {
    effectiveProvinceKey: effectiveProvinceFilter,
    columns,
    columnTotals,
    provinceOptions,
    summary: {
      totalLocations: knownRows.length,
      totalVehicles: summaryAllVehicles,
      attemptedCount: summaryAttempted,
      respondedCount: summaryResponded,
      noResponseCount: summaryNoResponse,
      notContactedCount: summaryNotContacted,
      responseRate,
      positiveCount: summaryPositive,
      neutralCount: summaryNeutral,
      issueCount: summaryIssue,
      positiveRate,
      neutralRate,
      issueRate,
      contactedCount: summaryAttempted,
      uncontactedCount: summaryNotContacted,
      contactedRate,
      dealerServiceCount: summaryDealerService,
      outsideServiceCount: summaryOutsideService,
      topLocationName: knownRows[0]?.name || "—",
      topLocationCount: knownRows[0]?.total || 0,
      overallTopModels,
    },
    rows,
  };
}

export function recordMatchesCellSelection(
  rec: LocationRecordInput,
  params: MatrixQueryParams,
  selection: {
    locationKey?: string;
    wardKey?: string;
    periodKey?: string;
    contactFilter?: string;
    qualityCategory?: string;
  }
): boolean {
  if (params.provinceFilter && params.provinceFilter !== "ALL") {
    const prov = canonicalizeProvince(rec.province);
    if (prov.key !== params.provinceFilter) return false;
  }
  if (params.selectedMonth !== null) {
    if (extractRecordMonth(rec) !== params.selectedMonth) return false;
  }

  if (selection.wardKey) {
    const wLoc = getLocationIdentity(rec, "ward");
    if (wLoc.key !== selection.wardKey) return false;
  } else if (selection.locationKey) {
    const targetLevel: GeoLevel = selection.locationKey.includes("__WARD__")
      ? "ward"
      : params.geoLevel;
    const loc = getLocationIdentity(rec, targetLevel);
    if (loc.key !== selection.locationKey) return false;
  }

  if (selection.periodKey) {
    const colKey =
      params.timeMode === "year"
        ? getYearColumnKey(rec.year)
        : (() => {
            const mo = extractRecordMonth(rec);
            return mo !== null ? String(mo) : null;
          })();
    if (colKey !== selection.periodKey) return false;
  }

  const fb = classifyHotlineRecord(rec);

  if (selection.qualityCategory && selection.qualityCategory !== "ALL") {
    if (selection.qualityCategory === "ALL_ATTEMPTED") {
      if (!fb.isAttempted) return false;
    } else if (selection.qualityCategory === "ALL_RESPONDED") {
      if (!fb.isResponded) return false;
    } else if (fb.category !== selection.qualityCategory) {
      return false;
    }
  }

  const cf = selection.contactFilter || "all";
  if (cf === "uncontacted" && fb.isAttempted) return false;
  if (cf === "contacted" && !fb.isAttempted) return false;

  return true;
}
