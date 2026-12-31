export type CareStatusCode =
  | "DANG_CHAM"
  | "KHONG_LAM_PHIEN"
  | "DA_BAN_XE"
  | "SAI_SO_THUE_BAO"
  | "CHUA_DU_DIEU_KIEN";

export const CARE_STATUS_LABELS: Record<CareStatusCode, string> = {
  DANG_CHAM: "Đang chăm sóc",
  KHONG_LAM_PHIEN: "Chỉ nhắn tin / Không gọi",
  DA_BAN_XE: "Khách đã bán xe",
  SAI_SO_THUE_BAO: "Sai số / Thuê bao",
  CHUA_DU_DIEU_KIEN: "Chưa hoàn thành / Đại lý",
};

export const TICKET_STATUS_LABELS: Record<string, string> = {
  MOI_GHI_NHAN: "Mới ghi nhận",
  DANG_XU_LY: "Đang xử lý",
  CHO_KIEM_TRA_LAI: "Chờ kiểm tra lại",
  DA_GIAI_QUYET: "Đã giải quyết",
};

export const SEVERITY_LABELS: Record<string, string> = {
  CAO: "Cao",
  TRUNG_BINH: "Trung bình",
  THAP: "Thấp",
};

export function removeVietnameseTones(str: string | null | undefined): string {
  if (!str) return "";
  return str
    .replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a")
    .replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e")
    .replace(/ì|í|ị|ỉ|ĩ/g, "i")
    .replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o")
    .replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u")
    .replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y")
    .replace(/đ/g, "d")
    .replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A")
    .replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E")
    .replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I")
    .replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O")
    .replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U")
    .replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function cleanHiddenUnicode(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  const str = String(raw);
  return str
    .replace(/[\u202A-\u202E\u200B-\u200F\uFEFF]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line, idx, arr) => !(line === "" && (idx === 0 || idx === arr.length - 1)))
    .join("\n")
    .trim();
}

export function normalizeBrand(raw: unknown): {
  value: string | null;
  wasFixed: boolean;
} {
  const cleaned = cleanHiddenUnicode(raw);
  if (!cleaned) return { value: null, wasFixed: false };
  const key = removeVietnameseTones(cleaned).replace(/[^a-z0-9]/g, "");

  if (key === "dothanh" || key.includes("dothanh")) {
    return { value: "Dothanh", wasFixed: cleaned !== "Dothanh" };
  }
  if (key === "hyundai" || key === "huyndai" || key.includes("hyundai")) {
    return { value: "Hyundai", wasFixed: cleaned !== "Hyundai" };
  }
  if (key === "daewoo" || key.includes("daewoo")) {
    return { value: "Daewoo", wasFixed: cleaned !== "Daewoo" };
  }
  if (key === "srm") {
    return { value: "SRM", wasFixed: cleaned !== "SRM" };
  }
  if (key === "kimlong" || key.includes("kimlong")) {
    return { value: "Kimlong", wasFixed: cleaned !== "Kimlong" };
  }
  return { value: cleaned, wasFixed: false };
}

export function normalizeOrderStatus(raw: unknown): {
  value: string | null;
  wasFixed: boolean;
} {
  const cleaned = cleanHiddenUnicode(raw);
  if (!cleaned) return { value: null, wasFixed: false };
  const key = removeVietnameseTones(cleaned);

  if (key.includes("chua")) {
    return {
      value: "Chưa hoàn thành",
      wasFixed: cleaned !== "Chưa hoàn thành",
    };
  }
  if (
    key.includes("hoan thanh") ||
    key.includes("hoa thanh") ||
    key.includes("hooan thanh") ||
    key === "ht"
  ) {
    return { value: "Hoàn thành", wasFixed: cleaned !== "Hoàn thành" };
  }
  return { value: cleaned, wasFixed: false };
}

