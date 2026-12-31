import { Format } from './format.js';

const EPS = 1e-6;

function docTypePriority(type) {
  switch (type) {
    case 'DK':
      return 0;
    case 'PN':
      return 1;
    case 'CK':
      return 2;
    case 'PX':
      return 3;
    case 'KK':
      return 4;
    default:
      return 9;
  }
}

export function sortApprovedDocs(documents) {
  return (documents || [])
    .filter((d) => d && d.status === 'APPROVED')
    .slice()
    .sort((a, b) => {
      const da = String(a.docDate || '');
      const db = String(b.docDate || '');
      if (da !== db) return da < db ? -1 : 1;

      const pa = docTypePriority(a.type);
      const pb = docTypePriority(b.type);
      if (pa !== pb) return pa - pb;

      const aa = String(a.approvedAt || a.createdAt || '');
      const ab = String(b.approvedAt || b.createdAt || '');
      if (aa !== ab) return aa < ab ? -1 : 1;

      return String(a.docNo || '').localeCompare(String(b.docNo || ''));
    });
}

function getBucket(map, whId, productId) {
  const key = `${whId}::${productId}`;
  if (!map[key]) {
    map[key] = {
      warehouseId: whId,
      productId,
      qty: 0,
      value: 0,
    };
  }
  return map[key];
}

