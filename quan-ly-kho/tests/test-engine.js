import { Format } from '../src/core/format.js';
import { Ledger } from '../src/core/ledger.js';
import { Store } from '../src/core/store.js';
import { CatalogPage } from '../src/features/catalog/CatalogPage.js';
import { OverviewPage } from '../src/features/overview/OverviewPage.js';
import { ReportsPage } from '../src/features/reports/ReportsPage.js';
import { openSettingsModal } from '../src/features/settings/SettingsModal.js';
import { VouchersPage } from '../src/features/vouchers/VouchersPage.js';
import { Excel } from '../src/services/excel.js';
import { PrintService } from '../src/services/print.js';
import { Icons } from '../src/ui/icons.js';

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function assertEq(actual, expected, msg) {
  if (Math.abs((Number(actual) || 0) - (Number(expected) || 0)) > 1e-4 && actual !== expected) {
    throw new Error(`ASSERTION FAILED [${msg}]: expected=${expected}, actual=${actual}`);
  }
}

function createFixtureState() {
  const today = Format.todayISO();
  const todayDate = new Date(`${today}T00:00:00`);
  const curYear = todayDate.getFullYear();
  const curMonth = todayDate.getMonth();
  const fmtYMD = (y, m0, d) => {
    const dt = new Date(y, m0, d);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  };

  const prevDate1 = fmtYMD(curYear, curMonth - 1, 22);
  const prevDate2 = fmtYMD(curYear, curMonth - 1, 26);
  const todayDay = todayDate.getDate();
  const curDate1 = fmtYMD(curYear, curMonth, Math.min(todayDay, 2));
  const curDate2 = fmtYMD(curYear, curMonth, Math.min(todayDay, 4));
  const curDate3 = fmtYMD(curYear, curMonth, Math.min(todayDay, 5));
  const curDate4 = today;

  return Store.normalizeState({
    warehouses: [
      { id: 'wh_tong', code: 'KHO-TONG', name: 'Kho Hàng Tổng', address: 'Khu A', manager: 'Nguyễn Văn An', note: '', active: true },
      { id: 'wh_dau', code: 'KHO-DAU', name: 'Kho Dầu Nhớt', address: 'Khu B', manager: 'Trần Minh Hải', note: '', active: true },
      { id: 'wh_vattu', code: 'KHO-VT', name: 'Kho Vật Tư', address: 'Khu C', manager: 'Lê Thị Thu Hà', note: '', active: true },
    ],
    partners: [
      { id: 'pt_ncc1', code: 'NCC-01', name: 'Công ty CP Phụ Tùng Cơ Khí Việt', type: 'SUPPLIER', phone: '028 3811 2233', departmentOrAddress: 'TP. HCM', contactPerson: 'Anh Tuấn', note: '' },
      { id: 'pt_ncc2', code: 'NCC-02', name: 'Nhà phân phối Dầu Nhờn Miền Nam', type: 'SUPPLIER', phone: '028 3944 5566', departmentOrAddress: 'TP. HCM', contactPerson: 'Chị Hương', note: '' },
      { id: 'pt_rec1', code: 'BP-BT', name: 'Phân xưởng Bảo trì Cơ điện', type: 'RECEIVER', phone: '102', departmentOrAddress: 'Xưởng Cơ điện', contactPerson: 'Hoàng Nam', note: '' },
      { id: 'pt_rec2', code: 'BP-VH', name: 'Đội Vận hành Xe nâng', type: 'RECEIVER', phone: '205', departmentOrAddress: 'Bãi xe nâng', contactPerson: 'Quốc Bảo', note: '' },
      { id: 'pt_rec3', code: 'KH-LE', name: 'Khách hàng bán lẻ', type: 'RECEIVER', phone: '0918 222 333', departmentOrAddress: 'Tại kho', contactPerson: 'Văn Khoa', note: '' },
    ],
    products: [
      { id: 'pr_loc01', sku: 'VT-LOC-01', name: 'Lọc dầu động cơ Diesel LF9009', altName: 'Lọc nhớt máy', unit: 'Cái', minStock: 3, warningStock: 2, criticalStock: 1, defaultWarehouseId: 'wh_tong', locationShelf: 'Kệ A1', locationBox: 'Hộp B2', locationNote: '', refImportPrice: 280000, note: '' },
      { id: 'pr_dau02', sku: 'VT-DAU-02', name: 'Dầu thủy lực AWS 68', altName: 'Nhớt thủy lực 68', unit: 'Lít', minStock: 3, warningStock: 2, criticalStock: 1, defaultWarehouseId: 'wh_dau', locationShelf: 'Kệ D1', locationBox: 'Thùng 01', locationNote: '', refImportPrice: 95000, note: '' },
      { id: 'pr_bugi03', sku: 'VT-BUGI-03', name: 'Bugi đánh lửa Iridium IX', altName: '', unit: 'Cái', minStock: 3, warningStock: 2, criticalStock: 1, defaultWarehouseId: 'wh_vattu', locationShelf: 'Kệ B2', locationBox: 'Ngăn 05', locationNote: '', refImportPrice: 165000, note: '' },
      { id: 'pr_day04', sku: 'VT-DAY-04', name: 'Dây curoa công nghiệp B-52', altName: 'Dây đai B52', unit: 'Sợi', minStock: 3, warningStock: 2, criticalStock: 1, defaultWarehouseId: 'wh_tong', locationShelf: 'Kệ A3', locationBox: 'Móc 04', locationNote: '', refImportPrice: 120000, note: '' },
      { id: 'pr_mo05', sku: 'VT-MO-05', name: 'Mỡ bò chịu nhiệt LGMT 2/1', altName: '', unit: 'Hộp', minStock: 3, warningStock: 2, criticalStock: 1, defaultWarehouseId: 'wh_dau', locationShelf: 'Kệ D2', locationBox: 'Hộp A1', locationNote: '', refImportPrice: 310000, note: '' },
      { id: 'pr_gang06', sku: 'VT-GANG-06', name: 'Găng tay bảo hộ phủ PU', altName: '', unit: 'Đôi', minStock: 3, warningStock: 2, criticalStock: 1, defaultWarehouseId: 'wh_vattu', locationShelf: 'Kệ C1', locationBox: 'Thùng 03', locationNote: '', refImportPrice: 18000, note: '' },
      { id: 'pr_bi07', sku: 'VT-BI-07', name: 'Vòng bi bạc đạn 6205-2RSH', altName: 'Bạc đạn 6205', unit: 'Vòng', minStock: 3, warningStock: 2, criticalStock: 1, defaultWarehouseId: 'wh_tong', locationShelf: 'Kệ B1', locationBox: 'Hộp C4', locationNote: '', refImportPrice: 145000, note: '' },
      { id: 'pr_nhot08', sku: 'VT-NHOT-08', name: 'Nhớt hộp số S4 ATF (Can 4L)', altName: '', unit: 'Can', minStock: 3, warningStock: 2, criticalStock: 1, defaultWarehouseId: 'wh_dau', locationShelf: 'Kệ D1', locationBox: 'Ngăn 02', locationNote: '', refImportPrice: 460000, note: '' },
    ],
    documents: [
      {
        id: 'doc_pn_prev1',
        type: 'PN',
        docNo: 'PN-PREV-001',
        docDate: prevDate1,
        supplierId: 'pt_ncc1',
        warehouseId: 'wh_tong',
        status: 'APPROVED',
        note: 'Nhập đầu kỳ phụ tùng',
        createdAt: `${prevDate1}T08:15:00.000Z`,
        approvedAt: `${prevDate1}T08:20:00.000Z`,
        lines: [
          { id: 'ln_1', productId: 'pr_loc01', qty: 10, unitPrice: 270000, total: 2700000, warehouseId: 'wh_tong' },
          { id: 'ln_2', productId: 'pr_day04', qty: 4, unitPrice: 120000, total: 480000, warehouseId: 'wh_tong' },
          { id: 'ln_3', productId: 'pr_bi07', qty: 6, unitPrice: 140000, total: 840000, warehouseId: 'wh_tong' },
          { id: 'ln_4', productId: 'pr_bugi03', qty: 5, unitPrice: 160000, total: 800000, warehouseId: 'wh_vattu' },
          { id: 'ln_5', productId: 'pr_gang06', qty: 25, unitPrice: 18000, total: 450000, warehouseId: 'wh_vattu' },
        ],
      },
      {
        id: 'doc_pn_prev2',
        type: 'PN',
        docNo: 'PN-PREV-002',
        docDate: prevDate1,
        supplierId: 'pt_ncc2',
        warehouseId: 'wh_dau',
        status: 'APPROVED',
        createdAt: `${prevDate1}T09:00:00.000Z`,
        approvedAt: `${prevDate1}T09:10:00.000Z`,
        lines: [
          { id: 'ln_6', productId: 'pr_dau02', qty: 20, unitPrice: 90000, total: 1800000, warehouseId: 'wh_dau' },
          { id: 'ln_7', productId: 'pr_mo05', qty: 4, unitPrice: 300000, total: 1200000, warehouseId: 'wh_dau' },
          { id: 'ln_8', productId: 'pr_nhot08', qty: 10, unitPrice: 450000, total: 4500000, warehouseId: 'wh_dau' },
        ],
      },
      {
        id: 'doc_px_prev1',
        type: 'PX',
        docNo: 'PX-PREV-001',
        docDate: prevDate2,
        warehouseId: 'wh_dau',
        receiverId: 'pt_rec2',
        reason: 'Dùng nội bộ',
        status: 'APPROVED',
        createdAt: `${prevDate2}T14:00:00.000Z`,
        approvedAt: `${prevDate2}T14:15:00.000Z`,
        lines: [
          { id: 'ln_9', productId: 'pr_dau02', qty: 12, unitPrice: 90000, costBasisPrice: 90000, manualPrice: false, total: 1080000 },
          { id: 'ln_10', productId: 'pr_nhot08', qty: 3, unitPrice: 450000, costBasisPrice: 450000, manualPrice: false, total: 1350000 },
        ],
      },
      {
        id: 'doc_pn_cur1',
        type: 'PN',
        docNo: 'PN-CUR-001',
        docDate: curDate1,
        supplierId: 'pt_ncc1',
        warehouseId: 'wh_tong',
        status: 'APPROVED',
        createdAt: `${curDate1}T08:30:00.000Z`,
        approvedAt: `${curDate1}T08:40:00.000Z`,
        lines: [
          { id: 'ln_11', productId: 'pr_loc01', qty: 5, unitPrice: 300000, total: 1500000, warehouseId: 'wh_tong' },
          { id: 'ln_12', productId: 'pr_mo05', qty: 4, unitPrice: 320000, total: 1280000, warehouseId: 'wh_dau' },
        ],
      },
      {
        id: 'doc_ck_cur1',
        type: 'CK',
        docNo: 'CK-CUR-001',
        docDate: curDate2,
        fromWarehouseId: 'wh_tong',
        toWarehouseId: 'wh_vattu',
        status: 'APPROVED',
        createdAt: `${curDate2}T10:00:00.000Z`,
        approvedAt: `${curDate2}T10:05:00.000Z`,
        lines: [{ id: 'ln_13', productId: 'pr_bi07', qty: 2, unitPrice: 140000, total: 280000 }],
      },
      {
        id: 'doc_px_cur1',
        type: 'PX',
        docNo: 'PX-CUR-001',
        docDate: curDate3,
        warehouseId: 'wh_tong',
        receiverId: 'pt_rec1',
        reason: 'Dùng nội bộ',
        status: 'APPROVED',
        createdAt: `${curDate3}T13:30:00.000Z`,
        approvedAt: `${curDate3}T13:35:00.000Z`,
        lines: [
          { id: 'ln_14', productId: 'pr_loc01', qty: 3, unitPrice: 280000, costBasisPrice: 280000, manualPrice: false, total: 840000 },
          { id: 'ln_15', productId: 'pr_day04', qty: 4, unitPrice: 120000, costBasisPrice: 120000, manualPrice: false, total: 480000 },
          { id: 'ln_16', productId: 'pr_bi07', qty: 4, unitPrice: 140000, costBasisPrice: 140000, manualPrice: false, total: 560000 },
        ],
      },
      {
        id: 'doc_px_cur2',
        type: 'PX',
        docNo: 'PX-CUR-002',
        docDate: curDate3,
        warehouseId: 'wh_vattu',
        receiverId: 'pt_rec1',
        reason: 'Dùng nội bộ',
        status: 'APPROVED',
        createdAt: `${curDate3}T15:00:00.000Z`,
        approvedAt: `${curDate3}T15:05:00.000Z`,
        lines: [
          { id: 'ln_17', productId: 'pr_bugi03', qty: 4, unitPrice: 160000, costBasisPrice: 160000, manualPrice: false, total: 640000 },
          { id: 'ln_18', productId: 'pr_gang06', qty: 10, unitPrice: 18000, costBasisPrice: 18000, manualPrice: false, total: 180000 },
        ],
      },
      {
        id: 'doc_px_cur3',
        type: 'PX',
        docNo: 'PX-CUR-003',
        docDate: curDate3,
        warehouseId: 'wh_dau',
        receiverId: 'pt_rec2',
        reason: 'Dùng nội bộ',
        status: 'APPROVED',
        createdAt: `${curDate3}T16:10:00.000Z`,
        approvedAt: `${curDate3}T16:15:00.000Z`,
        lines: [
          { id: 'ln_19', productId: 'pr_dau02', qty: 6, unitPrice: 90000, costBasisPrice: 90000, manualPrice: false, total: 540000 },
          { id: 'ln_20', productId: 'pr_mo05', qty: 5, unitPrice: 310000, costBasisPrice: 310000, manualPrice: false, total: 1550000 },
        ],
      },
      {
        id: 'doc_kk_cur1',
        type: 'KK',
        docNo: 'KK-CUR-001',
        adjustmentDocNo: 'DC-CUR-001',
        docDate: curDate4,
        warehouseId: 'wh_dau',
        auditor: 'Trần Minh Hải',
        status: 'APPROVED',
        createdAt: `${curDate4}T08:00:00.000Z`,
        approvedAt: `${curDate4}T08:15:00.000Z`,
        lines: [{ id: 'ln_21', productId: 'pr_nhot08', systemQty: 7, actualQty: 8, diffQty: 1, unitPrice: 450000, diffValue: 450000 }],
      },
    ],
    auditLogs: [],
  });
}