export function normalizeSingleDigitsToPhone(digitsInput: string): {
  phone: string | null;
  restoredZero: boolean;
} {
  let d = digitsInput.replace(/\D/g, "");
  if (!d) return { phone: null, restoredZero: false };

  let restoredZero = false;
  if (d.startsWith("84") && (d.length === 11 || d.length === 12)) {
    d = "0" + d.slice(2);
    restoredZero = true;
  } else if (d.length === 9 && /^[35789]/.test(d)) {
    d = "0" + d;
    restoredZero = true;
  } else if (d.length === 10 && /^2/.test(d)) {
    d = "0" + d;
    restoredZero = true;
  } else if (d.length === 10 && /^1[2689]/.test(d)) {
    d = "0" + d;
    restoredZero = true;
  }

  if (/^0\d{9,10}$/.test(d) || /^1[89]00\d{4,6}$/.test(d)) {
    return { phone: d, restoredZero };
  }
  return { phone: null, restoredZero: false };
}

export function extractPhonesFromText(rawText: string): {
  phones: string[];
  preferredPhone: string | null;
  restoredZeroCount: number;
} {
  const cleaned = cleanHiddenUnicode(rawText);
  if (!cleaned) {
    return { phones: [], preferredPhone: null, restoredZeroCount: 0 };
  }

  const lines = cleaned.split(/[\n;/,]+/).map((s) => s.trim()).filter(Boolean);
  const phones: string[] = [];
  let preferredPhone: string | null = null;
  let restoredZeroCount = 0;

  for (const seg of lines) {
    const segNorm = removeVietnameseTones(seg);
    const isPreferredLine =
      segNorm.includes("goi so nay") || segNorm.includes("so chinh");
    // Match sequences of digits possibly separated by dots or spaces (e.g. 0367 068 462 or 098.123.4567 or 913049158)
    const matches = seg.match(/(?:\+?84|0)?\d(?:[\d.\s-]{7,13}\d)/g) || [];
    for (const m of matches) {
      const digitsOnly = m.replace(/\D/g, "");
      const { phone, restoredZero } = normalizeSingleDigitsToPhone(digitsOnly);
      if (phone) {
        if (restoredZero) restoredZeroCount++;
        if (!phones.includes(phone)) {
          phones.push(phone);
        }
        if (isPreferredLine && !preferredPhone) {
          preferredPhone = phone;
        }
      }
    }
  }

  return { phones, preferredPhone, restoredZeroCount };
}

export function normalizePhones(
  phonesRawInput: unknown,
  primaryInput: unknown
): {
  phones_raw: string | null;
  primary_phone: string | null;
  all_phones: string[];
  restoredZeroCount: number;
} {
  let rawClean = cleanHiddenUnicode(phonesRawInput);
  const priClean = cleanHiddenUnicode(primaryInput);

  // If rawClean is purely a 9-digit number without leading 0, restore it cleanly
  if (/^[35789]\d{8}$/.test(rawClean)) {
    rawClean = "0" + rawClean;
  } else if (/^2\d{9}$/.test(rawClean)) {
    rawClean = "0" + rawClean;
  }

  const fromPrimary = extractPhonesFromText(priClean);
  const fromRaw = extractPhonesFromText(rawClean);

  const allPhones: string[] = [];
  for (const p of [...fromPrimary.phones, ...fromRaw.phones]) {
    if (!allPhones.includes(p)) allPhones.push(p);
  }

  const primaryPhone =
    fromPrimary.preferredPhone ||
    fromRaw.preferredPhone ||
    fromPrimary.phones[0] ||
    fromRaw.phones[0] ||
    null;

  // Format phones_raw: if empty but primary has text, use primaryPhone or priClean
  let finalPhonesRaw: string | null = rawClean || null;
  if (!finalPhonesRaw && primaryPhone) {
    finalPhonesRaw = primaryPhone;
  } else if (finalPhonesRaw && fromRaw.phones.length > 0) {
    // Replace standalone 9-digit numbers missing leading 0 inside phones_raw lines
    finalPhonesRaw = finalPhonesRaw
      .split("\n")
      .map((line) => {
        const trimmed = line.trim();
        if (/^[35789]\d{8}$/.test(trimmed)) return "0" + trimmed;
        return trimmed;
      })
      .join("\n");
  }

  return {
    phones_raw: finalPhonesRaw,
    primary_phone: primaryPhone,
    all_phones: allPhones,
    restoredZeroCount: fromPrimary.restoredZeroCount + fromRaw.restoredZeroCount,
  };
}