export function replayLedger(state, options = {}) {
  const maxDate = options.maxDate || null;
  const docs = sortApprovedDocs(state.documents || []);
  const productsById = {};
  (state.products || []).forEach((p) => {
    productsById[p.id] = p;
  });
  const warehousesById = {};
  (state.warehouses || []).forEach((w) => {
    warehousesById[w.id] = w;
  });
  const partnersById = {};
  (state.partners || []).forEach((pt) => {
    partnersById[pt.id] = pt;
  });

  const buckets = {};
  const events = [];
  let negativeViolation = null;

  function recordViolation(whId, productId, balanceQty, doc) {
    if (negativeViolation) return;
    const p = productsById[productId] || {};
    const w = warehousesById[whId] || {};
    negativeViolation = {
      warehouseId: whId,
      warehouseName: w.name || whId,
      productId,
      sku: p.sku || productId,
      productName: p.name || '',
      balanceQty: Math.round(balanceQty * 1000) / 1000,
      docNo: doc.docNo,
      docDate: doc.docDate,
    };
  }

  for (let di = 0; di < docs.length; di++) {
    const doc = docs[di];
    if (maxDate && String(doc.docDate || '') > maxDate) break;
    const lines = Array.isArray(doc.lines) ? doc.lines : [];

    if (doc.type === 'DK' || doc.type === 'PN') {
      const isOpening = doc.type === 'DK';
      const sup = !isOpening ? partnersById[doc.supplierId] : null;
      const partnerText = isOpening ? 'Số dư đầu kỳ' : sup ? sup.name : 'Nhập kho';
      for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const qty = Number(line.qty) || 0;
        if (qty <= 0) continue;
        const whId = line.warehouseId || doc.warehouseId;
        const unitPrice = Number(line.unitPrice) || 0;
        const amount = Math.round(qty * unitPrice);
        const b = getBucket(buckets, whId, line.productId);
        b.qty += qty;
        b.value += amount;
        events.push({
          docId: doc.id,
          docNo: doc.docNo,
          docType: doc.type,
          subType: isOpening ? 'DK_OPEN' : 'PN_IN',
          typeLabel: isOpening ? 'Số dư đầu kỳ' : 'Nhập kho',
          isOpening,
          docDate: doc.docDate,
          warehouseId: whId,
          productId: line.productId,
          partnerOrDesc: partnerText,
          inQty: qty,
          inPrice: unitPrice,
          inAmount: amount,
          outQty: 0,
          outPrice: 0,
          outAmount: 0,
          costAmount: 0,
          isInternalTransfer: false,
          balanceQty: b.qty,
          balanceValue: b.value,
          note: line.note || doc.note || '',
        });
      }
    } else if (doc.type === 'PX') {
      const rec = partnersById[doc.receiverId];
      const partnerText = (rec ? rec.name : 'Xuất kho') + (doc.reason ? ` (${doc.reason})` : '');
      for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const qty = Number(line.qty) || 0;
        if (qty <= 0) continue;
        const whId = doc.warehouseId;
        const b = getBucket(buckets, whId, line.productId);
        const currentAvg = b.qty > EPS ? b.value / b.qty : 0;

        if (b.qty - qty < -EPS) {
          recordViolation(whId, line.productId, b.qty - qty, doc);
        }

        const docUnitPrice = Number(line.unitPrice) >= 0 ? Number(line.unitPrice) : Math.round(currentAvg);
        const docAmount = Math.round(qty * docUnitPrice);

        let costDeduction;
        if (Math.abs(b.qty - qty) <= EPS || b.qty <= qty) {
          costDeduction = b.value;
        } else if (line.manualPrice) {
          costDeduction = Math.min(b.value, Math.round(qty * currentAvg));
        } else {
          costDeduction = Math.min(b.value, docAmount);
        }

        b.qty = Math.max(0, b.qty - qty);
        b.value = Math.max(0, b.value - costDeduction);
        if (b.qty <= EPS) {
          b.qty = 0;
          b.value = 0;
        }

        events.push({
          docId: doc.id,
          docNo: doc.docNo,
          docType: 'PX',
          subType: 'PX_OUT',
          typeLabel: line.manualPrice ? 'Xuất kho (ĐG tay)' : 'Xuất kho',
          docDate: doc.docDate,
          warehouseId: whId,
          productId: line.productId,
          partnerOrDesc: partnerText,
          inQty: 0,
          inPrice: 0,
          inAmount: 0,
          outQty: qty,
          outPrice: docUnitPrice,
          outAmount: docAmount,
          costAmount: costDeduction,
          isInternalTransfer: false,
          balanceQty: b.qty,
          balanceValue: b.value,
          note: line.note || doc.note || '',
        });
      }
    } else if (doc.type === 'CK') {
      const fromWh = warehousesById[doc.fromWarehouseId];
      const toWh = warehousesById[doc.toWarehouseId];
      const fromName = fromWh ? fromWh.name : doc.fromWarehouseId;
      const toName = toWh ? toWh.name : doc.toWarehouseId;

      for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const qty = Number(line.qty) || 0;
        if (qty <= 0) continue;

        const bFrom = getBucket(buckets, doc.fromWarehouseId, line.productId);
        const currentAvg = bFrom.qty > EPS ? bFrom.value / bFrom.qty : Number(line.unitPrice) || 0;

        if (bFrom.qty - qty < -EPS) {
          recordViolation(doc.fromWarehouseId, line.productId, bFrom.qty - qty, doc);
        }

        let transferValue;
        if (Math.abs(bFrom.qty - qty) <= EPS || bFrom.qty <= qty) {
          transferValue = bFrom.value;
        } else {
          transferValue = Math.min(bFrom.value, Math.round(qty * currentAvg));
        }
        const transferUnitPrice = qty > 0 ? Math.round(transferValue / qty) : Math.round(currentAvg);

        bFrom.qty = Math.max(0, bFrom.qty - qty);
        bFrom.value = Math.max(0, bFrom.value - transferValue);
        if (bFrom.qty <= EPS) {
          bFrom.qty = 0;
          bFrom.value = 0;
        }

        events.push({
          docId: doc.id,
          docNo: doc.docNo,
          docType: 'CK',
          subType: 'CK_OUT',
          typeLabel: 'Chuyển kho đi',
          docDate: doc.docDate,
          warehouseId: doc.fromWarehouseId,
          productId: line.productId,
          partnerOrDesc: `Chuyển tới ${toName}`,
          inQty: 0,
          inPrice: 0,
          inAmount: 0,
          outQty: qty,
          outPrice: transferUnitPrice,
          outAmount: transferValue,
          costAmount: transferValue,
          isInternalTransfer: true,
          balanceQty: bFrom.qty,
          balanceValue: bFrom.value,
          note: line.note || doc.note || '',
        });

        const bTo = getBucket(buckets, doc.toWarehouseId, line.productId);
        bTo.qty += qty;
        bTo.value += transferValue;

        events.push({
          docId: doc.id,
          docNo: doc.docNo,
          docType: 'CK',
          subType: 'CK_IN',
          typeLabel: 'Chuyển kho đến',
          docDate: doc.docDate,
          warehouseId: doc.toWarehouseId,
          productId: line.productId,
          partnerOrDesc: `Nhận từ ${fromName}`,
          inQty: qty,
          inPrice: transferUnitPrice,
          inAmount: transferValue,
          outQty: 0,
          outPrice: 0,
          outAmount: 0,
          costAmount: 0,
          isInternalTransfer: true,
          balanceQty: bTo.qty,
          balanceValue: bTo.value,
          note: line.note || doc.note || '',
        });
      }
    } else if (doc.type === 'KK') {
      const adjLabel = doc.adjustmentDocNo ? ` (${doc.adjustmentDocNo})` : '';
      for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const diff = Number(line.diffQty) || 0;
        if (Math.abs(diff) <= EPS) continue;
        const whId = doc.warehouseId;
        const b = getBucket(buckets, whId, line.productId);
        const product = productsById[line.productId];

        if (diff > 0) {
          const currentAvg =
            b.qty > EPS
              ? b.value / b.qty
              : Number(line.unitPrice) || (product ? Number(product.refImportPrice) : 0) || 0;
          const unitPrice = Math.round(Number(line.unitPrice) > 0 ? Number(line.unitPrice) : currentAvg);
          const amount = Math.round(diff * unitPrice);
          b.qty += diff;
          b.value += amount;
          events.push({
            docId: doc.id,
            docNo: doc.docNo,
            docType: 'KK',
            subType: 'KK_IN',
            typeLabel: 'Điều chỉnh tăng (KK)',
            docDate: doc.docDate,
            warehouseId: whId,
            productId: line.productId,
            partnerOrDesc: `Kiểm kê thừa${adjLabel}`,
            inQty: diff,
            inPrice: unitPrice,
            inAmount: amount,
            outQty: 0,
            outPrice: 0,
            outAmount: 0,
            costAmount: 0,
            isInternalTransfer: false,
            balanceQty: b.qty,
            balanceValue: b.value,
            note: line.note || doc.note || '',
          });
        } else {
          const absDiff = Math.abs(diff);
          const currentAvg = b.qty > EPS ? b.value / b.qty : Number(line.unitPrice) || 0;
          if (b.qty - absDiff < -EPS) {
            recordViolation(whId, line.productId, b.qty - absDiff, doc);
          }
          let costDeduction;
          if (Math.abs(b.qty - absDiff) <= EPS || b.qty <= absDiff) {
            costDeduction = b.value;
          } else {
            costDeduction = Math.min(b.value, Math.round(absDiff * currentAvg));
          }
          const unitPrice = absDiff > 0 ? Math.round(costDeduction / absDiff) : Math.round(currentAvg);
          b.qty = Math.max(0, b.qty - absDiff);
          b.value = Math.max(0, b.value - costDeduction);
          if (b.qty <= EPS) {
            b.qty = 0;
            b.value = 0;
          }
          events.push({
            docId: doc.id,
            docNo: doc.docNo,
            docType: 'KK',
            subType: 'KK_OUT',
            typeLabel: 'Điều chỉnh giảm (KK)',
            docDate: doc.docDate,
            warehouseId: whId,
            productId: line.productId,
            partnerOrDesc: `Kiểm kê thiếu${adjLabel}`,
            inQty: 0,
            inPrice: 0,
            inAmount: 0,
            outQty: absDiff,
            outPrice: unitPrice,
            outAmount: costDeduction,
            costAmount: costDeduction,
            isInternalTransfer: false,
            balanceQty: b.qty,
            balanceValue: b.value,
            note: line.note || doc.note || '',
          });
        }
      }
    }
  }

  const balances = {};
  const byProduct = {};
  (state.products || []).forEach((p) => {
    byProduct[p.id] = {
      qty: 0,
      value: 0,
      avgCost: 0,
      byWarehouse: {},
    };
  });

  Object.keys(buckets).forEach((key) => {
    const b = buckets[key];
    const cleanQty = Math.round(b.qty * 1000) / 1000;
    const cleanVal = Math.round(b.value);
    const avg = cleanQty > EPS ? Math.round(cleanVal / cleanQty) : 0;
    balances[key] = {
      warehouseId: b.warehouseId,
      productId: b.productId,
      qty: cleanQty,
      value: cleanVal,
      avgCost: avg,
      rawAvgCost: cleanQty > EPS ? cleanVal / cleanQty : 0,
    };
    if (!byProduct[b.productId]) {
      byProduct[b.productId] = { qty: 0, value: 0, avgCost: 0, byWarehouse: {} };
    }
    byProduct[b.productId].qty = Math.round((byProduct[b.productId].qty + cleanQty) * 1000) / 1000;
    byProduct[b.productId].value += cleanVal;
    byProduct[b.productId].byWarehouse[b.warehouseId] = balances[key];
  });

  Object.keys(byProduct).forEach((pid) => {
    const item = byProduct[pid];
    item.avgCost = item.qty > EPS ? Math.round(item.value / item.qty) : 0;
  });

  return {
    balances,
    byProduct,
    events,
    negativeViolation,
  };
}