async function runTests() {
  assertEq(Format.formatMoney(1000000), '1.000.000', 'formatMoney 1.000.000');
  assertEq(Format.formatQty(2.5), '2,5', 'formatQty 2,5');
  assertEq(Format.parseNumber('1.250.000'), 1250000, 'parseNumber VN money');
  assertEq(Format.parseNumber('12,5'), 12.5, 'parseNumber VN decimal');
  assert(
    Format.numberToVietnameseWords(1500000).toLowerCase().includes('một triệu năm trăm nghìn đồng'),
    'Vietnamese words'
  );
  assertEq(Format.DEFAULT_UNITS.length, 0, 'No pre-populated units');
  assert(Icons.svg('package', 16).includes('<svg'), 'Icons svg output');

  const sample = createFixtureState();
  const ledger = Ledger.replayLedger(sample);
  assert(ledger.negativeViolation === null, 'Fixture data must have zero negative violations');

  const loc01 = Ledger.getStockInfo(ledger, 'wh_tong', 'pr_loc01');
  assertEq(loc01.qty, 12, 'VT-LOC-01 closing qty');
  assertEq(loc01.avgCost, 280000, 'VT-LOC-01 BQGQ avgCost');
  assertEq(loc01.value, 3360000, 'VT-LOC-01 closing value');

  const mo05 = Ledger.getStockInfo(ledger, 'wh_dau', 'pr_mo05');
  assertEq(mo05.qty, 3, 'VT-MO-05 closing qty at exact minStock=3 boundary');
  assertEq(mo05.avgCost, 310000, 'VT-MO-05 BQGQ avgCost');

  const sampleProdMo = sample.products.find((p) => p.id === 'pr_mo05');
  assertEq(Ledger.evaluateAlertStatus(sampleProdMo, 3).code, 'SAFE', 'qty 3 is SAFE');
  assertEq(Ledger.evaluateAlertStatus(sampleProdMo, 2).code, 'LOW', 'qty 2 is LOW');
  assertEq(Ledger.evaluateAlertStatus(sampleProdMo, 1).code, 'CRITICAL', 'qty 1 is CRITICAL');
  assertEq(Ledger.evaluateAlertStatus(sampleProdMo, 0).code, 'CRITICAL', 'qty 0 is CRITICAL');

  const migrated = Store.normalizeState({
    schemaVersion: 1,
    products: [{ id: 'p1', sku: 'S1', minStock: 5, warningStock: 2, criticalStock: 1 }],
    warehouses: [],
    partners: [],
    documents: [],
  });
  assertEq(migrated.products[0].minStock, 3, 'v1 default minStock=5 migrates to 3');

  const badPX = {
    id: 'doc_bad_px',
    type: 'PX',
    docNo: 'PX-TEST-001',
    docDate: Format.todayISO(),
    warehouseId: 'wh_vattu',
    receiverId: 'pt_rec1',
    reason: 'Test',
    status: 'DRAFT',
    lines: [{ id: 'x1', productId: 'pr_bugi03', qty: 5, unitPrice: 160000 }],
  };
  assert(!Ledger.validateDocumentMutation(sample, badPX, 'APPROVED').ok, 'Must block PX exceeding stock');

  const beforeTotalQty = Object.keys(ledger.byProduct).reduce((s, k) => s + ledger.byProduct[k].qty, 0);
  const beforeTotalVal = Object.keys(ledger.byProduct).reduce((s, k) => s + ledger.byProduct[k].value, 0);

  const ckDoc = {
    id: 'doc_ck_test',
    type: 'CK',
    docNo: 'CK-TEST-001',
    docDate: Format.todayISO(),
    fromWarehouseId: 'wh_tong',
    toWarehouseId: 'wh_dau',
    status: 'DRAFT',
    lines: [{ id: 'ckl1', productId: 'pr_loc01', qty: 4, unitPrice: 0 }],
  };
  assert(Ledger.validateDocumentMutation(sample, ckDoc, 'APPROVED').ok, 'Valid CK must pass validation');
  const ckApproved = Ledger.prepareDocBeforeApprove(sample, ckDoc);
  const afterCKState = { ...sample, documents: sample.documents.concat([ckApproved]) };
  const afterCKLedger = Ledger.replayLedger(afterCKState);
  const afterTotalQty = Object.keys(afterCKLedger.byProduct).reduce((s, k) => s + afterCKLedger.byProduct[k].qty, 0);
  const afterTotalVal = Object.keys(afterCKLedger.byProduct).reduce((s, k) => s + afterCKLedger.byProduct[k].value, 0);
  assertEq(afterTotalQty, beforeTotalQty, 'CK preserves company total qty');
  assertEq(afterTotalVal, beforeTotalVal, 'CK preserves company total value');
  assertEq(Ledger.getStockInfo(afterCKLedger, 'wh_tong', 'pr_loc01').qty, 8, 'CK deducted source warehouse');
  assertEq(Ledger.getStockInfo(afterCKLedger, 'wh_dau', 'pr_loc01').qty, 4, 'CK credited target warehouse');

  const manualPX = {
    id: 'doc_px_manual',
    type: 'PX',
    docNo: 'PX-TEST-MAN',
    docDate: Format.todayISO(),
    warehouseId: 'wh_tong',
    receiverId: 'pt_rec3',
    reason: 'Xuất bán',
    status: 'DRAFT',
    lines: [{ id: 'm1', productId: 'pr_loc01', qty: 2, unitPrice: 350000, manualPrice: true }],
  };
  assert(Ledger.validateDocumentMutation(afterCKState, manualPX, 'APPROVED').ok, 'Manual price PX valid');
  const manualPXApproved = Ledger.prepareDocBeforeApprove(afterCKState, manualPX);
  assertEq(manualPXApproved.lines[0].unitPrice, 350000, 'Manual price preserved on PX approval');
  const afterManualState = { ...afterCKState, documents: afterCKState.documents.concat([manualPXApproved]) };
  const afterManualLedger = Ledger.replayLedger(afterManualState);
  assertEq(Ledger.getStockInfo(afterManualLedger, 'wh_tong', 'pr_loc01').qty, 6, 'Manual PX qty deducted');

  assert(Ledger.validateDocumentMutation(afterManualState, manualPXApproved, 'CANCELLED').ok, 'Can cancel PX');
  const cancelledDocs = afterManualState.documents.map((d) =>
    d.id === manualPXApproved.id ? { ...d, status: 'CANCELLED' } : d
  );
  const afterCancelLedger = Ledger.replayLedger({ ...afterManualState, documents: cancelledDocs });
  assertEq(Ledger.getStockInfo(afterCancelLedger, 'wh_tong', 'pr_loc01').qty, 8, 'Cancelled PX restored stock');

  const kkDoc = {
    id: 'doc_kk_test',
    type: 'KK',
    docNo: 'KK-TEST-001',
    docDate: Format.todayISO(),
    warehouseId: 'wh_vattu',
    status: 'DRAFT',
    lines: [{ id: 'kkl1', productId: 'pr_bugi03', systemQty: 1, actualQty: 3, unitPrice: 160000 }],
  };
  assert(Ledger.validateDocumentMutation(sample, kkDoc, 'APPROVED').ok, 'KK validation ok');
  const kkApproved = Ledger.prepareDocBeforeApprove(sample, kkDoc);
  assertEq(kkApproved.lines[0].diffQty, 2, 'KK diffQty = +2');
  assert(kkApproved.adjustmentDocNo && kkApproved.adjustmentDocNo.startsWith('DC-'), 'KK generates DC number');

  const firstPN = sample.documents.find((d) => d.id === 'doc_pn_prev1');
  assert(
    !Ledger.validateDocumentMutation(sample, firstPN, 'CANCELLED').ok,
    'Must block cancelling PN whose stock was consumed'
  );

  ['PN', 'PX', 'CK', 'KK'].forEach((t) => {
    const doc = sample.documents.find((d) => d.type === t);
    const htmlA4 = PrintService.renderDocumentHTML(doc, sample, 'A4');
    const htmlA5 = PrintService.renderDocumentHTML(doc, sample, 'A5');
    assert(htmlA4.includes(doc.docNo) && htmlA4.includes('print-a4'), `Print A4 works for ${t}`);
    assert(htmlA5.includes(doc.docNo) && htmlA5.includes('print-a5'), `Print A5 works for ${t}`);
  });

  const backupObj = Store.buildBackupPayload(sample);
  assertEq(backupObj.app, 'KHO_ERP_PRO', 'Backup payload app key preserved');
  assertEq(backupObj.schemaVersion, 2, 'Backup payload schemaVersion=2 preserved');
  const { state: restored, exportedAt } = Store.parseBackupPayload(JSON.stringify(backupObj));
  assert(Boolean(exportedAt), 'Backup exportedAt parsed');
  assertEq(restored.products.length, sample.products.length, 'JSON backup restore product count');
  assertEq(restored.documents.length, sample.documents.length, 'JSON backup restore doc count');

  const nxtAll = Ledger.computeNXTReport(sample, {
    fromDate: Format.firstDayOfMonthISO(),
    toDate: Format.todayISO(),
    warehouseId: 'ALL',
    includeTransfers: true,
  });
  assertEq(nxtAll.rows.length, 8, 'NXT All row count');
  nxtAll.rows.forEach((r) => {
    assertEq(r.closeQty, r.openQty + r.inQty - r.outQty, `NXT equation for ${r.product.sku}`);
  });

  const templateBytes = Excel.buildImportTemplateBytes(sample.warehouses);
  const parsedRows = await Excel.parseXlsxBuffer(templateBytes.buffer);
  assertEq(parsedRows.length, 3, 'Parsed template XLSX row count');
  const mapped = Excel.mapProductImportRows(parsedRows, sample.products, sample.warehouses);
  assertEq(mapped.length, 2, 'Mapped import items');

  const emptyState = Store.normalizeState({
    settings: { defaultMinStock: 3 },
    warehouses: [{ id: 'wh_chinh', code: 'KHO-CHINH', name: 'Kho chính' }],
    products: [],
    partners: [],
    documents: [],
  });
  const matRes = VouchersPage.materializePNProducts(
    emptyState,
    [
      { id: 'n1', productId: '', sku: 'NEW-01', name: 'Ốc vít M6', unit: 'Hộp', qty: 5, unitPrice: 45000, locationText: 'Kệ A - Hộp 1' },
      { id: 'n2', productId: '', sku: '', name: 'Keo dán sắt', unit: 'Tuýp', qty: 2, unitPrice: 15000, locationText: '' },
    ],
    'wh_chinh'
  );
  assertEq(emptyState.products.length, 2, 'Auto-created 2 products from PN');
  assertEq(emptyState.products[0].locationShelf, 'Kệ A', 'Split shelf');
  assertEq(emptyState.products[0].locationBox, 'Hộp 1', 'Split box');
  assertEq(emptyState.products[1].sku, 'MH-001', 'Auto-generated SKU when blank');
  assertEq(matRes.lines[0].productId, emptyState.products[0].id, 'Linked productId 1');

  const obState = Store.normalizeState({
    settings: { defaultMinStock: 3, currentOperator: 'Thủ kho' },
    warehouses: [{ id: 'wh_chinh', code: 'KHO-CHINH', name: 'Kho chính' }],
    products: [
      { id: 'p_a', sku: 'A-01', name: 'Hàng A', unit: 'Cái', defaultWarehouseId: 'wh_chinh', refImportPrice: 0 },
      { id: 'p_b', sku: 'B-01', name: 'Hàng B', unit: 'Hộp', defaultWarehouseId: 'wh_chinh', refImportPrice: 50000 },
    ],
    partners: [],
    documents: [],
  });
  const obApply1 = CatalogPage.applyOpeningBalances(obState, 'wh_chinh', '2026-12-01', {
    p_a: { qty: 10, unitPrice: 20000, note: 'Đầu kỳ A' },
    p_b: { qty: 0, unitPrice: 50000, note: '' },
  });
  assert(obApply1.ok, 'Apply opening balances ok');
  assertEq(obApply1.count, 1, 'Only qty > 0 saved into DK lines');
  assertEq(obApply1.totalValue, 200000, 'Opening balance total value');

  obState.documents.push({
    id: 'px_1',
    type: 'PX',
    docNo: 'PX-001',
    docDate: '2026-12-05',
    status: 'APPROVED',
    warehouseId: 'wh_chinh',
    lines: [{ id: 'l1', productId: 'p_a', qty: 4, unitPrice: 20000, total: 80000 }],
  });
  const obFail = CatalogPage.applyOpeningBalances(obState, 'wh_chinh', '2026-12-01', {
    p_a: { qty: 2, unitPrice: 20000, note: '' },
  });
  assert(!obFail.ok, 'Must block lowering opening balance below exported qty');

  const autoWhState = Store.normalizeState({
    settings: { defaultMinStock: 3 },
    warehouses: [{ id: 'wh_chinh', code: 'KHO-CHINH', name: 'Kho chính', active: true }],
    products: [],
    partners: [],
    documents: [],
  });
  const matEnt = VouchersPage.materializePNEntities(
    autoWhState,
    {
      id: 'doc_pn_new',
      type: 'PN',
      docNo: 'PN-20261209-001',
      docDate: '2026-12-09',
      status: 'DRAFT',
      warehouseId: '',
      warehouseName: 'Kho Tầng 2',
      supplierId: '',
      supplierName: 'Công ty Vật tư Miền Bắc',
      lines: [],
    },
    [
      { id: 'ln1', productId: '', sku: 'BU-01', name: 'Bu lông M8', altName: 'Ốc 8 ly', unit: 'Hộp', qty: 5, unitPrice: 30000, warehouseId: '', warehouseName: 'Kho Tầng 2', locationText: 'K1 - H1' },
      { id: 'ln2', productId: '', sku: 'DAU-01', name: 'Dầu máy', unit: 'Can', qty: 4, unitPrice: 150000, warehouseId: '', warehouseName: 'Kho Phụ Lạnh', locationText: '' },
      { id: 'ln3', productId: '', sku: 'VT-01', name: 'Băng keo', unit: 'Cuộn', qty: 6, unitPrice: 10000, warehouseId: '', warehouseName: 'kho chính', locationText: '' },
    ]
  );
  assertEq(autoWhState.warehouses.length, 3, 'Created 2 new warehouses, reused Kho chính');
  assertEq(matEnt.createdSuppliers.length, 1, 'Auto-created 1 new supplier');
  assertEq(autoWhState.products[0].altName, 'Ốc 8 ly', 'Saved altName on PN auto-create');

  const batchOk = CatalogPage.applyOpeningBalancesBatch(autoWhState, {
    wh_chinh: {
      docDate: '2026-12-01',
      lines: { [autoWhState.products[0].id]: { qty: 8, unitPrice: 30000, note: '' } },
    },
    [autoWhState.warehouses[1].id]: {
      docDate: '2026-12-01',
      lines: { [autoWhState.products[1].id]: { qty: 3, unitPrice: 150000, note: '' } },
    },
  });
  assert(batchOk.ok && batchOk.whCount === 2, 'Multi-warehouse 1-click batch save ok');

  const sameDayState = Store.normalizeState({
    settings: { defaultMinStock: 3 },
    warehouses: [{ id: 'wh_chinh', code: 'KHO-CHINH', name: 'Kho chính', active: true }],
    products: [{ id: 'p_sd', sku: 'SD-01', name: 'Hàng cùng ngày', unit: 'Cái', defaultWarehouseId: 'wh_chinh' }],
    partners: [],
    documents: [
      {
        id: 'd_px_early',
        type: 'PX',
        docNo: 'PX-20261209-001',
        docDate: '2026-12-09',
        status: 'APPROVED',
        warehouseId: 'wh_chinh',
        approvedAt: '2026-12-09T08:00:00Z',
        lines: [{ id: 'l1', productId: 'p_sd', qty: 4, unitPrice: 10000, total: 40000 }],
      },
      {
        id: 'd_pn_later',
        type: 'PN',
        docNo: 'PN-20261209-001',
        docDate: '2026-12-09',
        status: 'APPROVED',
        warehouseId: 'wh_chinh',
        approvedAt: '2026-12-09T09:00:00Z',
        lines: [{ id: 'l2', productId: 'p_sd', qty: 10, unitPrice: 10000, total: 100000 }],
      },
    ],
  });
  const sameDayLedger = Ledger.replayLedger(sameDayState);
  assert(!sameDayLedger.negativeViolation, 'Same-day PN sorts before PX');
  assertEq(Ledger.getStockInfo(sameDayLedger, 'wh_chinh', 'p_sd').qty, 6, 'Same-day remaining qty = 6');

  const pxMat = VouchersPage.materializePXEntities(sameDayState, {
    id: 'px_rec_1',
    type: 'PX',
    receiverId: '',
    receiverName: 'Xưởng Cơ Khí',
  });
  assertEq(pxMat.createdReceivers.length, 1, 'Auto-created new receiver on PX');

  // Verify UI page renderers & clean production constraints
  const makeFakeEl = () => {
    const el = {
      innerHTML: '',
      textContent: '',
      value: '',
      style: {},
      className: '',
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      querySelector: () => makeFakeEl(),
      querySelectorAll: () => [],
      addEventListener() {},
      removeEventListener() {},
      appendChild() {},
      removeChild() {},
      setAttribute() {},
      getAttribute: () => '',
      focus() {},
      select() {},
    };
    return el;
  };
  const modalEls = {
    'modal-backdrop': makeFakeEl(),
    'modal-card': makeFakeEl(),
    'modal-title': makeFakeEl(),
    'modal-body': makeFakeEl(),
    'modal-footer': makeFakeEl(),
  };
  globalThis.window = globalThis;
  globalThis.document = {
    getElementById: (id) => modalEls[id] || makeFakeEl(),
    querySelector: () => makeFakeEl(),
    querySelectorAll: () => [],
    createElement: () => makeFakeEl(),
    addEventListener() {},
    removeEventListener() {},
    body: makeFakeEl(),
    head: makeFakeEl(),
  };

  const ctx = {
    state: sample,
    ledger,
    viewState: {},
    rerender() {},
    rerenderKeepFocus() {},
    mutateState() {},
    pushAudit() {},
    navigate() {},
    navigateAndOpenDoc() {},
    openStockCard() {},
    openQuickPNFromProducts() {},
  };

  const ovBox = makeFakeEl();
  OverviewPage.render(ovBox, ctx);
  assert(ovBox.innerHTML.includes('Tồn kho &amp; Cảnh báo'), 'Overview rendered');
  assert(!ovBox.innerHTML.includes('#2563eb'), 'Overview free of legacy royal-blue inline style');

  const catBox = makeFakeEl();
  CatalogPage.render(catBox, ctx, 'products');
  const repBox = makeFakeEl();
  ReportsPage.render(repBox, ctx);
  const voucherBox = makeFakeEl();
  VouchersPage.render(voucherBox, ctx, 'PN');

  openSettingsModal({
    getState: () => sample,
    onSaveSettings() {},
    async onRestoreState() {},
  });
  const settingsHTML = modalEls['modal-body'].innerHTML;
  assert(settingsHTML.includes('mdl-export-json'), 'Settings modal includes JSON backup export');
  assert(settingsHTML.includes('mdl-import-json'), 'Settings modal includes JSON backup restore');
  assert(settingsHTML.includes('cfg-min-stock'), 'Settings modal includes min stock threshold');
  assert(!settingsHTML.includes('Khôi phục dữ liệu mẫu'), 'Demo sample reset button completely removed');
  assert(!settingsHTML.includes('Xóa hết dữ liệu'), 'Demo wipe-all button completely removed');
  assert(!settingsHTML.includes('mdl-reset-sample'), 'No reset-sample ID in DOM');
  assert(!settingsHTML.includes('mdl-wipe-all'), 'No wipe-all ID in DOM');

  process.stdout.write(
    `ALL COMPREHENSIVE TESTS PASSED! (NXT closing value = ${Format.formatMoney(nxtAll.totals.closeValue)} đ)\n`
  );
}

runTests().catch((err) => {
  process.stderr.write(`${err.stack || err.message}\n`);
  process.exit(1);
});