export function normalizeDriverPhone(driverInput: unknown): {
  driver_phone: string | null;
  extracted_note: string | null;
} {
  const cleaned = cleanHiddenUnicode(driverInput);
  if (!cleaned) return { driver_phone: null, extracted_note: null };

  const extracted = extractPhonesFromText(cleaned);
  if (extracted.phones.length === 0) {
    // Non-phone note placed in driver_phone column (e.g. "KH ĐÃ BÁN XE")
    return { driver_phone: null, extracted_note: cleaned };
  }

  if (/^[35789]\d{8}$/.test(cleaned)) {
    return { driver_phone: "0" + cleaned, extracted_note: null };
  }

  return {
    driver_phone: cleaned,
    extracted_note: null,
  };
}

export function parseExcelDateFlexible(
  raw: unknown,
  fallbackYear?: number | null
): {
  display: string | null;
  isoDate: Date | null;
} {
  if (raw === null || raw === undefined || raw === "") {
    return { display: null, isoDate: null };
  }

  if (typeof raw === "number") {
    // Serial 0 -> 1899-12-30 (invalid placeholder in Excel)
    if (raw <= 10000 || raw > 70000) {
      return { display: null, isoDate: null };
    }
    const utcMs = Math.round((raw - 25569) * 86400 * 1000);
    const d = new Date(utcMs);
    if (isNaN(d.getTime()) || d.getUTCFullYear() <= 1905) {
      return { display: null, isoDate: null };
    }
    const dd = String(d.getUTCDate()).padStart(2, "0");
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const yyyy = d.getUTCFullYear();
    return {
      display: `${dd}/${mm}/${yyyy}`,
      isoDate: new Date(Date.UTC(yyyy, d.getUTCMonth(), d.getUTCDate())),
    };
  }

  if (raw instanceof Date) {
    if (isNaN(raw.getTime()) || raw.getFullYear() <= 1905) {
      return { display: null, isoDate: null };
    }
    const dd = String(raw.getDate()).padStart(2, "0");
    const mm = String(raw.getMonth() + 1).padStart(2, "0");
    const yyyy = raw.getFullYear();
    return {
      display: `${dd}/${mm}/${yyyy}`,
      isoDate: raw,
    };
  }

  const cleaned = cleanHiddenUnicode(raw);
  if (!cleaned) return { display: null, isoDate: null };

  // Filter out 12/30/1899 or 30/12/1899 or 00/01/1900
  if (cleaned.includes("1899") || cleaned === "0" || cleaned === "00/01/1900") {
    return { display: null, isoDate: null };
  }

  // Check if numeric serial string like "43027"
  if (/^\d{5}$/.test(cleaned)) {
    return parseExcelDateFlexible(Number(cleaned), fallbackYear);
  }

  // Try matching DD/MM/YYYY or D/M/YY or DD-MM-YYYY
  const fullMatch = cleaned.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,6})/);
  if (fullMatch) {
    let p1 = parseInt(fullMatch[1], 10);
    let p2 = parseInt(fullMatch[2], 10);
    let yrStr = fullMatch[3];
    let yr = parseInt(yrStr, 10);

    if (yrStr === "018") yr = 2018;
    else if (yrStr.length === 2) yr = yr >= 70 ? 1900 + yr : 2000 + yr;
    else if (yrStr.length > 4 && yrStr.startsWith("20")) {
      yr = parseInt(yrStr.slice(0, 4), 10);
    }

    if (yr <= 1905 || yr > 2100) {
      return { display: cleaned, isoDate: null };
    }

    // Handle US M/D/YYYY if p2 > 12 and p1 <= 12
    let day = p1;
    let month = p2;
    if (p2 > 12 && p1 <= 12) {
      month = p1;
      day = p2;
    }

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const iso = new Date(Date.UTC(yr, month - 1, day));
      const formattedSingle = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${yr}`;
      // Keep multi-line or annotated string if it contains extra text, else clean DD/MM/YYYY
      const isSimpleDate = /^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,6}$/.test(cleaned);
      return {
        display: isSimpleDate ? formattedSingle : cleaned,
        isoDate: iso,
      };
    }
  }

  // Try short DD/MM (often used in care_logs "13/11", "T11", "11/2026")
  const shortDm = cleaned.match(/^(\d{1,2})[\/.-](\d{1,2})$/);
  if (shortDm) {
    const d = parseInt(shortDm[1], 10);
    const m = parseInt(shortDm[2], 10);
    const yr = fallbackYear && fallbackYear >= 2017 && fallbackYear <= 2030 ? fallbackYear : 2026;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return {
        display: cleaned,
        isoDate: new Date(Date.UTC(yr, m - 1, d)),
      };
    }
    // Or month/year like 11/26
    if (d >= 1 && d <= 12 && m >= 17 && m <= 35) {
      return {
        display: cleaned,
        isoDate: new Date(Date.UTC(2000 + m, d - 1, 15)),
      };
    }
  }

  const monthOnly = cleaned.match(/^[tT]?(\d{1,2})(?:[\/.-](\d{2,4}))?$/);
  if (monthOnly) {
    const m = parseInt(monthOnly[1], 10);
    let yr = monthOnly[2] ? parseInt(monthOnly[2], 10) : 2026;
    if (yr < 100) yr += 2000;
    if (m >= 1 && m <= 12) {
      return {
        display: cleaned,
        isoDate: new Date(Date.UTC(yr, m - 1, 15)),
      };
    }
  }

  return { display: cleaned, isoDate: null };
}

export function parseLatestKm(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") {
    if (isNaN(raw) || raw <= 0 || raw > 3000000) return null;
    return Math.round(raw);
  }

  const cleaned = cleanHiddenUnicode(raw);
  if (!cleaned) return null;

  const candidates: number[] = [];
  const lines = cleaned.split(/[\n;,\/]+/);
  for (const line of lines) {
    let s = removeVietnameseTones(line);
    // Support Vietnamese shorthand "4v5" or "4,5 van" -> 45000
    const vanMatch = s.match(/(\d+)(?:[.,v](\d))?\s*(?:van|v\b)/);
    if (vanMatch) {
      const major = parseInt(vanMatch[1], 10);
      const minor = vanMatch[2] ? parseInt(vanMatch[2], 10) : 0;
      const val = major * 10000 + minor * 1000;
      if (val > 0 && val <= 3000000) candidates.push(val);
      continue;
    }

    // Match numbers with dot/comma thousand separators e.g. 15.000 or 125,000 or 45000
    const numMatches = s.match(/\d{1,3}(?:[.,]\d{3})+|\d{3,7}/g) || [];
    for (const nm of numMatches) {
      const parsed = parseInt(nm.replace(/[.,]/g, ""), 10);
      // Avoid picking years like 2025/2026 unless it's clearly the only round number like 1000/2000/3000/5000
      if (parsed >= 2017 && parsed <= 2027 && nm.length === 4 && lines.length > 1) {
        continue;
      }
      if (parsed > 0 && parsed <= 3000000) {
        candidates.push(parsed);
      }
    }
  }

  if (candidates.length === 0) return null;
  return Math.max(...candidates);
}

export function extractFollowupDateFromContent(
  content: string,
  referenceDate: Date | null
): Date | null {
  const norm = removeVietnameseTones(content);
  if (!norm) return null;

  // Match patterns like "25/12 goi lai", "hen 15/11 gl", "goi lai 20/12/2026"
  const m1 = norm.match(
    /(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\s*(?:goi lai|gl\b|hen goi|lien he lai)/
  );
  const m2 = norm.match(
    /(?:goi lai|hen|hen ngay)\s*(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/
  );
  const m = m1 || m2;
  if (!m) return null;

  const day = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const baseYear = referenceDate ? referenceDate.getUTCFullYear() : 2026;
  let year = m[3] ? parseInt(m[3], 10) : baseYear;
  if (year < 100) year += 2000;

  if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (referenceDate && !m[3] && dt.getTime() < referenceDate.getTime() - 86400000 * 30) {
      dt.setUTCFullYear(year + 1);
    }
    return dt;
  }
  return null;
}

export function classifyCareStatus(params: {
  generalNotes?: string | null;
  operationNotes?: string | null;
  driverRaw?: string | null;
  careContents?: string[];
  orderStatus?: string | null;
  hasPhone?: boolean;
  customerName?: string | null;
  isInActiveSheet?: boolean;
}): CareStatusCode {
  const combined = removeVietnameseTones(
    [
      params.generalNotes || "",
      params.operationNotes || "",
      params.driverRaw || "",
      ...(params.careContents || []),
    ].join(" | ")
  );

  const hasDoNotDisturb =
    /\b(k can goi|kg can goi|ko can goi|khong can goi|khong muon goi|k muon goi|chi nhan tin|nhan tin giup|dung goi)\b/.test(
      combined
    );

  const hasSoldKeyword =
    /\b(ban xe|da ban|kh ban|ban het|ban roi|ban lau|thanh ly het)\b/.test(
      combined
    );

  const hasNewOwnerPhone =
    /\b(chu moi|sdt chu moi|so chu moi)\b/.test(combined) &&
    /\d{9,11}/.test(combined);

  const hasWrongOrUnreachable =
    /\b(sai so|nham may|nham so|thue bao|so khong dung|khong phai so|chan so|khong lien lac duoc|ko lien lac duoc|k ll dc|ko ll dc)\b/.test(
      combined
    );

  // When reconciling against the authoritative "DS KH ĐANG CHĂM" sheet:
  if (params.isInActiveSheet === true) {
    if (hasDoNotDisturb) return "KHONG_LAM_PHIEN";
    return "DANG_CHAM";
  }

  if (params.isInActiveSheet === false) {
    if (hasSoldKeyword && !hasNewOwnerPhone) return "DA_BAN_XE";
    if (hasWrongOrUnreachable) return "SAI_SO_THUE_BAO";
    if (hasDoNotDisturb) return "KHONG_LAM_PHIEN";
    return "CHUA_DU_DIEU_KIEN";
  }

  // Standalone classification (manual form or single-sheet Excel upload)
  if (hasSoldKeyword && !hasNewOwnerPhone) return "DA_BAN_XE";
  if (hasWrongOrUnreachable) return "SAI_SO_THUE_BAO";
  if (hasDoNotDisturb) return "KHONG_LAM_PHIEN";
  if (
    !params.customerName ||
    params.customerName === "Chưa rõ tên KH" ||
    params.orderStatus === "Chưa hoàn thành" ||
    params.hasPhone === false
  ) {
    return "CHUA_DU_DIEU_KIEN";
  }
  return "DANG_CHAM";
}

export function detectPostServiceIssue(careContent: string): {
  hasIssue: boolean;
  severity: "CAO" | "TRUNG_BINH" | "THAP";
  workshopHint: string | null;
} {
  const norm = removeVietnameseTones(careContent);
  if (!norm || norm.length < 12) {
    return { hasIssue: false, severity: "TRUNG_BINH", workshopHint: null };
  }

  // Strong indicators of post-service / technical complaints after workshop visit
  const highPatterns = [
    /loi abs/,
    /bao loi.*phanh/,
    /sua chua het loi/,
    /khong het loi/,
    /bao loi.*taplo/,
    /phan anh.*tay nghe/,
    /tho.*non tre/,
    /buc xuc/,
    /khieu nai/,
    /hong.*dieu hoa/,
    /dieu hoa khong mat/,
  ];

  const mediumPatterns = [
    /sua ve.*keu/,
    /tieng keu.*ket/,
    /xuong khong lam duoc/,
    /khong khac phuc duoc/,
    /thay.*ve.*bao loi/,
    /di bao duong ve.*loi/,
    /vao xuong.*nhung.*chua/,
    /phan nan.*dich vu/,
  ];

  let severity: "CAO" | "TRUNG_BINH" | "THAP" | null = null;
  if (highPatterns.some((re) => re.test(norm))) {
    severity = "CAO";
  } else if (mediumPatterns.some((re) => re.test(norm))) {
    severity = "TRUNG_BINH";
  }

  if (!severity) {
    return { hasIssue: false, severity: "TRUNG_BINH", workshopHint: null };
  }

  let workshopHint: string | null = null;
  if (norm.includes("ngoc hoi") || norm.includes("thuong tin")) {
    workshopHint = "Xưởng Ngọc Hồi";
  } else if (norm.includes("chuong my") || norm.includes("ha dong")) {
    workshopHint = "Xưởng Chương Mỹ";
  } else if (norm.includes("me linh") || norm.includes("dong anh")) {
    workshopHint = "Xưởng Mê Linh";
  }

  return { hasIssue: true, severity, workshopHint };
}

export function buildSearchIndex(record: {
  customer_name?: string | null;
  contract_no?: string | null;
  invoice_no?: string | null;
  address?: string | null;
  district?: string | null;
  province?: string | null;
  phones_raw?: string | null;
  primary_phone?: string | null;
  driver_phone?: string | null;
  zalo_name?: string | null;
  license_plate?: string | null;
  vin_chassis?: string | null;
  vehicle_model?: string | null;
  brand?: string | null;
  sales_staff?: string | null;
  route_code?: string | null;
}): string {
  const textParts = [
    record.customer_name,
    record.contract_no,
    record.invoice_no,
    record.address,
    record.district,
    record.province,
    record.zalo_name,
    record.license_plate,
    record.vin_chassis,
    record.vehicle_model,
    record.brand,
    record.sales_staff,
    record.route_code,
    record.phones_raw,
    record.primary_phone,
    record.driver_phone,
  ]
    .filter(Boolean)
    .join(" ");

  const lowerWithTones = textParts.toLowerCase();
  const asciiNoTones = removeVietnameseTones(textParts);

  // Compact plate & VIN without dashes/dots/spaces (e.g. 29H-100.71 -> 29h10071)
  const compactPlate = record.license_plate
    ? removeVietnameseTones(record.license_plate).replace(/[^a-z0-9]/g, "")
    : "";
  const compactVin = record.vin_chassis
    ? record.vin_chassis.toLowerCase().replace(/[^a-z0-9]/g, "")
    : "";

  // Extract all phone variations (both with 0 and without leading 0)
  const phoneExtraction = extractPhonesFromText(
    [record.phones_raw, record.primary_phone, record.driver_phone]
      .filter(Boolean)
      .join("\n")
  );
  const phoneTokens: string[] = [];
  for (const p of phoneExtraction.phones) {
    phoneTokens.push(p);
    if (p.startsWith("0")) {
      phoneTokens.push(p.slice(1));
    }
  }

  return [
    lowerWithTones,
    asciiNoTones,
    compactPlate,
    compactVin,
    phoneTokens.join(" "),
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