export function getStockInfo(ledgerOrState, warehouseId, productId, asOfDate) {
  const ledger =
    ledgerOrState && ledgerOrState.balances
      ? ledgerOrState
      : replayLedger(ledgerOrState, asOfDate ? { maxDate: asOfDate } : {});

  if (!warehouseId || warehouseId === 'ALL') {
    const p = ledger.byProduct[productId];
    return p ? { qty: p.qty, value: p.value, avgCost: p.avgCost } : { qty: 0, value: 0, avgCost: 0 };
  }
  const b = ledger.balances[`${warehouseId}::${productId}`];
  return b ? { qty: b.qty, value: b.value, avgCost: b.avgCost } : { qty: 0, value: 0, avgCost: 0 };
}

export function validateDocumentMutation(state, candidateDoc, targetStatus) {
  const productsById = {};
  (state.products || []).forEach((p) => {
    productsById[p.id] = p;
  });
  const warehousesById = {};
  (state.warehouses || []).forEach((w) => {
    warehousesById[w.id] = w;
  });

  if (!candidateDoc.docNo || !String(candidateDoc.docNo).trim()) {
    return { ok: false, error: 'Số phiếu không được để trống.' };
  }
  const cleanDocNo = String(candidateDoc.docNo).trim().toUpperCase();
  const dupDoc = (state.documents || []).find(
    (d) =>
      d.id !== candidateDoc.id &&
      d.status !== 'CANCELLED' &&
      String(d.docNo || '').trim().toUpperCase() === cleanDocNo
  );
  if (targetStatus === 'APPROVED' && dupDoc) {
    return { ok: false, error: `Số phiếu "${candidateDoc.docNo}" đã tồn tại. Vui lòng dùng số phiếu khác.` };
  }
  if (!candidateDoc.docDate) {
    return { ok: false, error: 'Vui lòng chọn Ngày chứng từ.' };
  }
  const lines = Array.isArray(candidateDoc.lines) ? candidateDoc.lines : [];
  if (targetStatus === 'APPROVED' && lines.length === 0) {
    return { ok: false, error: 'Phiếu chưa có dòng hàng hóa nào.' };
  }

  if (targetStatus === 'APPROVED') {
    if (candidateDoc.type === 'DK' || candidateDoc.type === 'PN') {
      if (!candidateDoc.warehouseId) return { ok: false, error: 'Vui lòng chọn Kho nhập.' };
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        if (!ln.productId) return { ok: false, error: `Dòng ${i + 1}: Chưa chọn Mã hàng.` };
        if (!(Number(ln.qty) > 0)) return { ok: false, error: `Dòng ${i + 1}: Số lượng nhập phải > 0.` };
        if (Number(ln.unitPrice) < 0) return { ok: false, error: `Dòng ${i + 1}: Đơn giá nhập không được âm.` };
        if (!(ln.warehouseId || candidateDoc.warehouseId)) {
          return { ok: false, error: `Dòng ${i + 1}: Thiếu thông tin Kho nhập.` };
        }
      }
    } else if (candidateDoc.type === 'PX') {
      if (!candidateDoc.warehouseId) return { ok: false, error: 'Vui lòng chọn Kho xuất.' };
      const requestedBySku = {};
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        if (!ln.productId) return { ok: false, error: `Dòng ${i + 1}: Chưa chọn Mã hàng.` };
        const q = Number(ln.qty) || 0;
        if (!(q > 0)) return { ok: false, error: `Dòng ${i + 1}: Số lượng xuất phải > 0.` };
        if (Number(ln.unitPrice) < 0) return { ok: false, error: `Dòng ${i + 1}: Giá xuất không được âm.` };
        requestedBySku[ln.productId] = (requestedBySku[ln.productId] || 0) + q;
      }
      const liveLedger = replayLedger(state);
      const asOfLedger = replayLedger(state, { maxDate: candidateDoc.docDate });
      const whName = (warehousesById[candidateDoc.warehouseId] || {}).name || candidateDoc.warehouseId;
      const pids = Object.keys(requestedBySku);
      for (let j = 0; j < pids.length; j++) {
        const pid = pids[j];
        const prod = productsById[pid] || {};
        const req = requestedBySku[pid];
        const liveAvail = getStockInfo(liveLedger, candidateDoc.warehouseId, pid).qty;
        const asOfAvail = getStockInfo(asOfLedger, candidateDoc.warehouseId, pid).qty;
        if (req - liveAvail > EPS) {
          return {
            ok: false,
            error: `Không đủ tồn kho hiện tại cho [${prod.sku || pid} - ${prod.name || ''}] tại ${whName}: cần xuất ${Format.formatQty(req)}, tồn hiện có ${Format.formatQty(liveAvail)}.`,
          };
        }
        if (req - asOfAvail > EPS) {
          return {
            ok: false,
            error: `Tại ngày ${Format.formatDateVN(candidateDoc.docDate)}, tồn kho của [${prod.sku || pid}] tại ${whName} chỉ có ${Format.formatQty(asOfAvail)} (không đủ xuất ${Format.formatQty(req)}).`,
          };
        }
      }
    } else if (candidateDoc.type === 'CK') {
      if (!candidateDoc.fromWarehouseId || !candidateDoc.toWarehouseId) {
        return { ok: false, error: 'Vui lòng chọn đầy đủ Kho xuất và Kho nhận.' };
      }
      if (candidateDoc.fromWarehouseId === candidateDoc.toWarehouseId) {
        return { ok: false, error: 'Kho xuất và Kho nhận phải khác nhau khi chuyển kho nội bộ.' };
      }
      const requestedBySku = {};
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        if (!ln.productId) return { ok: false, error: `Dòng ${i + 1}: Chưa chọn Mã hàng.` };
        const q = Number(ln.qty) || 0;
        if (!(q > 0)) return { ok: false, error: `Dòng ${i + 1}: Số lượng chuyển phải > 0.` };
        requestedBySku[ln.productId] = (requestedBySku[ln.productId] || 0) + q;
      }
      const liveLedger = replayLedger(state);
      const whName = (warehousesById[candidateDoc.fromWarehouseId] || {}).name || candidateDoc.fromWarehouseId;
      const pids = Object.keys(requestedBySku);
      for (let j = 0; j < pids.length; j++) {
        const pid = pids[j];
        const prod = productsById[pid] || {};
        const req = requestedBySku[pid];
        const liveAvail = getStockInfo(liveLedger, candidateDoc.fromWarehouseId, pid).qty;
        if (req - liveAvail > EPS) {
          return {
            ok: false,
            error: `Không đủ tồn để chuyển kho [${prod.sku || pid}] tại ${whName}: cần chuyển ${Format.formatQty(req)}, tồn hiện có ${Format.formatQty(liveAvail)}.`,
          };
        }
      }
    } else if (candidateDoc.type === 'KK') {
      if (!candidateDoc.warehouseId) return { ok: false, error: 'Vui lòng chọn Kho kiểm kê.' };
      for (let i = 0; i < lines.length; i++) {
        const ln = lines[i];
        if (!ln.productId) return { ok: false, error: `Dòng ${i + 1}: Chưa chọn Mã hàng.` };
        if (Number(ln.actualQty) < 0 || Number.isNaN(Number(ln.actualQty))) {
          return { ok: false, error: `Dòng ${i + 1}: SL thực đếm không được âm.` };
        }
      }
    }
  }

  const nextDocs = (state.documents || []).filter((d) => d.id !== candidateDoc.id);
  nextDocs.push({ ...candidateDoc, status: targetStatus });
  const simulated = replayLedger({ ...state, documents: nextDocs });
  if (simulated.negativeViolation) {
    const v = simulated.negativeViolation;
    if (targetStatus === 'CANCELLED') {
      return {
        ok: false,
        error: `Không thể hủy phiếu [${candidateDoc.docNo}] vì hàng [${v.sku} - ${v.productName}] tại ${v.warehouseName} đã được xuất/điều chuyển ở phiếu [${v.docNo}] (${Format.formatDateVN(v.docDate)}), nếu hủy sẽ bị âm ${Format.formatQty(v.balanceQty)}.`,
      };
    }
    return {
      ok: false,
      error: `Nghiệp vụ làm âm tồn kho [${v.sku} - ${v.productName}] tại ${v.warehouseName} (tồn ${Format.formatQty(v.balanceQty)}) ở phiếu [${v.docNo}] ngày ${Format.formatDateVN(v.docDate)}.`,
    };
  }

  return { ok: true, simulatedLedger: simulated };
}

