import * as XLSX from "xlsx";
import ExcelJS from "exceljs";
import { PrismaClient } from "@prisma/client";
import {
  buildSearchIndex,
  CARE_STATUS_LABELS,
  CareStatusCode,
  classifyCareStatus,
  cleanHiddenUnicode,
  detectPostServiceIssue,
  extractFollowupDateFromContent,
  normalizeBrand,
  normalizeDriverPhone,
  normalizeOrderStatus,
  normalizePhones,
  parseExcelDateFlexible,
  parseLatestKm,
  removeVietnameseTones,
} from "./normalizers";
import {
  cleanExistingRouteCode,
  DEFAULT_ROUTES_CONFIG,
  inferWorkshopFromRouteOrText,
  RouteRuleLike,
} from "./route-matcher";

export interface ParsedCareLogInput {
  care_round: number;
  care_date: Date;
  care_date_raw: string | null;
  next_followup_date: Date | null;
  maintenance_items: string | null;
  care_content: string;
  staff_name: string;
  has_issue: boolean;
}

export interface ParsedFeedbackInput {
  care_round_ref?: number;
  reported_date: Date;
  workshop_branch: string;
  issue_summary: string;
  severity: "CAO" | "TRUNG_BINH" | "THAP";
  ticket_status: string;
  resolution_note?: string | null;
}

export interface ParsedCustomerInput {
  year: number | null;
  contract_no: string | null;
  contract_date: string | null;
  invoice_no: string | null;
  invoice_date: string | null;
  delivery_date: string | null;
  order_status: string | null;
  sales_staff: string | null;

  customer_name: string;
  address: string | null;
  district: string | null;
  province: string | null;
  phones_raw: string | null;
  primary_phone: string | null;
  zalo_name: string | null;
  driver_phone: string | null;

  brand: string | null;
  vehicle_model: string | null;
  body_type: string | null;
  vin_chassis: string | null;
  quantity: number;
  license_plate: string | null;
  latest_km: number | null;

  route_code: string | null;
  operation_notes: string | null;
  general_notes: string | null;

  care_status: CareStatusCode;
  zalo_status: string | null;
  service_status: string | null;

  last_care_date: Date | null;
  last_care_summary: string | null;
  next_followup_date: Date | null;
  search_index: string;

  care_logs: ParsedCareLogInput[];
  feedbacks: ParsedFeedbackInput[];
}

export interface ExcelImportSummary {
  totalRowsScanned: number;
  skippedEmptyOrYearOnlyRows: number;
  totalCustomersImported: number;
  activeCareCount: number;
  doNotDisturbCount: number;
  soldVehicleCount: number;
  wrongNumberCount: number;
  ineligibleOrDealerCount: number;
  appendedFromActiveSheetOnly: number;
  careLogsCreated: number;
  feedbacksCreated: number;
  brandTyposFixed: number;
  orderStatusTyposFixed: number;
  phonesRestoredLeadingZero: number;
  routesAutoSuggested: number;
}

function isHeaderRow(row: unknown[], rowIdx = 99): boolean {
  const tokens = row
    .map((c) => removeVietnameseTones(cleanHiddenUnicode(c)))
    .filter(Boolean);
  if (tokens.length === 0) return false;

  const headerTokens = new Set([
    "nam",
    "stt",
    "so hd",
    "ngay hd",
    "hop dong",
    "so hdon",
    "ngay hdon",
    "hoa don",
    "ten khach hang",
    "dia chi",
    "lien lac",
    "lien he chinh",
    "ten zalo",
    "loai xe",
    "loai thung",
    "phan loai",
    "so khung",
    "bien kiem soat",
    "thoi gian",
    "hang muc bao duong",
    "ndcs",
  ]);

  let hits = 0;
  for (const s of tokens) {
    if (headerTokens.has(s) || s.startsWith("nvcs lan")) hits++;
  }
  if (hits >= 2) return true;
  if (rowIdx < 4 && hits >= 1) return true;
  return false;
}

function isEmptyOrYearOnlyRow(
  row: unknown[],
  offset: number
): boolean {
  // Check all columns except STT (if offset=1) and Year (offset)
  for (let i = offset + 1; i < row.length; i++) {
    const val = cleanHiddenUnicode(row[i]);
    if (val !== "") {
      return false;
    }
  }
  return true;
}