export function prepareDocBeforeApprove(state, doc) {
  const asOfLedger = replayLedger(state, { maxDate: doc.docDate });
  const clone = JSON.parse(JSON.stringify(doc));
  clone.status = 'APPROVED';
  clone.approvedAt = new Date().toISOString();

  if (clone.type === 'PX') {
    const runningDelta = {};
    clone.lines = (clone.lines || []).map((ln) => {
      const info = getStockInfo(asOfLedger, clone.warehouseId, ln.productId);
      const alreadyOut = runningDelta[ln.productId] || 0;
      const availQty = Math.max(0, info.qty - alreadyOut);
      const avg = availQty > EPS ? info.avgCost : 0;
      runningDelta[ln.productId] = alreadyOut + (Number(ln.qty) || 0);
      const unitPrice = ln.manualPrice ? Number(ln.unitPrice) || 0 : avg;
      const qty = Number(ln.qty) || 0;
      return {
        ...ln,
        qty,
        unitPrice,
        costBasisPrice: avg,
        total: Math.round(qty * unitPrice),
      };
    });
  } else if (clone.type === 'CK') {
    clone.lines = (clone.lines || []).map((ln) => {
      const info = getStockInfo(asOfLedger, clone.fromWarehouseId, ln.productId);
      const qty = Number(ln.qty) || 0;
      const unitPrice = info.avgCost || Number(ln.unitPrice) || 0;
      return {
        ...ln,
        qty,
        unitPrice,
        total: Math.round(qty * unitPrice),
      };
    });
  } else if (clone.type === 'KK') {
    if (!clone.adjustmentDocNo) {
      clone.adjustmentDocNo = Format.generateDocNo(
        'DC',
        clone.docDate,
        (state.documents || []).map((d) => ({ docNo: d.adjustmentDocNo || '' }))
      );
    }
    const productsById = {};
    (state.products || []).forEach((p) => {
      productsById[p.id] = p;
    });
    clone.lines = (clone.lines || []).map((ln) => {
      const info = getStockInfo(asOfLedger, clone.warehouseId, ln.productId);
      const sysQty = info.qty;
      const actualQty = Number(ln.actualQty) || 0;
      const diffQty = Math.round((actualQty - sysQty) * 1000) / 1000;
      const prod = productsById[ln.productId];
      const unitPrice =
        info.avgCost > 0 ? info.avgCost : Number(ln.unitPrice) || (prod ? Number(prod.refImportPrice) : 0) || 0;
      return {
        ...ln,
        systemQty: sysQty,
        actualQty,
        diffQty,
        unitPrice,
        diffValue: Math.round(diffQty * unitPrice),
      };
    });
  } else if (clone.type === 'DK' || clone.type === 'PN') {
    clone.lines = (clone.lines || []).map((ln) => {
      const qty = Number(ln.qty) || 0;
      const unitPrice = Number(ln.unitPrice) || 0;
      return {
        ...ln,
        qty,
        unitPrice,
        total: Math.round(qty * unitPrice),
        warehouseId: ln.warehouseId || clone.warehouseId,
      };
    });
  }

  return clone;
}

export function defaultThresholdsForMin(minStockVal) {
  const minSafe = minStockVal !== undefined && minStockVal !== '' ? Math.max(0, Number(minStockVal) || 0) : 3;
  if (minSafe <= 0) return { minStock: 0, warningStock: 0, criticalStock: 0 };
  if (minSafe <= 3) {
    const warn = Math.max(0, minSafe - 1);
    const crit = Math.max(0, minSafe - 2);
    return { minStock: minSafe, warningStock: warn, criticalStock: crit };
  }
  const warn = Math.max(2, Math.floor(minSafe * 0.4));
  const crit = Math.max(1, Math.floor(minSafe * 0.2));
  return { minStock: minSafe, warningStock: warn, criticalStock: crit };
}

export function evaluateAlertStatus(product, qty, settings) {
  const useCustom = Boolean(product && product.customThreshold);
  const hasGlobal = settings && settings.defaultMinStock !== undefined && settings.defaultMinStock !== '';
  const minSafe = useCustom
    ? product.minStock !== undefined && product.minStock !== ''
      ? Number(product.minStock)
      : 3
    : hasGlobal
      ? Number(settings.defaultMinStock)
      : product && product.minStock !== undefined && product.minStock !== ''
        ? Number(product.minStock)
        : 3;
  const defaults = defaultThresholdsForMin(minSafe);
  const warn =
    useCustom && product.warningStock !== undefined && product.warningStock !== ''
      ? Number(product.warningStock)
      : defaults.warningStock;
  const crit =
    useCustom && product.criticalStock !== undefined && product.criticalStock !== ''
      ? Number(product.criticalStock)
      : defaults.criticalStock;
  const q = Number(qty) || 0;

  if (minSafe <= 0 && q >= 0) {
    return {
      code: 'SAFE',
      label: 'An toàn',
      badgeClass: 'badge-success',
      rowClass: '',
      needsPurchase: false,
      priority: 4,
      suggestedOrderQty: 0,
    };
  }

  if (q <= crit) {
    return {
      code: 'CRITICAL',
      label: 'Cần nhập',
      badgeClass: 'badge-danger',
      rowClass: 'row-danger',
      needsPurchase: true,
      priority: 1,
      suggestedOrderQty: Math.max(1, Math.ceil(minSafe - q)),
    };
  }
  if (q <= warn) {
    return {
      code: 'LOW',
      label: 'Sắp hết',
      badgeClass: 'badge-warning',
      rowClass: 'row-warning',
      needsPurchase: true,
      priority: 2,
      suggestedOrderQty: Math.max(1, Math.ceil(minSafe - q)),
    };
  }
  if (q < minSafe) {
    return {
      code: 'WATCH',
      label: 'Dưới tối thiểu',
      badgeClass: 'badge-info',
      rowClass: '',
      needsPurchase: true,
      priority: 3,
      suggestedOrderQty: Math.max(1, Math.ceil(minSafe - q)),
    };
  }
  return {
    code: 'SAFE',
    label: 'An toàn',
    badgeClass: 'badge-success',
    rowClass: '',
    needsPurchase: false,
    priority: 4,
    suggestedOrderQty: 0,
  };
}