function parseYearValue(
  rawYear: unknown,
  fallbacks: (string | null | undefined)[]
): number | null {
  const cleaned = cleanHiddenUnicode(rawYear);
  if (/^\d{4}$/.test(cleaned)) {
    const y = parseInt(cleaned, 10);
    if (y >= 2010 && y <= 2035) return y;
  }
  for (const fb of fallbacks) {
    if (!fb) continue;
    const m = fb.match(/\b(201\d|202\d|203\d)\b/);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

function makeMatchKeys(rec: {
  year: number | null;
  contract_no: string | null;
  invoice_no: string | null;
  customer_name: string | null;
  vin_chassis: string | null;
  license_plate: string | null;
}) {
  const y = rec.year ? String(rec.year) : "";
  const c = removeVietnameseTones(rec.contract_no || "");
  const inv = removeVietnameseTones(rec.invoice_no || "");
  const name = removeVietnameseTones(rec.customer_name || "");
  const vin = (rec.vin_chassis || "").trim().toUpperCase();
  const plate = removeVietnameseTones(rec.license_plate || "").replace(
    /[^a-z0-9]/g,
    ""
  );

  return {
    sigFull: `${y}|${c}|${inv}|${name}|${vin}`,
    sigVin: vin.length >= 6 ? vin : "",
    sigPlate: plate.length >= 6 ? plate : "",
    sigContractName: c || name ? `${y}|${c}|${name}` : "",
  };
}

interface RawExtractedRow {
  year: number | null;
  contract_no: string | null;
  contract_date: string | null;
  invoice_no: string | null;
  invoice_date: string | null;
  customer_name: string;
  hasRealName: boolean;
  address: string | null;
  phones_raw: string | null;
  primary_phone: string | null;
  zalo_name: string | null;
  district: string | null;
  province: string | null;
  vehicle_model: string | null;
  body_type: string | null;
  brand: string | null;
  vin_chassis: string | null;
  quantity: number;
  delivery_date: string | null;
  order_status: string | null;
  sales_staff: string | null;
  license_plate: string | null;
  driver_phone: string | null;
  driver_raw_text: string | null;
  route_code: string | null;
  general_notes: string | null;
  operation_notes: string | null;
  zalo_status: string | null;
  service_status: string | null;
  latest_km: number | null;
  care_logs: ParsedCareLogInput[];
  brandFixed: boolean;
  statusFixed: boolean;
  phonesZeroFixed: number;
  routeAutoSuggested: boolean;
}

function extractRowWithOffset(
  row: unknown[],
  offset: number,
  routeRules: RouteRuleLike[]
): RawExtractedRow {
  const contractDateParsed = parseExcelDateFlexible(row[offset + 2]);
  const invoiceDateParsed = parseExcelDateFlexible(row[offset + 4]);
  const deliveryDateParsed = parseExcelDateFlexible(row[offset + 17]);

  const contractNo = cleanHiddenUnicode(row[offset + 1]) || null;
  const invoiceNo = cleanHiddenUnicode(row[offset + 3]) || null;

  const year = parseYearValue(row[offset + 0], [
    contractDateParsed.display,
    invoiceDateParsed.display,
    deliveryDateParsed.display,
    contractNo,
  ]);

  const rawName = cleanHiddenUnicode(row[offset + 5]);
  const hasRealName = Boolean(rawName);
  const customerName =
    rawName ||
    (contractNo
      ? `[Chưa cập nhật tên KH - HĐ ${contractNo}]`
      : "[Chưa cập nhật tên KH]");

  const address = cleanHiddenUnicode(row[offset + 6]) || null;
  const phoneResult = normalizePhones(row[offset + 7], row[offset + 8]);

  let zaloName = cleanHiddenUnicode(row[offset + 9]) || null;
  if (zaloName && zaloName.startsWith("=")) {
    zaloName = hasRealName ? customerName : null;
  }

  const district = cleanHiddenUnicode(row[offset + 10]) || null;
  const province = cleanHiddenUnicode(row[offset + 11]) || null;
  const vehicleModel = cleanHiddenUnicode(row[offset + 12]) || null;
  const bodyType = cleanHiddenUnicode(row[offset + 13]) || null;

  const brandNorm = normalizeBrand(row[offset + 14]);
  const vinChassis = cleanHiddenUnicode(row[offset + 15]) || null;

  const qtyRaw = cleanHiddenUnicode(row[offset + 16]);
  const qtyParsed = parseInt(qtyRaw, 10);
  const quantity = !isNaN(qtyParsed) && qtyParsed > 0 ? qtyParsed : 1;

  const orderStatusNorm = normalizeOrderStatus(row[offset + 18]);
  const salesStaff = cleanHiddenUnicode(row[offset + 19]) || null;
  const licensePlate = cleanHiddenUnicode(row[offset + 20]) || null;

  const driverRawText = cleanHiddenUnicode(row[offset + 21]) || null;
  const driverNorm = normalizeDriverPhone(row[offset + 21]);

  let generalNotes = cleanHiddenUnicode(row[offset + 23]) || null;
  if (driverNorm.extracted_note) {
    generalNotes = generalNotes
      ? `${generalNotes} | ${driverNorm.extracted_note}`
      : driverNorm.extracted_note;
  }

  const operationNotes = cleanHiddenUnicode(row[offset + 24]) || null;
  const zaloStatus = cleanHiddenUnicode(row[offset + 25]) || null;
  const serviceStatus = cleanHiddenUnicode(row[offset + 26]) || null;
  const latestKm = parseLatestKm(row[offset + 27]);

  const rawRouteCell = cleanHiddenUnicode(row[offset + 22]);
  const routeCode = cleanExistingRouteCode(
    rawRouteCell,
    {
      province,
      district,
      address,
      licensePlate,
    },
    routeRules
  );
  const routeAutoSuggested = (!rawRouteCell || /^\d+$/.test(rawRouteCell)) && Boolean(routeCode);

  // Extract NVCS LẦN 1, 2, 3, 4 (primarily present when offset === 0 in TỔNG DS)
  const careLogs: ParsedCareLogInput[] = [];
  if (offset === 0) {
    const rounds: Array<{
      round: number;
      timeVal: unknown;
      itemsVal: unknown;
      contentVal: unknown;
    }> = [
      {
        round: 1,
        timeVal: row[28],
        itemsVal: row[29],
        contentVal: row[30],
      },
      {
        round: 2,
        timeVal: row[31],
        itemsVal: row[32],
        contentVal: row[33],
      },
      {
        round: 3,
        timeVal: row[34],
        itemsVal: row[35],
        contentVal: row[36],
      },
      {
        round: 4,
        timeVal: cleanHiddenUnicode(row[37]) || cleanHiddenUnicode(row[38]),
        itemsVal: cleanHiddenUnicode(row[39]) || cleanHiddenUnicode(row[40]),
        contentVal: row[41],
      },
    ];

    for (const r of rounds) {
      const tClean = cleanHiddenUnicode(r.timeVal);
      const iClean = cleanHiddenUnicode(r.itemsVal);
      const cClean = cleanHiddenUnicode(r.contentVal);
      // Ignore stray single-letter header artifact "c" if everything else in round 4 is blank
      if (r.round === 4 && cClean === "c" && !tClean && !iClean) continue;
      if (!tClean && !iClean && !cClean) continue;

      const parsedDate = parseExcelDateFlexible(r.timeVal, 2026);
      const careDate =
        parsedDate.isoDate ||
        new Date(Date.UTC(2026, 10, Math.min(28, 10 + r.round * 3)));
      const contentFinal =
        cClean ||
        (iClean
          ? `Bảo dưỡng / kiểm tra: ${iClean}`
          : `Liên hệ CSKH lần ${r.round}`);

      const followup = extractFollowupDateFromContent(contentFinal, careDate);
      const issueInfo = detectPostServiceIssue(contentFinal);

      careLogs.push({
        care_round: r.round,
        care_date: careDate,
        care_date_raw: parsedDate.display || tClean || null,
        next_followup_date: followup,
        maintenance_items: iClean || null,
        care_content: contentFinal,
        staff_name: "CSKH Hương",
        has_issue: issueInfo.hasIssue,
      });
    }
  }

  return {
    year,
    contract_no: contractNo,
    contract_date: contractDateParsed.display,
    invoice_no: invoiceNo,
    invoice_date: invoiceDateParsed.display,
    customer_name: customerName,
    hasRealName,
    address,
    phones_raw: phoneResult.phones_raw,
    primary_phone: phoneResult.primary_phone,
    zalo_name: zaloName,
    district,
    province,
    vehicle_model: vehicleModel,
    body_type: bodyType,
    brand: brandNorm.value,
    vin_chassis: vinChassis,
    quantity,
    delivery_date: deliveryDateParsed.display,
    order_status: orderStatusNorm.value,
    sales_staff: salesStaff,
    license_plate: licensePlate,
    driver_phone: driverNorm.driver_phone,
    driver_raw_text: driverRawText,
    route_code: routeCode,
    general_notes: generalNotes,
    operation_notes: operationNotes,
    zalo_status: zaloStatus,
    service_status: serviceStatus,
    latest_km: latestKm,
    care_logs: careLogs,
    brandFixed: brandNorm.wasFixed,
    statusFixed: orderStatusNorm.wasFixed,
    phonesZeroFixed: phoneResult.restoredZeroCount,
    routeAutoSuggested,
  };
}

export function parseAutoDongNamWorkbook(
  buffer: Buffer,
  existingRouteRules?: RouteRuleLike[]
): {
  customers: ParsedCustomerInput[];
  summary: ExcelImportSummary;
} {
  const wb = XLSX.read(buffer, { type: "buffer", cellDates: false });
  const routeRules: RouteRuleLike[] =
    existingRouteRules && existingRouteRules.length > 0
      ? existingRouteRules
      : DEFAULT_ROUTES_CONFIG.map((r) => ({
          ...r,
          districts_json: JSON.stringify(r.districts),
        }));

  const tongDsName =
    wb.SheetNames.find((n) => removeVietnameseTones(n).includes("tong ds")) ||
    wb.SheetNames[0];
  const activeSheetName = wb.SheetNames.find((n) =>
    removeVietnameseTones(n).includes("dang cham")
  );
  const feedbackSheetName = wb.SheetNames.find((n) =>
    removeVietnameseTones(n).includes("phan hoi")
  );

  // 1. Parse DS KH ĐANG CHĂM if present
  interface ActivePoolEntry {
    extracted: RawExtractedRow;
    keys: ReturnType<typeof makeMatchKeys>;
    matched: boolean;
  }
  const activePool: ActivePoolEntry[] = [];
  const byFull = new Map<string, ActivePoolEntry[]>();
  const byVin = new Map<string, ActivePoolEntry[]>();
  const byContractName = new Map<string, ActivePoolEntry[]>();

  const pushMap = <K>(map: Map<K, ActivePoolEntry[]>, key: K, item: ActivePoolEntry) => {
    const arr = map.get(key);
    if (arr) arr.push(item);
    else map.set(key, [item]);
  };

  if (activeSheetName) {
    const activeSheet = wb.Sheets[activeSheetName];
    const activeRows = XLSX.utils.sheet_to_json<unknown[]>(activeSheet, {
      header: 1,
      raw: true,
      defval: "",
    });

    // Detect whether col 0 is STT (offset = 1) or Year (offset = 0)
    let activeOffset = 1;
    for (let r = 0; r < Math.min(5, activeRows.length); r++) {
      const c0 = removeVietnameseTones(cleanHiddenUnicode(activeRows[r]?.[0]));
      const c1 = removeVietnameseTones(cleanHiddenUnicode(activeRows[r]?.[1]));
      if (c0 === "stt" || c1 === "nam") {
        activeOffset = 1;
        break;
      }
      if (c0 === "nam") {
        activeOffset = 0;
        break;
      }
    }

    for (let rIdx = 0; rIdx < activeRows.length; rIdx++) {
      const row = activeRows[rIdx];
      if (!row || row.length === 0) continue;
      if (isHeaderRow(row, rIdx)) continue;
      if (isEmptyOrYearOnlyRow(row, activeOffset)) continue;

      const extracted = extractRowWithOffset(row, activeOffset, routeRules);
      const keys = makeMatchKeys(extracted);
      const entry: ActivePoolEntry = { extracted, keys, matched: false };
      activePool.push(entry);
      pushMap(byFull, keys.sigFull, entry);
      if (keys.sigVin) pushMap(byVin, keys.sigVin, entry);
      if (keys.sigContractName) pushMap(byContractName, keys.sigContractName, entry);
    }
  }

  const hasActiveSheet = activePool.length > 0;

  // 2. Parse TỔNG DS
  const mainSheet = wb.Sheets[tongDsName];
  const mainRows = XLSX.utils.sheet_to_json<unknown[]>(mainSheet, {
    header: 1,
    raw: true,
    defval: "",
  });

  let mainOffset = 0;
  for (let r = 0; r < Math.min(5, mainRows.length); r++) {
    const c0 = removeVietnameseTones(cleanHiddenUnicode(mainRows[r]?.[0]));
    if (c0 === "stt") {
      mainOffset = 1;
      break;
    }
  }

  const summary: ExcelImportSummary = {
    totalRowsScanned: 0,
    skippedEmptyOrYearOnlyRows: 0,
    totalCustomersImported: 0,
    activeCareCount: 0,
    doNotDisturbCount: 0,
    soldVehicleCount: 0,
    wrongNumberCount: 0,
    ineligibleOrDealerCount: 0,
    appendedFromActiveSheetOnly: 0,
    careLogsCreated: 0,
    feedbacksCreated: 0,
    brandTyposFixed: 0,
    orderStatusTyposFixed: 0,
    phonesRestoredLeadingZero: 0,
    routesAutoSuggested: 0,
  };

  const parsedCustomers: ParsedCustomerInput[] = [];

  const buildFinalCustomer = (
    ext: RawExtractedRow,
    isInActive: boolean | undefined
  ): ParsedCustomerInput => {
    if (ext.brandFixed) summary.brandTyposFixed++;
    if (ext.statusFixed) summary.orderStatusTyposFixed++;
    summary.phonesRestoredLeadingZero += ext.phonesZeroFixed;
    if (ext.routeAutoSuggested) summary.routesAutoSuggested++;

    const careStatus = classifyCareStatus({
      generalNotes: ext.general_notes,
      operationNotes: ext.operation_notes,
      driverRaw: ext.driver_raw_text,
      careContents: ext.care_logs.map((l) => l.care_content),
      orderStatus: ext.order_status,
      hasPhone: Boolean(ext.primary_phone || ext.phones_raw),
      customerName: ext.hasRealName ? ext.customer_name : null,
      isInActiveSheet: isInActive,
    });

    if (careStatus === "DANG_CHAM") summary.activeCareCount++;
    else if (careStatus === "KHONG_LAM_PHIEN") summary.doNotDisturbCount++;
    else if (careStatus === "DA_BAN_XE") summary.soldVehicleCount++;
    else if (careStatus === "SAI_SO_THUE_BAO") summary.wrongNumberCount++;
    else summary.ineligibleOrDealerCount++;

    // Sort care_logs ascending by round to determine latest care summary & next followup
    const sortedLogs = [...ext.care_logs].sort((a, b) => a.care_round - b.care_round);
    const latestLog = sortedLogs.length > 0 ? sortedLogs[sortedLogs.length - 1] : null;
    const latestFollowup =
      [...sortedLogs]
        .reverse()
        .find((l) => l.next_followup_date !== null)?.next_followup_date || null;

    // Auto-extract post-service feedbacks from care_logs flagged with has_issue
    const feedbacks: ParsedFeedbackInput[] = [];
    for (const log of sortedLogs) {
      if (log.has_issue) {
        const issueCheck = detectPostServiceIssue(log.care_content);
        feedbacks.push({
          care_round_ref: log.care_round,
          reported_date: log.care_date,
          workshop_branch: inferWorkshopFromRouteOrText(
            ext.route_code,
            issueCheck.workshopHint || log.care_content
          ),
          issue_summary: log.care_content,
          severity: issueCheck.severity,
          ticket_status: "MOI_GHI_NHAN",
        });
      }
    }

    const searchIndex = buildSearchIndex({
      customer_name: ext.customer_name,
      contract_no: ext.contract_no,
      invoice_no: ext.invoice_no,
      address: ext.address,
      district: ext.district,
      province: ext.province,
      phones_raw: ext.phones_raw,
      primary_phone: ext.primary_phone,
      driver_phone: ext.driver_phone,
      zalo_name: ext.zalo_name,
      license_plate: ext.license_plate,
      vin_chassis: ext.vin_chassis,
      vehicle_model: ext.vehicle_model,
      brand: ext.brand,
      sales_staff: ext.sales_staff,
      route_code: ext.route_code,
    });

    summary.careLogsCreated += sortedLogs.length;

    return {
      year: ext.year,
      contract_no: ext.contract_no,
      contract_date: ext.contract_date,
      invoice_no: ext.invoice_no,
      invoice_date: ext.invoice_date,
      delivery_date: ext.delivery_date,
      order_status: ext.order_status,
      sales_staff: ext.sales_staff,
      customer_name: ext.customer_name,
      address: ext.address,
      district: ext.district,
      province: ext.province,
      phones_raw: ext.phones_raw,
      primary_phone: ext.primary_phone,
      zalo_name: ext.zalo_name,
      driver_phone: ext.driver_phone,
      brand: ext.brand,
      vehicle_model: ext.vehicle_model,
      body_type: ext.body_type,
      vin_chassis: ext.vin_chassis,
      quantity: ext.quantity,
      license_plate: ext.license_plate,
      latest_km: ext.latest_km,
      route_code: ext.route_code,
      operation_notes: ext.operation_notes,
      general_notes: ext.general_notes,
      care_status: careStatus,
      zalo_status: ext.zalo_status,
      service_status: ext.service_status,
      last_care_date: latestLog ? latestLog.care_date : null,
      last_care_summary: latestLog ? latestLog.care_content : null,
      next_followup_date: latestFollowup,
      search_index: searchIndex,
      care_logs: sortedLogs,
      feedbacks,
    };
  };

  let lastSeenYear: number | null = null;
  for (let rIdx = 0; rIdx < mainRows.length; rIdx++) {
    const row = mainRows[rIdx];
    if (!row || row.length === 0) continue;
    if (isHeaderRow(row, rIdx)) continue;

    summary.totalRowsScanned++;
    if (isEmptyOrYearOnlyRow(row, mainOffset)) {
      summary.skippedEmptyOrYearOnlyRows++;
      continue;
    }

    const ext = extractRowWithOffset(row, mainOffset, routeRules);
    if (ext.year) {
      lastSeenYear = ext.year;
    } else if (lastSeenYear) {
      ext.year = lastSeenYear;
    }
    let matchedActive: ActivePoolEntry | undefined;

    if (hasActiveSheet) {
      const keys = makeMatchKeys(ext);
      matchedActive =
        byFull.get(keys.sigFull)?.find((e) => !e.matched) ||
        (keys.sigVin
          ? byVin.get(keys.sigVin)?.find((e) => !e.matched)
          : undefined) ||
        (keys.sigContractName
          ? byContractName.get(keys.sigContractName)?.find((e) => !e.matched)
          : undefined);

      if (matchedActive) {
        matchedActive.matched = true;
        // Fill any missing fields from active sheet
        const act = matchedActive.extracted;
        if (!ext.primary_phone && act.primary_phone) ext.primary_phone = act.primary_phone;
        if (!ext.phones_raw && act.phones_raw) ext.phones_raw = act.phones_raw;
        if (!ext.route_code && act.route_code) ext.route_code = act.route_code;
        if (!ext.zalo_status && act.zalo_status) ext.zalo_status = act.zalo_status;
        if (!ext.service_status && act.service_status) ext.service_status = act.service_status;
        if (!ext.latest_km && act.latest_km) ext.latest_km = act.latest_km;
        if (!ext.license_plate && act.license_plate) ext.license_plate = act.license_plate;
      }
    }

    const isInActive = hasActiveSheet ? Boolean(matchedActive) : undefined;
    parsedCustomers.push(buildFinalCustomer(ext, isInActive));
  }

  // Append any records present ONLY in DS KH ĐANG CHĂM (e.g. Lò Văn Hiền 439/HĐKT/2026)
  if (hasActiveSheet) {
    for (const poolEntry of activePool) {
      if (!poolEntry.matched) {
        summary.appendedFromActiveSheetOnly++;
        parsedCustomers.push(buildFinalCustomer(poolEntry.extracted, true));
      }
    }
  }

  // 3. Parse Sheet 2: "khách phản hồi sau bd" (supports headerless or headered format!)
  if (feedbackSheetName) {
    const fbSheet = wb.Sheets[feedbackSheetName];
    const fbRows = XLSX.utils.sheet_to_json<unknown[]>(fbSheet, {
      header: 1,
      raw: true,
      defval: "",
    });

    for (let rIdx = 0; rIdx < fbRows.length; rIdx++) {
      const row = fbRows[rIdx];
      if (!row || row.length === 0) continue;
      if (isHeaderRow(row, rIdx)) continue;
      if (isEmptyOrYearOnlyRow(row, 0)) continue;

      const fbExt = extractRowWithOffset(row, 0, routeRules);
      const fbKeys = makeMatchKeys(fbExt);

      // Match against parsedCustomers
      let targetCustomer = parsedCustomers.find((c) => {
        const ck = makeMatchKeys(c);
        if (fbKeys.sigPlate && ck.sigPlate === fbKeys.sigPlate) return true;
        if (fbKeys.sigVin && ck.sigVin === fbKeys.sigVin) return true;
        if (fbKeys.sigContractName && ck.sigContractName === fbKeys.sigContractName) {
          return true;
        }
        return false;
      });

      if (!targetCustomer) {
        targetCustomer = buildFinalCustomer(fbExt, true);
        parsedCustomers.push(targetCustomer);
      }

      // Replace auto-detected feedbacks on this customer with authoritative Sheet 2 tickets
      targetCustomer.feedbacks = [];
      if (fbExt.care_logs.length > 0) {
        for (const log of fbExt.care_logs) {
          log.has_issue = true;
          // Ensure care_log round also has has_issue=true on targetCustomer
          const existingLog = targetCustomer.care_logs.find(
            (l) => l.care_round === log.care_round
          );
          if (existingLog) {
            existingLog.has_issue = true;
          } else {
            targetCustomer.care_logs.push(log);
            summary.careLogsCreated++;
          }

          targetCustomer.feedbacks.push({
            care_round_ref: log.care_round,
            reported_date: log.care_date,
            workshop_branch: inferWorkshopFromRouteOrText(
              targetCustomer.route_code,
              log.care_content
            ),
            issue_summary: log.care_content,
            severity: "CAO",
            ticket_status: log.care_round === 1 ? "DANG_XU_LY" : "MOI_GHI_NHAN",
          });
        }
      } else if (fbExt.general_notes) {
        targetCustomer.feedbacks.push({
          reported_date: new Date(Date.UTC(2026, 10, 15)),
          workshop_branch: inferWorkshopFromRouteOrText(
            targetCustomer.route_code,
            fbExt.general_notes
          ),
          issue_summary: fbExt.general_notes,
          severity: "CAO",
          ticket_status: "MOI_GHI_NHAN",
        });
      }
    }
  }

  summary.totalCustomersImported = parsedCustomers.length;
  summary.feedbacksCreated = parsedCustomers.reduce(
    (acc, c) => acc + c.feedbacks.length,
    0
  );

  return { customers: parsedCustomers, summary };
}

export async function seedRoutesConfigIfEmpty(prisma: PrismaClient) {
  const existingCount = await prisma.routeConfig.count();
  if (existingCount > 0) {
    return prisma.routeConfig.findMany({ orderBy: [{ route_group: "asc" }, { id: "asc" }] });
  }

  for (const r of DEFAULT_ROUTES_CONFIG) {
    await prisma.routeConfig.upsert({
      where: { route_code: r.route_code },
      update: {
        route_group: r.route_group,
        province_name: r.province_name,
        plate_prefix: r.plate_prefix,
        workshop_point: r.workshop_point,
        districts_json: JSON.stringify(r.districts),
        notes: r.notes,
      },
      create: {
        route_group: r.route_group,
        route_code: r.route_code,
        province_name: r.province_name,
        plate_prefix: r.plate_prefix,
        workshop_point: r.workshop_point,
        districts_json: JSON.stringify(r.districts),
        notes: r.notes,
      },
    });
  }

  return prisma.routeConfig.findMany({ orderBy: [{ route_group: "asc" }, { id: "asc" }] });
}

export async function saveParsedWorkbookToDatabase(
  prisma: PrismaClient,
  buffer: Buffer,
  mode: "replace" | "merge" = "replace"
): Promise<ExcelImportSummary> {
  const routeRules = await seedRoutesConfigIfEmpty(prisma);
  const { customers, summary } = parseAutoDongNamWorkbook(buffer, routeRules);

  if (mode === "replace") {
    await prisma.$transaction([
      prisma.postServiceFeedback.deleteMany({}),
      prisma.careLog.deleteMany({}),
      prisma.vehicleCustomer.deleteMany({}),
    ]);
  }

  // Partition into fast bulk-insert records vs relational records (with care_logs / feedbacks)
  const simpleCustomers: ParsedCustomerInput[] = [];
  const relationalCustomers: ParsedCustomerInput[] = [];

  if (mode === "merge") {
    // In merge mode, check existing VINs / (year + contract_no + customer_name) to avoid duplicates
    const existing = await prisma.vehicleCustomer.findMany({
      select: {
        id: true,
        year: true,
        contract_no: true,
        invoice_no: true,
        customer_name: true,
        vin_chassis: true,
        license_plate: true,
      },
    });
    const existingFullSet = new Set<string>();
    const existingVinSet = new Set<string>();
    for (const e of existing) {
      const k = makeMatchKeys(e);
      existingFullSet.add(k.sigFull);
      if (k.sigVin) existingVinSet.add(k.sigVin);
    }

    let skippedExisting = 0;
    for (const c of customers) {
      const k = makeMatchKeys(c);
      if (
        existingFullSet.has(k.sigFull) ||
        (k.sigVin && existingVinSet.has(k.sigVin))
      ) {
        skippedExisting++;
        continue;
      }
      if (c.care_logs.length === 0 && c.feedbacks.length === 0) {
        simpleCustomers.push(c);
      } else {
        relationalCustomers.push(c);
      }
    }
    summary.totalCustomersImported =
      simpleCustomers.length + relationalCustomers.length;
    if (skippedExisting > 0) {
      summary.skippedEmptyOrYearOnlyRows += skippedExisting;
    }
  } else {
    for (const c of customers) {
      if (c.care_logs.length === 0 && c.feedbacks.length === 0) {
        simpleCustomers.push(c);
      } else {
        relationalCustomers.push(c);
      }
    }
  }

  // Bulk insert simple customers in chunks of 500
  const CHUNK_SIZE = 500;
  for (let i = 0; i < simpleCustomers.length; i += CHUNK_SIZE) {
    const chunk = simpleCustomers.slice(i, i + CHUNK_SIZE);
    await prisma.vehicleCustomer.createMany({
      data: chunk.map(({ care_logs: _cl, feedbacks: _fb, ...rest }) => rest),
    });
  }

  // Insert relational customers with care_logs & feedbacks in transactional batches of 100
  const REL_BATCH = 100;
  for (let i = 0; i < relationalCustomers.length; i += REL_BATCH) {
    const batch = relationalCustomers.slice(i, i + REL_BATCH);
    await prisma.$transaction(async (tx) => {
      for (const item of batch) {
        const { care_logs, feedbacks, ...customerData } = item;
        const createdCustomer = await tx.vehicleCustomer.create({
          data: customerData,
        });

        const roundToLogId = new Map<number, number>();
        for (const log of care_logs) {
          const createdLog = await tx.careLog.create({
            data: {
              vehicle_customer_id: createdCustomer.id,
              care_round: log.care_round,
              care_date: log.care_date,
              care_date_raw: log.care_date_raw,
              next_followup_date: log.next_followup_date,
              maintenance_items: log.maintenance_items,
              care_content: log.care_content,
              staff_name: log.staff_name,
              has_issue: log.has_issue,
            },
          });
          roundToLogId.set(log.care_round, createdLog.id);
        }

        for (const fb of feedbacks) {
          await tx.postServiceFeedback.create({
            data: {
              vehicle_customer_id: createdCustomer.id,
              care_log_id: fb.care_round_ref
                ? roundToLogId.get(fb.care_round_ref) ?? null
                : null,
              reported_date: fb.reported_date,
              workshop_branch: fb.workshop_branch,
              issue_summary: fb.issue_summary,
              severity: fb.severity,
              ticket_status: fb.ticket_status,
              resolution_note: fb.resolution_note ?? null,
            },
          });
        }
      }
    });
  }

  return summary;
}

export async function generateCustomersExcelBuffer(
  records: Array<{
    year: number | null;
    contract_no: string | null;
    contract_date: string | null;
    invoice_no: string | null;
    invoice_date: string | null;
    customer_name: string;
    address: string | null;
    district: string | null;
    province: string | null;
    phones_raw: string | null;
    primary_phone: string | null;
    zalo_name: string | null;
    driver_phone: string | null;
    brand: string | null;
    vehicle_model: string | null;
    body_type: string | null;
    vin_chassis: string | null;
    quantity: number;
    delivery_date: string | null;
    order_status: string | null;
    sales_staff: string | null;
    license_plate: string | null;
    route_code: string | null;
    general_notes: string | null;
    operation_notes: string | null;
    care_status: string;
    zalo_status: string | null;
    service_status: string | null;
    latest_km: number | null;
    last_care_date: Date | null;
    last_care_summary: string | null;
    next_followup_date: Date | null;
  }>,
  sheetTitle = "Danh sách Khách hàng CRM"
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CRM Hotline";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("DS Khách Hàng", {
    views: [{ state: "frozen", ySplit: 2, xSplit: 2 }],
  });

  const columns = [
    { header: "STT", key: "stt", width: 7 },
    { header: "Năm", key: "year", width: 7 },
    { header: "Số HĐ", key: "contract_no", width: 16 },
    { header: "Ngày HĐ", key: "contract_date", width: 13 },
    { header: "Số Hóa đơn", key: "invoice_no", width: 13 },
    { header: "Ngày Hóa đơn", key: "invoice_date", width: 13 },
    { header: "Tên Khách hàng", key: "customer_name", width: 30 },
    { header: "Địa chỉ", key: "address", width: 32 },
    { header: "Xã / Phường", key: "district", width: 18 },
    { header: "Tỉnh / Thành phố", key: "province", width: 16 },
    { header: "Liên hệ chính", key: "primary_phone", width: 15 },
    { header: "Liên lạc (Đầy đủ)", key: "phones_raw", width: 22 },
    { header: "Tên Zalo", key: "zalo_name", width: 18 },
    { header: "SĐT Tài xế", key: "driver_phone", width: 16 },
    { header: "Hãng xe", key: "brand", width: 12 },
    { header: "Loại xe", key: "vehicle_model", width: 15 },
    { header: "Loại thùng", key: "body_type", width: 12 },
    { header: "Số khung", key: "vin_chassis", width: 22 },
    { header: "SL", key: "quantity", width: 6 },
    { header: "Biển kiểm soát", key: "license_plate", width: 15 },
    { header: "Số KM mới nhất", key: "latest_km", width: 15 },
    { header: "Ngày giao xe", key: "delivery_date", width: 13 },
    { header: "TT Thực hiện", key: "order_status", width: 16 },
    { header: "NV Bán", key: "sales_staff", width: 14 },
    { header: "Tuyến đường", key: "route_code", width: 12 },
    { header: "Trạng thái CSKH", key: "care_status_label", width: 20 },
    { header: "Zalo", key: "zalo_status", width: 9 },
    { header: "Dịch vụ", key: "service_status", width: 9 },
    { header: "Tuyến chạy & Đại lý BD", key: "operation_notes", width: 30 },
    { header: "Ghi chú chung", key: "general_notes", width: 26 },
    { header: "Ngày CSKH gần nhất", key: "last_care_date", width: 16 },
    { header: "Nội dung CSKH gần nhất", key: "last_care_summary", width: 38 },
    { header: "Ngày hẹn gọi lại", key: "next_followup_date", width: 15 },
  ];

  // Row 1: Report Title Banner
  sheet.mergeCells(1, 1, 1, columns.length);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = `${sheetTitle.toUpperCase()} — XUẤT NGÀY ${new Date().toLocaleDateString("vi-VN")} (${records.length} XE)`;
  titleCell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E3A8A" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "left" };
  sheet.getRow(1).height = 28;

  // Row 2: Column Headers
  const headerRow = sheet.getRow(2);
  columns.forEach((col, idx) => {
    sheet.getColumn(idx + 1).width = col.width;
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { bold: true, size: 10, color: { argb: "FF0F172A" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFDBEAFE" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FF94A3B8" } },
      bottom: { style: "medium", color: { argb: "FF3B82F6" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });
  headerRow.height = 24;

  const fmtDate = (d: Date | null) => {
    if (!d) return "";
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return "";
    return `${String(dt.getUTCDate()).padStart(2, "0")}/${String(
      dt.getUTCMonth() + 1
    ).padStart(2, "0")}/${dt.getUTCFullYear()}`;
  };

  records.forEach((rec, i) => {
    const r = sheet.addRow([
      i + 1,
      rec.year ?? "",
      rec.contract_no ?? "",
      rec.contract_date ?? "",
      rec.invoice_no ?? "",
      rec.invoice_date ?? "",
      rec.customer_name,
      rec.address ?? "",
      rec.district ?? "",
      rec.province ?? "",
      rec.primary_phone ?? "",
      rec.phones_raw ?? "",
      rec.zalo_name ?? "",
      rec.driver_phone ?? "",
      rec.brand ?? "",
      rec.vehicle_model ?? "",
      rec.body_type ?? "",
      rec.vin_chassis ?? "",
      rec.quantity,
      rec.license_plate ?? "",
      rec.latest_km ?? "",
      rec.delivery_date ?? "",
      rec.order_status ?? "",
      rec.sales_staff ?? "",
      rec.route_code ?? "",
      CARE_STATUS_LABELS[rec.care_status as CareStatusCode] || rec.care_status,
      rec.zalo_status ?? "",
      rec.service_status ?? "",
      rec.operation_notes ?? "",
      rec.general_notes ?? "",
      fmtDate(rec.last_care_date),
      rec.last_care_summary ?? "",
      fmtDate(rec.next_followup_date),
    ]);

    r.font = { size: 10 };
    r.alignment = { vertical: "top", wrapText: false };
  });

  const arrayBuf = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuf);
}