export function computeNXTReport(state, filters = {}) {
  const fromDate = filters.fromDate || Format.firstDayOfMonthISO();
  const toDate = filters.toDate || Format.todayISO();
  const warehouseId = filters.warehouseId || 'ALL';
  const includeTransfers = filters.includeTransfers !== false;
  const searchNorm = Format.normalizeText(filters.search || '');

  const ledgerUpToEnd = replayLedger(state, { maxDate: toDate });
  const events = ledgerUpToEnd.events;

  const map = {};
  (state.products || []).forEach((p) => {
    map[p.id] = {
      product: p,
      openQty: 0,
      openValue: 0,
      inQty: 0,
      inValue: 0,
      outQty: 0,
      outValue: 0,
      outCostValue: 0,
      closeQty: 0,
      closeValue: 0,
    };
  });

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (warehouseId !== 'ALL' && ev.warehouseId !== warehouseId) continue;
    if (warehouseId === 'ALL' && ev.isInternalTransfer && !includeTransfers) continue;

    const row = map[ev.productId];
    if (!row) continue;

    if (ev.isOpening || ev.docDate < fromDate) {
      row.openQty += ev.inQty - ev.outQty;
      row.openValue += ev.inAmount - ev.costAmount;
    } else if (ev.docDate <= toDate) {
      row.inQty += ev.inQty;
      row.inValue += ev.inAmount;
      row.outQty += ev.outQty;
      row.outValue += ev.outAmount;
      row.outCostValue += ev.costAmount;
    }
  }

  const rows = [];
  const totals = {
    openQty: 0,
    openValue: 0,
    inQty: 0,
    inValue: 0,
    outQty: 0,
    outValue: 0,
    closeQty: 0,
    closeValue: 0,
  };

  (state.products || []).forEach((p) => {
    const r = map[p.id];
    if (searchNorm) {
      const hay = Format.normalizeText(
        `${p.sku} ${p.name} ${p.altName || ''} ${p.locationShelf || ''} ${p.locationBox || ''} ${p.locationNote || ''}`
      );
      if (!hay.includes(searchNorm)) return;
    }

    const openQty = Math.round(r.openQty * 1000) / 1000;
    const openValue = Math.max(0, Math.round(r.openValue));
    const openPrice = openQty > EPS ? Math.round(openValue / openQty) : 0;

    const inQty = Math.round(r.inQty * 1000) / 1000;
    const inValue = Math.round(r.inValue);
    const inPrice = inQty > EPS ? Math.round(inValue / inQty) : 0;

    const outQty = Math.round(r.outQty * 1000) / 1000;
    const outValue = Math.round(r.outValue);
    const outPrice = outQty > EPS ? Math.round(outValue / outQty) : 0;

    const closeQty = Math.round((openQty + inQty - outQty) * 1000) / 1000;
    const closeValue = closeQty <= EPS ? 0 : Math.max(0, Math.round(openValue + inValue - r.outCostValue));
    const closePrice = closeQty > EPS ? Math.round(closeValue / closeQty) : 0;

    rows.push({
      product: p,
      openQty,
      openPrice,
      openValue,
      inQty,
      inPrice,
      inValue,
      outQty,
      outPrice,
      outValue,
      closeQty,
      closePrice,
      closeValue,
    });

    totals.openQty = Math.round((totals.openQty + openQty) * 1000) / 1000;
    totals.openValue += openValue;
    totals.inQty = Math.round((totals.inQty + inQty) * 1000) / 1000;
    totals.inValue += inValue;
    totals.outQty = Math.round((totals.outQty + outQty) * 1000) / 1000;
    totals.outValue += outValue;
    totals.closeQty = Math.round((totals.closeQty + closeQty) * 1000) / 1000;
    totals.closeValue += closeValue;
  });

  return {
    fromDate,
    toDate,
    warehouseId,
    rows,
    totals,
  };
}

export function computeStockCard(state, productId, options = {}) {
  const warehouseId = options.warehouseId || 'ALL';
  const fromDate = options.fromDate || '1900-01-01';
  const toDate = options.toDate || '2999-12-31';

  const product = (state.products || []).find((p) => p.id === productId) || null;
  const warehousesById = {};
  (state.warehouses || []).forEach((w) => {
    warehousesById[w.id] = w;
  });

  const ledger = replayLedger(state, { maxDate: toDate });
  const events = ledger.events.filter((ev) => {
    if (ev.productId !== productId) return false;
    if (warehouseId !== 'ALL' && ev.warehouseId !== warehouseId) return false;
    return true;
  });

  let openQty = 0;
  let openValue = 0;
  let totalInQty = 0;
  let totalInValue = 0;
  let totalOutQty = 0;
  let totalOutValue = 0;

  let runningQty = 0;
  let runningValue = 0;
  const movements = [];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (ev.isOpening || ev.docDate < fromDate) {
      openQty += ev.inQty - ev.outQty;
      openValue += ev.inAmount - ev.costAmount;
      runningQty = openQty;
      runningValue = openValue;
    } else if (ev.docDate <= toDate) {
      runningQty = Math.round((runningQty + ev.inQty - ev.outQty) * 1000) / 1000;
      runningValue = runningQty <= EPS ? 0 : Math.max(0, Math.round(runningValue + ev.inAmount - ev.costAmount));
      totalInQty = Math.round((totalInQty + ev.inQty) * 1000) / 1000;
      totalInValue += ev.inAmount;
      totalOutQty = Math.round((totalOutQty + ev.outQty) * 1000) / 1000;
      totalOutValue += ev.outAmount;

      movements.push({
        docId: ev.docId,
        docNo: ev.docNo,
        docType: ev.docType,
        subType: ev.subType,
        typeLabel: ev.typeLabel,
        docDate: ev.docDate,
        warehouseId: ev.warehouseId,
        warehouseName: (warehousesById[ev.warehouseId] || {}).name || ev.warehouseId,
        partnerOrDesc: ev.partnerOrDesc,
        inQty: ev.inQty,
        inPrice: ev.inPrice,
        inAmount: ev.inAmount,
        outQty: ev.outQty,
        outPrice: ev.outPrice,
        outAmount: ev.outAmount,
        runningQty,
        runningValue,
        runningAvgCost: runningQty > EPS ? Math.round(runningValue / runningQty) : 0,
        note: ev.note,
      });
    }
  }

  openQty = Math.round(openQty * 1000) / 1000;
  openValue = Math.max(0, Math.round(openValue));
  const closeQty = Math.round(runningQty * 1000) / 1000;
  const closeValue = Math.max(0, Math.round(runningValue));

  return {
    product,
    warehouseId,
    fromDate,
    toDate,
    openingQty: openQty,
    openingValue: openValue,
    openingAvgCost: openQty > EPS ? Math.round(openValue / openQty) : 0,
    movements,
    totalInQty,
    totalInValue,
    totalOutQty,
    totalOutValue,
    closingQty: closeQty,
    closingValue: closeValue,
    closingAvgCost: closeQty > EPS ? Math.round(closeValue / closeQty) : 0,
  };
}

export const Ledger = {
  sortApprovedDocs,
  replayLedger,
  getStockInfo,
  validateDocumentMutation,
  prepareDocBeforeApprove,
  defaultThresholdsForMin,
  evaluateAlertStatus,
  computeNXTReport,
  computeStockCard,
};
