import { Format } from '../../core/format.js';
import { Ledger } from '../../core/ledger.js';
import { Icons } from '../../ui/icons.js';
import { UI } from '../../ui/primitives.js';

const TEMP_DRAFT_PREFIX = 'kho_erp_active_draft_';

function readTempDraft(docType) {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(TEMP_DRAFT_PREFIX + docType);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveTempDraft(docType, doc) {
  try {
    if (typeof localStorage === 'undefined') return;
    const hasData =
      Boolean(doc.note && doc.note.trim()) ||
      Boolean(doc.warehouseName && doc.warehouseName.trim() && !doc.warehouseId) ||
      Boolean(doc.supplierName && doc.supplierName.trim() && !doc.supplierId) ||
      Boolean(doc.receiverName && doc.receiverName.trim() && !doc.receiverId) ||
      (doc.lines || []).some(
        (l) =>
          l.productId ||
          (l.sku && l.sku.trim()) ||
          (l.name && l.name.trim()) ||
          (l.altName && l.altName.trim()) ||
          Number(l.unitPrice) > 0
      );
    if (!hasData) {
      localStorage.removeItem(TEMP_DRAFT_PREFIX + docType);
      return;
    }
    localStorage.setItem(TEMP_DRAFT_PREFIX + docType, JSON.stringify(doc));
  } catch {}
}

function clearTempDraft(docType) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(TEMP_DRAFT_PREFIX + docType);
  } catch {}
}

export function clearAllTempDrafts() {
  ['PN', 'PX', 'CK', 'KK'].forEach(clearTempDraft);
}

function generateNextAutoSku(products) {
  let maxN = 0;
  (products || []).forEach((p) => {
    const m = /^MH-(\d+)$/i.exec(String(p.sku || '').trim());
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxN) maxN = n;
    }
  });
  return `MH-${String(maxN + 1).padStart(3, '0')}`;
}

function splitLocationText(locText) {
  const raw = String(locText || '').trim();
  if (!raw || raw === '—') return { shelf: '', box: '' };
  const idx = raw.indexOf('-');
  if (idx === -1) return { shelf: raw, box: '' };
  return {
    shelf: raw.slice(0, idx).trim(),
    box: raw.slice(idx + 1).trim(),
  };
}

export function materializePNProducts(draftState, lines, docWarehouseId) {
  const defaultWhId = docWarehouseId || (draftState.warehouses[0] && draftState.warehouses[0].id) || '';
  const globalMin =
    draftState.settings && draftState.settings.defaultMinStock !== undefined
      ? Number(draftState.settings.defaultMinStock)
      : 3;
  const defs = Ledger.defaultThresholdsForMin(globalMin);
  const createdNames = [];

  const outLines = lines.map((ln) => {
    if (ln.productId) return ln;
    const typedSku = String(ln.sku || '').trim();
    const typedName = String(ln.name || '').trim();
    const typedAltName = String(ln.altName || '').trim();
    if (!typedSku && !typedName && !typedAltName) return ln;

    let existing = null;
    if (typedSku) {
      existing = (draftState.products || []).find(
        (p) => String(p.sku || '').trim().toUpperCase() === typedSku.toUpperCase()
      );
    }
    if (!existing && typedName && !typedSku) {
      existing = (draftState.products || []).find(
        (p) => String(p.name || '').trim().toLowerCase() === typedName.toLowerCase()
      );
    }
    if (existing) {
      if (typedAltName && !existing.altName) existing.altName = typedAltName;
      return { ...ln, productId: existing.id };
    }

    const finalSku = typedSku || generateNextAutoSku(draftState.products);
    const locParts = splitLocationText(ln.locationText);
    const newProd = {
      id: Format.uid('pr'),
      sku: finalSku,
      name: typedName || typedAltName || finalSku,
      altName: typedAltName,
      unit: String(ln.unit || '').trim() || 'Cái',
      customThreshold: false,
      minStock: defs.minStock,
      warningStock: defs.warningStock,
      criticalStock: defs.criticalStock,
      defaultWarehouseId: ln.warehouseId || defaultWhId,
      locationShelf: locParts.shelf,
      locationBox: locParts.box,
      locationNote: '',
      refImportPrice: Math.max(0, Math.round(Number(ln.unitPrice) || 0)),
      note: '',
    };
    draftState.products.push(newProd);
    createdNames.push(`${newProd.sku} (${newProd.name})`);
    return {
      ...ln,
      productId: newProd.id,
      sku: newProd.sku,
      name: newProd.name,
      altName: newProd.altName,
      unit: newProd.unit,
    };
  });

  return { lines: outLines, createdNames };
}

function generateNextWarehouseCode(warehouses) {
  let maxN = 0;
  (warehouses || []).forEach((w) => {
    const m = /^KHO-(\d+)$/i.exec(String(w.code || '').trim());
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxN) maxN = n;
    }
  });
  return `KHO-${String(Math.max(maxN + 1, (warehouses || []).length + 1)).padStart(2, '0')}`;
}

function generateNextSupplierCode(partners) {
  let maxN = 0;
  (partners || []).forEach((p) => {
    const m = /^NCC-(\d+)$/i.exec(String(p.code || '').trim());
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxN) maxN = n;
    }
  });
  return `NCC-${String(maxN + 1).padStart(3, '0')}`;
}

export function materializePNEntities(draftState, docObj, cleanLines) {
  const createdWarehouses = [];
  const createdSuppliers = [];

  function findOrCreateWarehouse(whId, typedName) {
    const cleanName = String(typedName || '').trim();
    if (whId && !cleanName) {
      const byId = (draftState.warehouses || []).find((w) => w.id === whId);
      if (byId) return byId.id;
    }
    if (cleanName) {
      const norm = Format.normalizeText(cleanName);
      const existing = (draftState.warehouses || []).find(
        (w) => Format.normalizeText(w.name) === norm || Format.normalizeText(w.code) === norm
      );
      if (existing) return existing.id;

      const newWh = {
        id: Format.uid('wh'),
        code: generateNextWarehouseCode(draftState.warehouses),
        name: cleanName,
        address: '',
        manager: '',
        note: '',
        active: true,
      };
      draftState.warehouses.push(newWh);
      createdWarehouses.push(newWh.name);
      return newWh.id;
    }
    return whId || '';
  }

  function findOrCreateSupplier(supId, typedName) {
    const cleanName = String(typedName || '').trim();
    if (!cleanName) return supId || '';
    const norm = Format.normalizeText(cleanName);
    const existing = (draftState.partners || []).find(
      (pt) =>
        pt.type === 'SUPPLIER' &&
        (Format.normalizeText(pt.name) === norm || Format.normalizeText(pt.code) === norm)
    );
    if (existing) return existing.id;

    const newSup = {
      id: Format.uid('pt'),
      type: 'SUPPLIER',
      code: generateNextSupplierCode(draftState.partners),
      name: cleanName,
      phone: '',
      departmentOrAddress: '',
      contactPerson: '',
      note: '',
    };
    draftState.partners.push(newSup);
    createdSuppliers.push(newSup.name);
    return newSup.id;
  }

  const resolvedDocWhId = findOrCreateWarehouse(docObj.warehouseId, docObj.warehouseName);
  const resolvedSupId = findOrCreateSupplier(docObj.supplierId, docObj.supplierName);

  const linesWithWh = cleanLines.map((ln) => {
    const lineWhId = findOrCreateWarehouse(ln.warehouseId, ln.warehouseName) || resolvedDocWhId;
    const cleaned = { ...ln, warehouseId: lineWhId };
    delete cleaned.warehouseName;
    return cleaned;
  });

  const prodMat = materializePNProducts(draftState, linesWithWh, resolvedDocWhId);
  const resolvedDoc = {
    ...docObj,
    warehouseId: resolvedDocWhId,
    supplierId: resolvedSupId,
    lines: prodMat.lines,
  };
  delete resolvedDoc.warehouseName;
  delete resolvedDoc.supplierName;

  return {
    doc: resolvedDoc,
    lines: prodMat.lines,
    createdNames: prodMat.createdNames,
    createdWarehouses,
    createdSuppliers,
  };
}

function generateNextReceiverCode(partners) {
  let maxN = 0;
  (partners || []).forEach((p) => {
    const m = /^BP-(\d+)$/i.exec(String(p.code || '').trim());
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxN) maxN = n;
    }
  });
  return `BP-${String(maxN + 1).padStart(3, '0')}`;
}

export function materializePXEntities(draftState, docObj) {
  const createdReceivers = [];
  const cleanName = String(docObj.receiverName || '').trim();
  let resolvedRecId = docObj.receiverId || '';

  if (cleanName) {
    const norm = Format.normalizeText(cleanName);
    const existing = (draftState.partners || []).find(
      (pt) =>
        pt.type === 'RECEIVER' &&
        (Format.normalizeText(pt.name) === norm || Format.normalizeText(pt.code) === norm)
    );
    if (existing) {
      resolvedRecId = existing.id;
    } else {
      const newRec = {
        id: Format.uid('pt'),
        type: 'RECEIVER',
        code: generateNextReceiverCode(draftState.partners),
        name: cleanName,
        phone: '',
        departmentOrAddress: '',
        contactPerson: '',
        note: '',
      };
      draftState.partners.push(newRec);
      createdReceivers.push(newRec.name);
      resolvedRecId = newRec.id;
    }
  }

  const resolvedDoc = { ...docObj, receiverId: resolvedRecId };
  delete resolvedDoc.receiverName;
  return { doc: resolvedDoc, createdReceivers };
}

const DOC_META = {
  PN: { title: 'Quản lý Phiếu Nhập (PN)', singular: 'Phiếu Nhập', prefix: 'PN', icon: 'arrowDownLeft' },
  PX: { title: 'Quản lý Phiếu Xuất (PX)', singular: 'Phiếu Xuất', prefix: 'PX', icon: 'arrowUpRight' },
  CK: { title: 'Chuyển kho nội bộ (CK)', singular: 'Phiếu Chuyển Kho', prefix: 'CK', icon: 'repeat' },
  KK: { title: 'Kiểm kê & Điều chỉnh kho (KK)', singular: 'Phiếu Kiểm Kê', prefix: 'KK', icon: 'clipboardCheck' },
};

function statusBadgeHTML(status) {
  if (status === 'APPROVED') return `<span class="badge badge-success">${Icons.svg('lock', 11)} Đã duyệt</span>`;
  if (status === 'CANCELLED') return '<span class="badge badge-danger">Đã hủy</span>';
  return '<span class="badge badge-neutral">Nháp</span>';
}

export function renderOps(container, ctx) {
  const uiState = ctx.viewState.ops || (ctx.viewState.ops = { tab: 'CK' });
  const tab = uiState.tab === 'KK' ? 'KK' : 'CK';
  container.innerHTML = `
    <div class="subtabs" id="ops-subtabs">
      <button class="subtab-btn ${tab === 'CK' ? 'active' : ''}" data-otab="CK">Chuyển kho nội bộ</button>
      <button class="subtab-btn ${tab === 'KK' ? 'active' : ''}" data-otab="KK">Kiểm kê &amp; Điều chỉnh</button>
    </div>
    <div id="ops-tab-body"></div>`;
  container.querySelectorAll('#ops-subtabs [data-otab]').forEach((btn) => {
    btn.onclick = () => {
      uiState.tab = btn.getAttribute('data-otab');
      ctx.rerender();
    };
  });
  renderVouchers(container.querySelector('#ops-tab-body'), ctx, tab);
}

export function renderVouchers(container, ctx, mode) {
  if (mode === 'audit') {
    renderAuditLogs(container, ctx);
    return;
  }

  const { state } = ctx;
  const e = Format.escapeHTML;
  const meta = DOC_META[mode] || DOC_META.PN;
  const uiKey = `doc_${mode}`;
  const uiState =
    ctx.viewState[uiKey] ||
    (ctx.viewState[uiKey] = {
      status: 'ALL',
      warehouseId: 'ALL',
      search: '',
      page: 1,
    });

  const warehousesById = {};
  (state.warehouses || []).forEach((w) => {
    warehousesById[w.id] = w;
  });
  const partnersById = {};
  (state.partners || []).forEach((pt) => {
    partnersById[pt.id] = pt;
  });

  const allOfType = (state.documents || []).filter((d) => d.type === mode);
  const searchNorm = Format.normalizeText(uiState.search || '');

  const filtered = allOfType
    .filter((d) => {
      if (uiState.status !== 'ALL' && d.status !== uiState.status) return false;
      if (uiState.warehouseId !== 'ALL') {
        if (mode === 'CK') {
          if (d.fromWarehouseId !== uiState.warehouseId && d.toWarehouseId !== uiState.warehouseId) return false;
        } else if (mode === 'PN') {
          const matchHeader = d.warehouseId === uiState.warehouseId;
          const matchLine = (d.lines || []).some((l) => (l.warehouseId || d.warehouseId) === uiState.warehouseId);
          if (!matchHeader && !matchLine) return false;
        } else if (d.warehouseId !== uiState.warehouseId) {
          return false;
        }
      }
      if (searchNorm) {
        const pName = d.supplierId
          ? (partnersById[d.supplierId] || {}).name || ''
          : (partnersById[d.receiverId] || {}).name || '';
        const hay = Format.normalizeText(
          `${d.docNo} ${d.note || ''} ${pName} ${d.reason || ''} ${d.adjustmentDocNo || ''}`
        );
        if (!hay.includes(searchNorm)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const ka = String(a.docDate || '') + String(a.createdAt || '');
      const kb = String(b.docDate || '') + String(b.createdAt || '');
      return kb.localeCompare(ka);
    });

  const cntDraft = allOfType.filter((d) => d.status === 'DRAFT').length;
  const cntApproved = allOfType.filter((d) => d.status === 'APPROVED').length;
  const cntCancelled = allOfType.filter((d) => d.status === 'CANCELLED').length;

  const whOptions = ['<option value="ALL">Tất cả các kho</option>']
    .concat(
      (state.warehouses || []).map(
        (w) => `<option value="${e(w.id)}" ${uiState.warehouseId === w.id ? 'selected' : ''}>${e(w.name)}</option>`
      )
    )
    .join('');

  const docPg = UI.paginate(filtered, uiState.page, 30);
  uiState.page = docPg.page;

  function calcDocTotal(doc) {
    return (doc.lines || []).reduce((sum, ln) => {
      if (doc.type === 'KK') return sum + Math.abs(Number(ln.diffValue) || 0);
      return sum + Math.round((Number(ln.qty) || 0) * (Number(ln.unitPrice) || 0));
    }, 0);
  }

  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${Icons.svg(meta.icon, 17)}<span>${e(meta.title)}</span></h2>
        <button class="btn btn-primary btn-sm" id="btn-create-doc">${Icons.svg('plus', 14)} Tạo ${e(meta.singular)} mới</button>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="filter-pills" id="doc-status-pills">
            <button class="pill-btn ${uiState.status === 'ALL' ? 'active' : ''}" data-st="ALL">Tất cả (${allOfType.length})</button>
            <button class="pill-btn ${uiState.status === 'DRAFT' ? 'active' : ''}" data-st="DRAFT">Nháp (${cntDraft})</button>
            <button class="pill-btn pill-success ${uiState.status === 'APPROVED' ? 'active' : ''}" data-st="APPROVED">Đã duyệt (${cntApproved})</button>
            <button class="pill-btn pill-danger ${uiState.status === 'CANCELLED' ? 'active' : ''}" data-st="CANCELLED">Đã hủy (${cntCancelled})</button>
          </div>
          <div class="toolbar-group">
            <select class="select select-sm w-wh-filter" id="doc-wh-filter">${whOptions}</select>
            <div class="search-wrap">
              ${Icons.svg('search', 14)}
              <input class="input input-sm w-search-md" id="doc-search" placeholder="Tìm số phiếu, đối tượng, ghi chú..." value="${e(uiState.search)}" />
            </div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Số phiếu</th>
                <th>Ngày CT</th>
                ${mode === 'PN' ? '<th>Nhà cung cấp</th><th>Kho nhập</th>' : ''}
                ${mode === 'PX' ? '<th>Bộ phận / Người nhận</th><th>Kho xuất</th><th>Lý do xuất</th>' : ''}
                ${mode === 'CK' ? '<th>Kho xuất → Kho nhận</th>' : ''}
                ${mode === 'KK' ? '<th>Kho kiểm kê</th><th>Phiếu ĐC</th><th>Người kiểm kê</th>' : ''}
                <th class="tc">Số dòng</th>
                <th class="tr">${mode === 'KK' ? 'Giá trị lệch' : 'Tổng tiền'}</th>
                <th class="tc">Trạng thái</th>
                <th>Ghi chú</th>
                <th class="tc" style="width:180px">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="${mode === 'CK' ? 8 : mode === 'PN' ? 9 : 10}" class="tc muted empty-cell">Chưa có chứng từ nào khớp điều kiện.</td></tr>`
                  : docPg.items
                      .map((d) => {
                        const total = calcDocTotal(d);
                        let midCols = '';
                        if (mode === 'PN') {
                          const sup = partnersById[d.supplierId];
                          const wh = warehousesById[d.warehouseId];
                          midCols = `<td>${e(sup ? sup.name : '—')}</td><td>${e(wh ? wh.name : '—')}</td>`;
                        } else if (mode === 'PX') {
                          const rec = partnersById[d.receiverId];
                          const wh = warehousesById[d.warehouseId];
                          midCols = `<td>${e(rec ? rec.name : '—')}</td><td>${e(wh ? wh.name : '—')}</td><td>${e(d.reason || '—')}</td>`;
                        } else if (mode === 'CK') {
                          const fw = warehousesById[d.fromWarehouseId];
                          const tw = warehousesById[d.toWarehouseId];
                          midCols = `<td><strong>${e(fw ? fw.name : '?')}</strong> → <strong>${e(tw ? tw.name : '?')}</strong></td>`;
                        } else if (mode === 'KK') {
                          const wh = warehousesById[d.warehouseId];
                          midCols = `<td>${e(wh ? wh.name : '—')}</td><td class="mono">${e(d.adjustmentDocNo || '—')}</td><td>${e(d.auditor || d.createdBy || '—')}</td>`;
                        }
                        return `
                    <tr class="${d.status === 'CANCELLED' ? 'row-cancelled' : ''}">
                      <td class="mono fw-700">${e(d.docNo)}</td>
                      <td class="tnum">${Format.formatDateVN(d.docDate)}</td>
                      ${midCols}
                      <td class="tc tnum">${(d.lines || []).length}</td>
                      <td class="tr fw-700">${Format.formatMoney(total)} đ</td>
                      <td class="tc">${statusBadgeHTML(d.status)}</td>
                      <td>
                        <div>${e(d.note || '—')}</div>
                        ${d.cancelReason ? `<div class="text-danger text-2xs">Lý do hủy: ${e(d.cancelReason)}</div>` : ''}
                      </td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-open-doc="${e(d.id)}">${d.status === 'DRAFT' ? `${Icons.svg('edit', 13)} Sửa` : `${Icons.svg('eye', 13)} Xem`}</button>
                          <button class="btn btn-xs" data-print-doc="${e(d.id)}" title="In phiếu A4/A5">${Icons.svg('printer', 13)}</button>
                          ${
                            d.status === 'APPROVED'
                              ? `<button class="btn btn-xs btn-outline-danger" data-cancel-doc="${e(d.id)}" title="Hủy phiếu & hoàn tồn">Hủy phiếu</button>`
                              : d.status === 'DRAFT'
                                ? `<button class="btn btn-xs btn-outline-danger" data-del-doc="${e(d.id)}" title="Xóa nháp">${Icons.svg('trash', 13)}</button>`
                                : ''
                          }
                        </div>
                      </td>
                    </tr>`;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
        ${UI.renderPagerHTML('doc-pager', docPg)}
      </div>
    </div>`;

  UI.bindPager(container, 'doc-pager', (p) => {
    uiState.page = p;
    ctx.rerender();
  });

  container.querySelectorAll('#doc-status-pills [data-st]').forEach((btn) => {
    btn.onclick = () => {
      uiState.status = btn.getAttribute('data-st');
      uiState.page = 1;
      ctx.rerender();
    };
  });
  const whSel = container.querySelector('#doc-wh-filter');
  if (whSel) {
    whSel.onchange = () => {
      uiState.warehouseId = whSel.value;
      uiState.page = 1;
      ctx.rerender();
    };
  }
  const searchInp = container.querySelector('#doc-search');
  if (searchInp) {
    searchInp.oninput = () => {
      uiState.search = searchInp.value;
      uiState.page = 1;
      ctx.rerenderKeepFocus('doc-search', searchInp.selectionStart);
    };
  }
  container.querySelector('#btn-create-doc').onclick = () => openDocumentModal(ctx, mode, null);
  container.querySelectorAll('[data-open-doc]').forEach((btn) => {
    btn.onclick = () => {
      const doc = state.documents.find((d) => d.id === btn.getAttribute('data-open-doc'));
      if (doc) openDocumentModal(ctx, doc.type, doc);
    };
  });
  container.querySelectorAll('[data-print-doc]').forEach((btn) => {
    btn.onclick = () => {
      const doc = state.documents.find((d) => d.id === btn.getAttribute('data-print-doc'));
      if (doc) {
        UI.openPrintModal(doc, state, (newPaperSize) => {
          ctx.mutateState(
            (draft) => {
              draft.settings.paperSize = newPaperSize;
            },
            null,
            true
          );
        });
      }
    };
  });
  container.querySelectorAll('[data-del-doc]').forEach((btn) => {
    btn.onclick = async () => {
      const did = btn.getAttribute('data-del-doc');
      const doc = state.documents.find((d) => d.id === did);
      if (!doc || doc.status !== 'DRAFT') return;
      const ok = await UI.confirmDialog({
        title: 'Xóa phiếu nháp',
        message: `Xóa vĩnh viễn phiếu nháp ${doc.docNo}?`,
        danger: true,
        confirmText: 'Xóa nháp',
      });
      if (!ok) return;
      ctx.mutateState((draft) => {
        draft.documents = draft.documents.filter((d) => d.id !== did);
        ctx.pushAudit(draft, 'XÓA NHÁP', doc.type, doc.docNo, `Xóa phiếu nháp ${doc.docNo}`);
      }, `Đã xóa phiếu nháp ${doc.docNo}.`);
    };
  });
  container.querySelectorAll('[data-cancel-doc]').forEach((btn) => {
    btn.onclick = () => {
      const doc = state.documents.find((d) => d.id === btn.getAttribute('data-cancel-doc'));
      if (doc) handleCancelApprovedDoc(ctx, doc);
    };
  });
}

async function handleCancelApprovedDoc(ctx, doc) {
  const reason = await UI.confirmDialog({
    title: `Hủy chứng từ ${doc.docNo}`,
    message:
      'Phiếu đã duyệt đang khóa dữ liệu. Khi bấm Hủy phiếu, hệ thống sẽ kiểm tra tính toàn vẹn và tự động hoàn lại tồn kho tương ứng.',
    inputLabel: 'Lý do hủy phiếu *',
    inputPlaceholder: 'VD: Nhập nhầm đơn giá / Khách trả lại / Lập lại phiếu mới...',
    required: true,
    danger: true,
    confirmText: 'Xác nhận Hủy phiếu',
  });
  if (!reason) return;

  const check = Ledger.validateDocumentMutation(ctx.state, doc, 'CANCELLED');
  if (!check.ok) {
    UI.toast(check.error, 'error');
    return;
  }

  UI.closeModal();
  ctx.mutateState((draft) => {
    draft.documents = draft.documents.map((d) => {
      if (d.id !== doc.id) return d;
      return {
        ...d,
        status: 'CANCELLED',
        cancelledAt: new Date().toISOString(),
        cancelledBy: draft.settings.currentOperator,
        cancelReason: reason,
      };
    });
    ctx.pushAudit(draft, 'HỦY PHIẾU', doc.type, doc.docNo, `Hủy phiếu ${doc.docNo} (hoàn tồn kho). Lý do: ${reason}`);
  }, `Đã hủy phiếu ${doc.docNo} và tự động hoàn lại tồn kho.`);
}

export function openDocumentModal(ctx, docType, existingDoc, presetLines) {
  const e = Format.escapeHTML;
  const { state } = ctx;
  const meta = DOC_META[docType] || DOC_META.PN;
  const today = Format.todayISO();
  const isNew = !existingDoc;
  const productsById = {};
  (state.products || []).forEach((p) => {
    productsById[p.id] = p;
  });
  const warehouses = state.warehouses || [];
  const defaultWhId = (warehouses[0] && warehouses[0].id) || '';
  const secondWhId = (warehouses[1] && warehouses[1].id) || defaultWhId;

  const suppliers = (state.partners || []).filter((p) => p.type === 'SUPPLIER');
  const receivers = (state.partners || []).filter((p) => p.type === 'RECEIVER');

  function createEmptyLine(type, whId, whName) {
    if (type === 'PN') {
      return {
        id: Format.uid('ln'),
        productId: '',
        sku: '',
        name: '',
        altName: '',
        unit: '',
        qty: 1,
        unitPrice: 0,
        total: 0,
        note: '',
        warehouseId: whId || defaultWhId,
        warehouseName: whName || '',
        locationText: '',
      };
    }
    if (type === 'PX') {
      return { id: Format.uid('ln'), productId: '', qty: 1, unitPrice: 0, manualPrice: false, total: 0, note: '' };
    }
    if (type === 'CK') {
      return { id: Format.uid('ln'), productId: '', qty: 1, unitPrice: 0, total: 0, toLocationText: '', note: '' };
    }
    return {
      id: Format.uid('ln'),
      productId: '',
      systemQty: 0,
      actualQty: 0,
      diffQty: 0,
      unitPrice: 0,
      diffValue: 0,
      note: '',
    };
  }

  let doc;
  let restoredFromTemp = false;
  if (existingDoc) {
    doc = JSON.parse(JSON.stringify(existingDoc));
  } else {
    const sameTypeDocs = (state.documents || []).filter((d) => d.type === docType);
    const tempDraft = !presetLines || presetLines.length === 0 ? readTempDraft(docType) : null;
    if (tempDraft && Array.isArray(tempDraft.lines)) {
      doc = tempDraft;
      const hasWh = (wid) => warehouses.some((w) => w.id === wid);
      if (doc.warehouseId && !hasWh(doc.warehouseId)) doc.warehouseId = defaultWhId;
      if (!doc.warehouseId && !doc.warehouseName) doc.warehouseId = defaultWhId;
      if (doc.fromWarehouseId && !hasWh(doc.fromWarehouseId)) doc.fromWarehouseId = defaultWhId;
      if (doc.toWarehouseId && !hasWh(doc.toWarehouseId)) doc.toWarehouseId = secondWhId;
      if (doc.supplierId && !suppliers.some((s) => s.id === doc.supplierId)) doc.supplierId = '';
      if (doc.receiverId && !receivers.some((r) => r.id === doc.receiverId)) doc.receiverId = '';
      doc.lines = doc.lines.map((ln) => {
        const copy = { ...ln };
        if (copy.warehouseId && !hasWh(copy.warehouseId)) copy.warehouseId = doc.warehouseId;
        if (copy.productId && !productsById[copy.productId]) copy.productId = '';
        return copy;
      });
      const taken = sameTypeDocs.some((d) => d.docNo === doc.docNo && d.status !== 'CANCELLED');
      if (!doc.docNo || taken) {
        doc.docNo = Format.generateDocNo(meta.prefix, doc.docDate || today, sameTypeDocs);
      }
      restoredFromTemp = true;
    } else {
      doc = {
        id: Format.uid('doc'),
        type: docType,
        docNo: Format.generateDocNo(meta.prefix, today, sameTypeDocs),
        docDate: today,
        status: 'DRAFT',
        warehouseId: defaultWhId,
        fromWarehouseId: defaultWhId,
        toWarehouseId: secondWhId,
        supplierId: (suppliers[0] && suppliers[0].id) || '',
        receiverId: (receivers[0] && receivers[0].id) || '',
        reason: 'Dùng nội bộ',
        auditor: (state.settings && state.settings.currentOperator) || '',
        note: '',
        createdBy: (state.settings && state.settings.currentOperator) || '',
        createdAt: new Date().toISOString(),
        lines: Array.isArray(presetLines) && presetLines.length > 0 ? presetLines : [],
      };
    }
    if (doc.lines.length === 0 && docType !== 'KK') {
      doc.lines.push(createEmptyLine(docType, doc.warehouseId, doc.warehouseName));
    }
  }

  let docNoManuallyEdited = !isNew;
  const isLocked = doc.status !== 'DRAFT';

  function persistTemp() {
    if (isNew && !isLocked) saveTempDraft(docType, doc);
  }

  function getAsOfLedger() {
    return Ledger.replayLedger(state, { maxDate: doc.docDate || today });
  }

  function computeModalTotalsHTML() {
    if (docType === 'KK') {
      let plus = 0;
      let minus = 0;
      doc.lines.forEach((ln) => {
        const d = Number(ln.diffQty) || 0;
        if (d > 0) plus += d;
        if (d < 0) minus += Math.abs(d);
      });
      return `Chênh lệch: <strong class="text-success tnum">+${Format.formatQty(plus)} thừa</strong> · <strong class="text-danger tnum">-${Format.formatQty(minus)} thiếu</strong>`;
    }
    const sum = doc.lines.reduce(
      (s, ln) => s + Math.round((Number(ln.qty) || 0) * (Number(ln.unitPrice) || 0)),
      0
    );
    return `Tổng thành tiền: <strong class="voucher-total-val tnum">${Format.formatMoney(sum)} đ</strong> <span class="muted">(${e(Format.numberToVietnameseWords(sum))})</span>`;
  }

  function renderHeaderFormHTML() {
    const whOpts = (selected) =>
      warehouses
        .map((w) => `<option value="${e(w.id)}" ${selected === w.id ? 'selected' : ''}>${e(w.name)}</option>`)
        .join('');
    const reasons = ['Dùng nội bộ', 'Xuất bán', 'Xuất hủy', 'Xuất bảo hành', 'Khác'];
    const reasonOpts = reasons
      .map((r) => `<option value="${e(r)}" ${doc.reason === r ? 'selected' : ''}>${e(r)}</option>`)
      .join('');

    let specificFields = '';
    if (docType === 'PN') {
      const curSupObj = suppliers.find((s) => s.id === doc.supplierId);
      const curSupDisplay = doc.supplierName !== undefined ? doc.supplierName : curSupObj ? curSupObj.name : '';
      const curWhObj = warehouses.find((w) => w.id === doc.warehouseId);
      const curWhDisplay = doc.warehouseName !== undefined ? doc.warehouseName : curWhObj ? curWhObj.name : '';
      specificFields = `
        <div class="field">
          <label class="field-label">Nhà cung cấp</label>
          <input class="input" id="df-supplier-input" value="${e(curSupDisplay)}" placeholder="Chọn hoặc gõ tên NCC mới..." ${isLocked ? 'disabled' : ''} />
        </div>
        <div class="field">
          <label class="field-label">Kho nhập chính *</label>
          <input class="input" id="df-wh-input" value="${e(curWhDisplay)}" placeholder="Chọn kho hoặc gõ tên kho mới..." ${isLocked ? 'disabled' : ''} />
        </div>`;
    } else if (docType === 'PX') {
      const curRecObj = receivers.find((r) => r.id === doc.receiverId);
      const curRecDisplay = doc.receiverName !== undefined ? doc.receiverName : curRecObj ? curRecObj.name : '';
      specificFields = `
        <div class="field">
          <label class="field-label">Kho xuất *</label>
          <select class="select" id="df-wh" ${isLocked ? 'disabled' : ''}>${whOpts(doc.warehouseId)}</select>
        </div>
        <div class="field">
          <label class="field-label">Người / Bộ phận nhận</label>
          <input class="input" id="df-receiver-input" value="${e(curRecDisplay)}" placeholder="Chọn hoặc gõ tên người nhận..." ${isLocked ? 'disabled' : ''} />
        </div>
        <div class="field">
          <label class="field-label">Lý do xuất</label>
          <select class="select" id="df-reason" ${isLocked ? 'disabled' : ''}>${reasonOpts}</select>
        </div>`;
    } else if (docType === 'CK') {
      specificFields = `
        <div class="field">
          <label class="field-label">Kho xuất chuyển đi *</label>
          <select class="select" id="df-from-wh" ${isLocked ? 'disabled' : ''}>${whOpts(doc.fromWarehouseId)}</select>
        </div>
        <div class="field">
          <label class="field-label">Kho nhận chuyển đến *</label>
          <select class="select" id="df-to-wh" ${isLocked ? 'disabled' : ''}>${whOpts(doc.toWarehouseId)}</select>
        </div>`;
    } else if (docType === 'KK') {
      specificFields = `
        <div class="field">
          <label class="field-label">Kho kiểm kê *</label>
          <select class="select" id="df-wh" ${isLocked ? 'disabled' : ''}>${whOpts(doc.warehouseId)}</select>
        </div>
        <div class="field">
          <label class="field-label">Người kiểm kê</label>
          <input class="input" id="df-auditor" value="${e(doc.auditor || '')}" ${isLocked ? 'disabled' : ''} />
        </div>
        ${
          doc.adjustmentDocNo
            ? `
          <div class="field">
            <label class="field-label">Số phiếu điều chỉnh đã sinh</label>
            <input class="input mono fw-700" value="${e(doc.adjustmentDocNo)}" disabled />
          </div>`
            : ''
        }`;
    }

    return `
      ${
        doc.status === 'APPROVED'
          ? `
        <div class="alert-banner alert-info">
          ${Icons.svg('lock', 16)}
          <div><strong>Đã duyệt &amp; khóa sửa.</strong> Muốn điều chỉnh, bấm <strong>Hủy phiếu</strong> để hoàn tồn hoặc tạo phiếu mới.</div>
        </div>`
          : ''
      }
      ${
        doc.status === 'CANCELLED'
          ? `
        <div class="alert-banner alert-danger">
          ${Icons.svg('alert', 16)}
          <div><strong>Phiếu đã hủy:</strong> ${e(doc.cancelReason || '—')} (${Format.formatDateTimeVN(doc.cancelledAt)})</div>
        </div>`
          : ''
      }

      <div class="form-grid-4 mb-md">
        <div class="field">
          <label class="field-label">Số phiếu *</label>
          <input class="input mono fw-700" id="df-docno" value="${e(doc.docNo)}" ${isLocked ? 'disabled' : ''} />
        </div>
        <div class="field">
          <label class="field-label">Ngày chứng từ *</label>
          <input class="input" type="date" id="df-date" value="${e(doc.docDate)}" ${isLocked ? 'disabled' : ''} />
        </div>
        ${specificFields}
        <div class="field ${docType === 'PX' ? 'span-3' : 'span-full'}">
          <label class="field-label">Ghi chú chung</label>
          <input class="input" id="df-note" value="${e(doc.note || '')}" placeholder="Diễn giải nội dung chứng từ..." ${isLocked ? 'disabled' : ''} />
        </div>
      </div>`;
  }

  function renderLinesTableHTML() {
    const asOfLedger = getAsOfLedger();
    const requestedMap = {};
    doc.lines.forEach((ln) => {
      if (ln.productId) requestedMap[ln.productId] = (requestedMap[ln.productId] || 0) + (Number(ln.qty) || 0);
    });

    if (docType === 'PN') {
      return `
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:36px">STT</th>
                <th style="min-width:115px">Mã hàng</th>
                <th style="min-width:140px">Tên kỹ thuật</th>
                <th style="min-width:130px">Tên truyền thống</th>
                <th class="tc" style="width:78px">ĐVT</th>
                <th class="tr" style="width:72px">SL</th>
                <th class="tr" style="width:104px">Đơn giá nhập</th>
                <th class="tr" style="width:100px">Thành tiền</th>
                <th style="min-width:95px">Ghi chú</th>
                <th style="min-width:118px">Kho</th>
                <th style="min-width:90px">Vị trí (Kệ/Hộp)</th>
                ${!isLocked ? '<th class="tc" style="width:36px"></th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${doc.lines
                .map((ln, idx) => {
                  const p = productsById[ln.productId];
                  const tt = Math.round((Number(ln.qty) || 0) * (Number(ln.unitPrice) || 0));
                  const skuVal = p ? p.sku : ln.sku || '';
                  const nameVal = p ? p.name : ln.name || '';
                  const altNameVal = p ? p.altName || '' : ln.altName || '';
                  const unitVal = p ? p.unit : ln.unit || '';
                  const locVal = ln.locationText || (p ? Format.formatLocation(p) : '');
                  const whVal =
                    ln.warehouseName !== undefined && ln.warehouseName !== ''
                      ? ln.warehouseName
                      : (warehouses.find((w) => w.id === (ln.warehouseId || doc.warehouseId)) || {}).name ||
                        doc.warehouseName ||
                        '';
                  return `
                    <tr data-line-idx="${idx}">
                      <td class="tc muted tnum">${idx + 1}</td>
                      <td>
                        <input class="input input-sm mono ln-sku-input" data-idx="${idx}" value="${e(skuVal)}" placeholder="Mã (hoặc bỏ trống)..." ${isLocked ? 'disabled' : ''} />
                      </td>
                      <td>
                        <input class="input input-sm fw-600 ln-name" data-idx="${idx}" value="${e(nameVal)}" placeholder="Tên kỹ thuật..." ${isLocked ? 'disabled' : p ? 'readonly title="Tên theo danh mục"' : ''} />
                      </td>
                      <td>
                        <input class="input input-sm ln-altname" data-idx="${idx}" value="${e(altNameVal)}" placeholder="Tên gọi khác..." ${isLocked ? 'disabled' : p ? 'readonly title="Tên truyền thống theo danh mục"' : ''} />
                      </td>
                      <td>
                        <input class="input input-sm tc ln-unit" data-idx="${idx}" value="${e(unitVal)}" placeholder="ĐVT..." autocomplete="off" ${isLocked ? 'disabled' : p ? 'readonly title="ĐVT theo danh mục"' : ''} />
                      </td>
                      <td>
                        <input class="input input-sm num ln-qty" type="number" min="0" step="any" data-idx="${idx}" value="${ln.qty}" ${isLocked ? 'disabled' : ''} />
                      </td>
                      <td>
                        <input class="input input-sm num ln-price" type="number" min="0" step="any" data-idx="${idx}" value="${ln.unitPrice}" ${isLocked ? 'disabled' : ''} />
                      </td>
                      <td class="tr fw-700 ln-total" data-idx="${idx}">${Format.formatMoney(tt)}</td>
                      <td>
                        <input class="input input-sm ln-note" data-idx="${idx}" value="${e(ln.note || '')}" placeholder="Ghi chú..." ${isLocked ? 'disabled' : ''} />
                      </td>
                      <td>
                        <input class="input input-sm ln-wh-input" data-idx="${idx}" value="${e(whVal)}" placeholder="Chọn hoặc gõ kho mới..." ${isLocked ? 'disabled' : ''} />
                      </td>
                      <td>
                        <input class="input input-sm ln-loc" data-idx="${idx}" value="${e(locVal === '—' ? '' : locVal)}" placeholder="Kệ - Hộp" ${isLocked ? 'disabled' : ''} />
                      </td>
                      ${!isLocked ? `<td class="tc"><button class="btn btn-xs btn-outline-danger ln-del" data-idx="${idx}" title="Xóa dòng">${Icons.svg('x', 13)}</button></td>` : ''}
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>`;
    }

    if (docType === 'PX') {
      return `
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:42px">STT</th>
                <th style="min-width:160px">Mã hàng</th>
                <th style="min-width:170px">Tên kỹ thuật</th>
                <th style="min-width:140px">Tên truyền thống</th>
                <th class="tc" style="width:74px">ĐVT</th>
                <th class="tr" style="width:115px">SL</th>
                <th class="tr" style="width:160px">Đơn giá xuất</th>
                <th class="tr" style="width:130px">Thành tiền</th>
                ${!isLocked ? '<th class="tc" style="width:42px"></th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${doc.lines
                .map((ln, idx) => {
                  const p = productsById[ln.productId];
                  const stockInfo = p
                    ? Ledger.getStockInfo(asOfLedger, doc.warehouseId, p.id)
                    : { qty: 0, avgCost: 0 };
                  const reqTotal = p ? requestedMap[p.id] || 0 : 0;
                  const overStock = !isLocked && p && reqTotal > stockInfo.qty + 1e-6;
                  const tt = Math.round((Number(ln.qty) || 0) * (Number(ln.unitPrice) || 0));
                  return `
                    <tr data-line-idx="${idx}" class="${overStock ? 'row-danger' : ''}">
                      <td class="tc muted tnum">${idx + 1}</td>
                      <td>
                        <input class="input input-sm mono ln-sku-input" data-idx="${idx}" value="${e(p ? p.sku : '')}" placeholder="Gõ mã/tên..." ${isLocked ? 'disabled' : ''} />
                        ${p ? `<div class="line-stock-hint ${stockInfo.qty <= 0 ? 'text-danger' : 'text-brand'}">Tồn: <strong class="tnum">${Format.formatQty(stockInfo.qty)}</strong> · BQGQ: <span class="tnum">${Format.formatMoney(stockInfo.avgCost)}</span></div>` : ''}
                      </td>
                      <td>
                        <div class="fw-600">${e(p ? p.name : '— Chọn mã hàng —')}</div>
                      </td>
                      <td>
                        <div>${p && p.altName ? e(p.altName) : '<span class="muted">—</span>'}</div>
                      </td>
                      <td class="tc">${e(p ? p.unit : '—')}</td>
                      <td>
                        <input class="input input-sm num ln-qty ${overStock ? 'input-error' : ''}" type="number" min="0" step="any" data-idx="${idx}" value="${ln.qty}" ${isLocked ? 'disabled' : ''} />
                        <div class="ln-stock-err" data-idx="${idx}">
                          ${overStock ? `Vượt tồn (${Format.formatQty(stockInfo.qty)})` : ''}
                        </div>
                      </td>
                      <td>
                        <input class="input input-sm num ln-price" type="number" min="0" step="any" data-idx="${idx}" value="${ln.unitPrice}" ${isLocked || !ln.manualPrice ? 'disabled' : ''} />
                        ${
                          !isLocked
                            ? `
                          <label class="manual-price-toggle">
                            <input type="checkbox" class="ln-manual-price" data-idx="${idx}" ${ln.manualPrice ? 'checked' : ''} />
                            <span>${ln.manualPrice ? 'Đang sửa tay' : 'Sửa giá tay'}</span>
                          </label>`
                            : ''
                        }
                      </td>
                      <td class="tr fw-700 ln-total" data-idx="${idx}">${Format.formatMoney(tt)}</td>
                      ${!isLocked ? `<td class="tc"><button class="btn btn-xs btn-outline-danger ln-del" data-idx="${idx}" title="Xóa dòng">${Icons.svg('x', 13)}</button></td>` : ''}
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>`;
    }

    if (docType === 'CK') {
      return `
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:42px">STT</th>
                <th style="min-width:170px">Mã hàng</th>
                <th>Tên hàng</th>
                <th class="tc" style="width:70px">ĐVT</th>
                <th class="tr" style="width:120px">SL chuyển</th>
                <th class="tr" style="width:120px">Đơn giá BQGQ</th>
                <th class="tr" style="width:125px">Thành tiền</th>
                <th>Ghi chú / Vị trí mới</th>
                ${!isLocked ? '<th class="tc" style="width:42px"></th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${doc.lines
                .map((ln, idx) => {
                  const p = productsById[ln.productId];
                  const stockInfo = p
                    ? Ledger.getStockInfo(asOfLedger, doc.fromWarehouseId, p.id)
                    : { qty: 0, avgCost: 0 };
                  const reqTotal = p ? requestedMap[p.id] || 0 : 0;
                  const overStock = !isLocked && p && reqTotal > stockInfo.qty + 1e-6;
                  const tt = Math.round((Number(ln.qty) || 0) * (Number(ln.unitPrice) || 0));
                  return `
                    <tr data-line-idx="${idx}" class="${overStock ? 'row-danger' : ''}">
                      <td class="tc muted tnum">${idx + 1}</td>
                      <td>
                        <input class="input input-sm mono ln-sku-input" data-idx="${idx}" value="${e(p ? p.sku : '')}" placeholder="Gõ mã/tên hàng..." ${isLocked ? 'disabled' : ''} />
                        ${p ? `<div class="line-stock-hint text-brand">Tồn kho xuất: <strong class="tnum">${Format.formatQty(stockInfo.qty)}</strong></div>` : ''}
                      </td>
                      <td>
                        <div class="fw-600">${e(p ? p.name : '— Chọn mã hàng —')}</div>
                        ${p && p.altName ? `<div class="muted text-2xs">${e(p.altName)}</div>` : ''}
                      </td>
                      <td class="tc">${e(p ? p.unit : '—')}</td>
                      <td>
                        <input class="input input-sm num ln-qty ${overStock ? 'input-error' : ''}" type="number" min="0" step="any" data-idx="${idx}" value="${ln.qty}" ${isLocked ? 'disabled' : ''} />
                        <div class="ln-stock-err" data-idx="${idx}">
                          ${overStock ? `Vượt tồn (${Format.formatQty(stockInfo.qty)})` : ''}
                        </div>
                      </td>
                      <td class="tr">${Format.formatMoney(ln.unitPrice)}</td>
                      <td class="tr fw-700 ln-total" data-idx="${idx}">${Format.formatMoney(tt)}</td>
                      <td><input class="input input-sm ln-note" data-idx="${idx}" value="${e(ln.note || '')}" placeholder="Ghi chú..." ${isLocked ? 'disabled' : ''} /></td>
                      ${!isLocked ? `<td class="tc"><button class="btn btn-xs btn-outline-danger ln-del" data-idx="${idx}">${Icons.svg('x', 13)}</button></td>` : ''}
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>`;
    }

    return `
      <div class="table-wrap">
        <table class="erp-table">
          <thead>
            <tr>
              <th class="tc" style="width:42px">STT</th>
              <th style="min-width:160px">Mã hàng</th>
              <th>Tên hàng</th>
              <th class="tc" style="width:70px">ĐVT</th>
              <th class="tr" style="width:105px">Tồn phần mềm</th>
              <th class="tr" style="width:115px">SL thực đếm</th>
              <th class="tr" style="width:100px">Chênh lệch</th>
              <th class="tr" style="width:115px">Đơn giá</th>
              <th>Ghi chú kiểm kê</th>
              ${!isLocked ? '<th class="tc" style="width:42px"></th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${
              doc.lines.length === 0
                ? '<tr><td colspan="10" class="tc muted empty-cell">Bấm <strong>"Nạp danh sách hàng hóa tại kho"</strong> hoặc <strong>"+ Thêm dòng"</strong> để bắt đầu kiểm kê.</td></tr>'
                : doc.lines
                    .map((ln, idx) => {
                      const p = productsById[ln.productId];
                      const diff = Number(ln.diffQty) || 0;
                      const diffClass = diff > 0 ? 'text-success' : diff < 0 ? 'text-danger' : 'muted';
                      return `
                  <tr data-line-idx="${idx}">
                    <td class="tc muted tnum">${idx + 1}</td>
                    <td>
                      <input class="input input-sm mono ln-sku-input" data-idx="${idx}" value="${e(p ? p.sku : '')}" placeholder="Gõ mã/tên hàng..." ${isLocked ? 'disabled' : ''} />
                    </td>
                    <td>
                      <div class="fw-600">${e(p ? p.name : '— Chọn mã hàng —')}</div>
                      ${p && p.altName ? `<div class="muted text-2xs">${e(p.altName)}</div>` : ''}
                    </td>
                    <td class="tc">${e(p ? p.unit : '—')}</td>
                    <td class="tr fw-600">${Format.formatQty(ln.systemQty)}</td>
                    <td>
                      <input class="input input-sm num ln-actual" type="number" min="0" step="any" data-idx="${idx}" value="${ln.actualQty}" ${isLocked ? 'disabled' : ''} />
                    </td>
                    <td class="tr fw-700 ln-diff ${diffClass}" data-idx="${idx}">
                      ${diff > 0 ? '+' : ''}${Format.formatQty(diff)}
                    </td>
                    <td>
                      <input class="input input-sm num ln-price" type="number" min="0" step="any" data-idx="${idx}" value="${ln.unitPrice}" ${isLocked ? 'disabled' : ''} />
                    </td>
                    <td><input class="input input-sm ln-note" data-idx="${idx}" value="${e(ln.note || '')}" placeholder="Nguyên nhân lệch..." ${isLocked ? 'disabled' : ''} /></td>
                    ${!isLocked ? `<td class="tc"><button class="btn btn-xs btn-outline-danger ln-del" data-idx="${idx}">${Icons.svg('x', 13)}</button></td>` : ''}
                  </tr>`;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>`;
  }

  function refreshFooterSummary(body) {
    const box = body.querySelector('#doc-totals-bar');
    if (box) box.innerHTML = computeModalTotalsHTML();
  }

  function bindModalBody(body, footer) {
    const dfDocNo = body.querySelector('#df-docno');
    const dfDate = body.querySelector('#df-date');
    const dfNote = body.querySelector('#df-note');
    const dfWh = body.querySelector('#df-wh');
    const dfWhInput = body.querySelector('#df-wh-input');
    const dfSupInput = body.querySelector('#df-supplier-input');
    const dfRecInput = body.querySelector('#df-receiver-input');
    const dfReason = body.querySelector('#df-reason');
    const dfFromWh = body.querySelector('#df-from-wh');
    const dfToWh = body.querySelector('#df-to-wh');
    const dfAuditor = body.querySelector('#df-auditor');

    if (dfDocNo) {
      dfDocNo.oninput = () => {
        doc.docNo = dfDocNo.value.trim();
        docNoManuallyEdited = true;
        persistTemp();
      };
    }
    if (dfNote) {
      dfNote.oninput = () => {
        doc.note = dfNote.value;
        persistTemp();
      };
    }
    if (dfReason) {
      dfReason.onchange = () => {
        doc.reason = dfReason.value;
        persistTemp();
      };
    }
    if (dfAuditor) {
      dfAuditor.oninput = () => {
        doc.auditor = dfAuditor.value;
        persistTemp();
      };
    }

    if (dfDate) {
      dfDate.onchange = () => {
        doc.docDate = dfDate.value;
        if (!docNoManuallyEdited) {
          const sameType = (state.documents || []).filter((d) => d.type === docType);
          doc.docNo = Format.generateDocNo(meta.prefix, doc.docDate, sameType);
          if (dfDocNo) dfDocNo.value = doc.docNo;
        }
        recalcDraftLineCostsAndRender();
        persistTemp();
      };
    }

    function getWhComboItems() {
      const items = warehouses.map((w) => ({ id: w.id, label: w.name, sub: w.code }));
      const extraNames = {};
      if (doc.warehouseName && !doc.warehouseId) extraNames[doc.warehouseName.trim()] = true;
      doc.lines.forEach((ln) => {
        if (ln.warehouseName && !ln.warehouseId) extraNames[ln.warehouseName.trim()] = true;
      });
      Object.keys(extraNames).forEach((nm) => {
        if (!nm) return;
        const exists = items.some((it) => Format.normalizeText(it.label) === Format.normalizeText(nm));
        if (!exists) items.push({ id: '', label: nm, sub: 'Kho mới' });
      });
      return items;
    }

    function applyHeaderWhText(rawText) {
      const prevWhId = doc.warehouseId;
      const prevWhName =
        doc.warehouseName || (warehouses.find((w) => w.id === prevWhId) || {}).name || '';
      const clean = String(rawText || '').trim();
      const norm = Format.normalizeText(clean);
      const match = clean
        ? warehouses.find(
            (w) => Format.normalizeText(w.name) === norm || Format.normalizeText(w.code) === norm
          )
        : null;
      if (match) {
        doc.warehouseId = match.id;
        doc.warehouseName = match.name;
      } else {
        doc.warehouseId = '';
        doc.warehouseName = clean;
      }
      if (docType === 'PN') {
        doc.lines.forEach((ln, idx) => {
          const lnCurName =
            ln.warehouseName || (warehouses.find((w) => w.id === ln.warehouseId) || {}).name || '';
          const followedHeader =
            (!ln.warehouseId && !ln.warehouseName) ||
            (prevWhId && ln.warehouseId === prevWhId) ||
            (prevWhName && Format.normalizeText(lnCurName) === Format.normalizeText(prevWhName));
          if (followedHeader) {
            ln.warehouseId = doc.warehouseId;
            ln.warehouseName = doc.warehouseName;
            const lnInp = body.querySelector(`.ln-wh-input[data-idx="${idx}"]`);
            if (lnInp) lnInp.value = doc.warehouseName || '';
          }
        });
      }
      persistTemp();
    }

    if (dfWhInput && !isLocked) {
      dfWhInput.oninput = () => applyHeaderWhText(dfWhInput.value);
      UI.attachQuickCombobox(
        dfWhInput,
        getWhComboItems,
        (chosen) => {
          dfWhInput.value = chosen.label;
          applyHeaderWhText(chosen.label);
        },
        { newHintPrefix: 'Tự lưu kho mới' }
      );
    }

    if (dfSupInput && !isLocked) {
      const getSupItems = () => suppliers.map((s) => ({ id: s.id, label: s.name, sub: s.code }));
      const applySupText = (rawText) => {
        const clean = String(rawText || '').trim();
        const norm = Format.normalizeText(clean);
        const match = clean
          ? suppliers.find(
              (s) => Format.normalizeText(s.name) === norm || Format.normalizeText(s.code) === norm
            )
          : null;
        if (match) {
          doc.supplierId = match.id;
          doc.supplierName = match.name;
        } else {
          doc.supplierId = '';
          doc.supplierName = clean;
        }
        persistTemp();
      };
      dfSupInput.oninput = () => applySupText(dfSupInput.value);
      UI.attachQuickCombobox(
        dfSupInput,
        getSupItems,
        (chosen) => {
          dfSupInput.value = chosen.label;
          applySupText(chosen.label);
        },
        { newHintPrefix: 'Tự lưu NCC mới' }
      );
    }

    if (dfRecInput && !isLocked) {
      const getRecItems = () => receivers.map((r) => ({ id: r.id, label: r.name, sub: r.code }));
      const applyRecText = (rawText) => {
        const clean = String(rawText || '').trim();
        const norm = Format.normalizeText(clean);
        const match = clean
          ? receivers.find(
              (r) => Format.normalizeText(r.name) === norm || Format.normalizeText(r.code) === norm
            )
          : null;
        if (match) {
          doc.receiverId = match.id;
          doc.receiverName = match.name;
        } else {
          doc.receiverId = '';
          doc.receiverName = clean;
        }
        persistTemp();
      };
      dfRecInput.oninput = () => applyRecText(dfRecInput.value);
      UI.attachQuickCombobox(
        dfRecInput,
        getRecItems,
        (chosen) => {
          dfRecInput.value = chosen.label;
          applyRecText(chosen.label);
        },
        { newHintPrefix: 'Tự lưu người nhận mới' }
      );
    }

    if (dfWh) {
      dfWh.onchange = () => {
        const oldWh = doc.warehouseId;
        doc.warehouseId = dfWh.value;
        if (docType === 'PN') {
          doc.lines.forEach((ln) => {
            if (!ln.warehouseId || ln.warehouseId === oldWh) ln.warehouseId = doc.warehouseId;
          });
        }
        recalcDraftLineCostsAndRender();
        persistTemp();
      };
    }

    if (dfFromWh) {
      dfFromWh.onchange = () => {
        doc.fromWarehouseId = dfFromWh.value;
        recalcDraftLineCostsAndRender();
        persistTemp();
      };
    }
    if (dfToWh) {
      dfToWh.onchange = () => {
        doc.toWarehouseId = dfToWh.value;
        persistTemp();
      };
    }

    function recalcDraftLineCostsAndRender() {
      const asOf = getAsOfLedger();
      doc.lines.forEach((ln) => {
        if (!ln.productId) return;
        if (docType === 'PX' && !ln.manualPrice) {
          const info = Ledger.getStockInfo(asOf, doc.warehouseId, ln.productId);
          ln.unitPrice = info.avgCost;
          ln.total = Math.round((Number(ln.qty) || 0) * ln.unitPrice);
        } else if (docType === 'CK') {
          const info = Ledger.getStockInfo(asOf, doc.fromWarehouseId, ln.productId);
          ln.unitPrice = info.avgCost;
          ln.total = Math.round((Number(ln.qty) || 0) * ln.unitPrice);
        } else if (docType === 'KK') {
          const info = Ledger.getStockInfo(asOf, doc.warehouseId, ln.productId);
          const p = productsById[ln.productId];
          ln.systemQty = info.qty;
          ln.diffQty = Math.round(((Number(ln.actualQty) || 0) - ln.systemQty) * 1000) / 1000;
          ln.unitPrice = info.avgCost > 0 ? info.avgCost : (p && p.refImportPrice) || 0;
          ln.diffValue = Math.round(ln.diffQty * ln.unitPrice);
        }
      });
      redrawLinesOnly();
    }

    function redrawLinesOnly(focusLineIdx, focusSelector) {
      const holder = body.querySelector('#doc-lines-holder');
      if (!holder) return;
      holder.innerHTML = renderLinesTableHTML();
      bindLineEvents(holder);
      refreshFooterSummary(body);
      persistTemp();
      if (focusLineIdx !== undefined && focusSelector) {
        const target = holder.querySelector(`tr[data-line-idx="${focusLineIdx}"] ${focusSelector}`);
        if (target) {
          target.focus();
          if (typeof target.select === 'function') target.select();
        }
      }
    }

    function applyProductToLine(idx, chosen) {
      const ln = doc.lines[idx];
      ln.productId = chosen.id;
      ln.sku = chosen.sku;
      ln.name = chosen.name;
      ln.altName = chosen.altName || '';
      ln.unit = chosen.unit;
      if (docType === 'PN') {
        if (doc.warehouseName && !doc.warehouseId) {
          ln.warehouseId = '';
          ln.warehouseName = doc.warehouseName;
        } else if (!ln.warehouseName || ln.warehouseId) {
          ln.warehouseId = doc.warehouseId || chosen.defaultWarehouseId || defaultWhId;
          ln.warehouseName = '';
        }
        ln.locationText = Format.formatLocation(chosen);
        ln.unitPrice = Number(chosen.refImportPrice) || 0;
        ln.total = Math.round((Number(ln.qty) || 0) * ln.unitPrice);
      } else if (docType === 'PX') {
        const st = Ledger.getStockInfo(getAsOfLedger(), doc.warehouseId, chosen.id);
        if (!ln.manualPrice) ln.unitPrice = st.avgCost;
        ln.total = Math.round((Number(ln.qty) || 0) * (Number(ln.unitPrice) || 0));
      } else if (docType === 'CK') {
        const st = Ledger.getStockInfo(getAsOfLedger(), doc.fromWarehouseId, chosen.id);
        ln.unitPrice = st.avgCost;
        ln.total = Math.round((Number(ln.qty) || 0) * ln.unitPrice);
      } else if (docType === 'KK') {
        const st = Ledger.getStockInfo(getAsOfLedger(), doc.warehouseId, chosen.id);
        ln.systemQty = st.qty;
        ln.actualQty = st.qty;
        ln.diffQty = 0;
        ln.unitPrice = st.avgCost > 0 ? st.avgCost : Number(chosen.refImportPrice) || 0;
        ln.diffValue = 0;
      }
    }

    function bindLineEvents(holder) {
      const asOf = getAsOfLedger();

      const skuSortFn =
        docType === 'PX' || docType === 'CK'
          ? (a, b) => {
              const checkWh = docType === 'PX' ? doc.warehouseId : doc.fromWarehouseId;
              const qa = Ledger.getStockInfo(asOf, checkWh, a.id).qty;
              const qb = Ledger.getStockInfo(asOf, checkWh, b.id).qty;
              if (qb > 0 !== qa > 0) return qb > 0 ? 1 : -1;
              return qb - qa;
            }
          : null;

      holder.querySelectorAll('.ln-sku-input').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        UI.attachSkuCombobox(
          inp,
          state.products || [],
          (prod) => {
            if (docType === 'PX' || docType === 'KK') {
              const st = Ledger.getStockInfo(asOf, doc.warehouseId, prod.id);
              return `Tồn: ${Format.formatQty(st.qty)} ${prod.unit} | BQGQ: ${Format.formatMoney(st.avgCost)}đ`;
            }
            if (docType === 'CK') {
              const st = Ledger.getStockInfo(asOf, doc.fromWarehouseId, prod.id);
              return `Tồn kho xuất: ${Format.formatQty(st.qty)} ${prod.unit}`;
            }
            return `Đơn giá TK: ${Format.formatMoney(prod.refImportPrice || 0)}đ`;
          },
          (chosen) => {
            applyProductToLine(idx, chosen);
            redrawLinesOnly(idx, docType === 'KK' ? '.ln-actual' : '.ln-qty');
          },
          {
            allowCustom: docType === 'PN',
            sortFn: skuSortFn,
            onCustomEnter() {
              const nameInp = holder.querySelector(`tr[data-line-idx="${idx}"] .ln-name`);
              if (nameInp) nameInp.focus();
            },
          }
        );

        if (docType === 'PN') {
          inp.addEventListener('input', () => {
            const ln = doc.lines[idx];
            const val = inp.value.trim();
            const matched = val
              ? (state.products || []).find(
                  (p) => String(p.sku || '').trim().toUpperCase() === val.toUpperCase()
                )
              : null;
            if (matched && ln.productId !== matched.id) {
              applyProductToLine(idx, matched);
              const row = holder.querySelector(`tr[data-line-idx="${idx}"]`);
              if (row) {
                const nameEl = row.querySelector('.ln-name');
                const altEl = row.querySelector('.ln-altname');
                const unitEl = row.querySelector('.ln-unit');
                const priceEl = row.querySelector('.ln-price');
                const locEl = row.querySelector('.ln-loc');
                if (nameEl) {
                  nameEl.value = matched.name;
                  nameEl.readOnly = true;
                }
                if (altEl) {
                  altEl.value = matched.altName || '';
                  altEl.readOnly = true;
                }
                if (unitEl) {
                  unitEl.value = matched.unit;
                  unitEl.readOnly = true;
                }
                if (priceEl) priceEl.value = ln.unitPrice;
                if (locEl && !locEl.value) locEl.value = ln.locationText === '—' ? '' : ln.locationText;
                const ttCell = holder.querySelector(`.ln-total[data-idx="${idx}"]`);
                if (ttCell) ttCell.textContent = Format.formatMoney(ln.total);
              }
              refreshFooterSummary(body);
            } else if (!matched) {
              if (ln.productId) {
                ln.productId = '';
                const row = holder.querySelector(`tr[data-line-idx="${idx}"]`);
                if (row) {
                  const nameEl = row.querySelector('.ln-name');
                  const altEl = row.querySelector('.ln-altname');
                  const unitEl = row.querySelector('.ln-unit');
                  if (nameEl) {
                    nameEl.readOnly = false;
                    nameEl.value = '';
                    ln.name = '';
                  }
                  if (altEl) {
                    altEl.readOnly = false;
                    altEl.value = '';
                    ln.altName = '';
                  }
                  if (unitEl) {
                    unitEl.readOnly = false;
                    unitEl.value = '';
                    ln.unit = '';
                  }
                }
              }
              ln.sku = inp.value;
            }
            persistTemp();
          });
        } else {
          inp.addEventListener('input', () => {
            const ln = doc.lines[idx];
            const val = inp.value.trim();
            const norm = Format.normalizeText(val);
            const matched = val
              ? (state.products || []).find(
                  (p) =>
                    String(p.sku || '').trim().toUpperCase() === val.toUpperCase() ||
                    Format.normalizeText(p.name) === norm ||
                    (p.altName && Format.normalizeText(p.altName) === norm)
                )
              : null;
            if (matched && ln.productId !== matched.id) {
              applyProductToLine(idx, matched);
              redrawLinesOnly(idx, docType === 'KK' ? '.ln-actual' : '.ln-qty');
            } else if (!matched && ln.productId) {
              ln.productId = '';
              persistTemp();
            }
          });
        }
      });

      holder.querySelectorAll('.ln-name').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        inp.oninput = () => {
          doc.lines[idx].name = inp.value;
          persistTemp();
        };
      });

      holder.querySelectorAll('.ln-altname').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        inp.oninput = () => {
          doc.lines[idx].altName = inp.value;
          persistTemp();
        };
      });

      function getUnitComboItems() {
        const lineUnits = doc.lines.map((l) => l.unit);
        return Format.getUnitSuggestions(state, lineUnits).map((u) => ({ id: u, label: u, sub: '' }));
      }

      holder.querySelectorAll('.ln-unit').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        inp.oninput = () => {
          doc.lines[idx].unit = inp.value;
          persistTemp();
        };
        if (!isLocked) {
          UI.attachQuickCombobox(
            inp,
            getUnitComboItems,
            (chosen) => {
              inp.value = chosen.label;
              doc.lines[idx].unit = chosen.label;
              persistTemp();
            },
            {
              newHintPrefix: 'Dùng ĐVT mới',
              selectOnFocus: true,
              hideWhenEmpty: true,
              minWidth: 160,
              onEnter() {
                const qtyInp = holder.querySelector(`tr[data-line-idx="${idx}"] .ln-qty`);
                if (qtyInp) {
                  qtyInp.focus();
                  qtyInp.select();
                }
              },
            }
          );
        }
      });

      holder.querySelectorAll('.ln-qty').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        inp.onfocus = () => {
          if (typeof inp.select === 'function') inp.select();
        };
        inp.oninput = () => {
          const ln = doc.lines[idx];
          ln.qty = Math.max(0, Number(inp.value) || 0);
          ln.total = Math.round(ln.qty * (Number(ln.unitPrice) || 0));
          const ttCell = holder.querySelector(`.ln-total[data-idx="${idx}"]`);
          if (ttCell) ttCell.textContent = Format.formatMoney(ln.total);

          if ((docType === 'PX' || docType === 'CK') && ln.productId) {
            const checkWh = docType === 'PX' ? doc.warehouseId : doc.fromWarehouseId;
            const st = Ledger.getStockInfo(asOf, checkWh, ln.productId);
            const totalReq = doc.lines
              .filter((x) => x.productId === ln.productId)
              .reduce((s, x) => s + (Number(x.qty) || 0), 0);
            const over = totalReq > st.qty + 1e-6;
            doc.lines.forEach((otherLn, oIdx) => {
              if (otherLn.productId !== ln.productId) return;
              const oInp = holder.querySelector(`.ln-qty[data-idx="${oIdx}"]`);
              if (oInp) oInp.classList.toggle('input-error', over);
              const rowEl = holder.querySelector(`tr[data-line-idx="${oIdx}"]`);
              if (rowEl) rowEl.classList.toggle('row-danger', over);
              const errEl = holder.querySelector(`.ln-stock-err[data-idx="${oIdx}"]`);
              if (errEl) errEl.textContent = over ? `Vượt tồn (${Format.formatQty(st.qty)})` : '';
            });
          }
          refreshFooterSummary(body);
          persistTemp();
        };
        inp.onkeydown = (ev) => {
          if (ev.key !== 'Enter') return;
          ev.preventDefault();
          const priceInp = holder.querySelector(`tr[data-line-idx="${idx}"] .ln-price:not(:disabled)`);
          if (priceInp) {
            priceInp.focus();
            priceInp.select();
          } else if (idx === doc.lines.length - 1) {
            doc.lines.push(createEmptyLine(docType, doc.warehouseId, doc.warehouseName));
            redrawLinesOnly(doc.lines.length - 1, '.ln-sku-input');
          } else {
            const nextSku = holder.querySelector(`tr[data-line-idx="${idx + 1}"] .ln-sku-input`);
            if (nextSku) nextSku.focus();
          }
        };
      });

      holder.querySelectorAll('.ln-price').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        inp.onfocus = () => {
          if (typeof inp.select === 'function') inp.select();
        };
        inp.oninput = () => {
          const ln = doc.lines[idx];
          ln.unitPrice = Math.max(0, Math.round(Number(inp.value) || 0));
          if (docType === 'KK') {
            ln.diffValue = Math.round((Number(ln.diffQty) || 0) * ln.unitPrice);
          } else {
            ln.total = Math.round((Number(ln.qty) || 0) * ln.unitPrice);
            const ttCell = holder.querySelector(`.ln-total[data-idx="${idx}"]`);
            if (ttCell) ttCell.textContent = Format.formatMoney(ln.total);
          }
          refreshFooterSummary(body);
          persistTemp();
        };
        inp.onkeydown = (ev) => {
          if (ev.key !== 'Enter') return;
          ev.preventDefault();
          if (idx === doc.lines.length - 1) {
            doc.lines.push(createEmptyLine(docType, doc.warehouseId, doc.warehouseName));
            redrawLinesOnly(doc.lines.length - 1, '.ln-sku-input');
          } else {
            const nextSku = holder.querySelector(`tr[data-line-idx="${idx + 1}"] .ln-sku-input`);
            if (nextSku) nextSku.focus();
          }
        };
      });

      holder.querySelectorAll('.ln-manual-price').forEach((cb) => {
        const idx = parseInt(cb.getAttribute('data-idx'), 10);
        cb.onchange = () => {
          const ln = doc.lines[idx];
          ln.manualPrice = cb.checked;
          if (!ln.manualPrice && ln.productId) {
            const st = Ledger.getStockInfo(asOf, doc.warehouseId, ln.productId);
            ln.unitPrice = st.avgCost;
            ln.total = Math.round((Number(ln.qty) || 0) * ln.unitPrice);
          }
          redrawLinesOnly(idx, '.ln-price');
        };
      });

      holder.querySelectorAll('.ln-actual').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        inp.oninput = () => {
          const ln = doc.lines[idx];
          ln.actualQty = Math.max(0, Number(inp.value) || 0);
          ln.diffQty = Math.round((ln.actualQty - (Number(ln.systemQty) || 0)) * 1000) / 1000;
          ln.diffValue = Math.round(ln.diffQty * (Number(ln.unitPrice) || 0));
          const diffEl = holder.querySelector(`.ln-diff[data-idx="${idx}"]`);
          if (diffEl) {
            diffEl.textContent = `${ln.diffQty > 0 ? '+' : ''}${Format.formatQty(ln.diffQty)}`;
            diffEl.className = `tr fw-700 ln-diff ${
              ln.diffQty > 0 ? 'text-success' : ln.diffQty < 0 ? 'text-danger' : 'muted'
            }`;
          }
          refreshFooterSummary(body);
          persistTemp();
        };
      });

      holder.querySelectorAll('.ln-note').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        inp.oninput = () => {
          doc.lines[idx].note = inp.value;
          persistTemp();
        };
      });

      holder.querySelectorAll('.ln-wh-input').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        const applyLineWh = (rawText) => {
          const clean = String(rawText || '').trim();
          const norm = Format.normalizeText(clean);
          const match = clean
            ? warehouses.find(
                (w) => Format.normalizeText(w.name) === norm || Format.normalizeText(w.code) === norm
              )
            : null;
          if (match) {
            doc.lines[idx].warehouseId = match.id;
            doc.lines[idx].warehouseName = match.name;
          } else {
            doc.lines[idx].warehouseId = '';
            doc.lines[idx].warehouseName = clean;
          }
          persistTemp();
        };
        inp.oninput = () => applyLineWh(inp.value);
        if (!isLocked) {
          UI.attachQuickCombobox(
            inp,
            getWhComboItems,
            (chosen) => {
              inp.value = chosen.label;
              applyLineWh(chosen.label);
            },
            { newHintPrefix: 'Tự lưu kho mới' }
          );
        }
      });

      holder.querySelectorAll('.ln-loc').forEach((inp) => {
        const idx = parseInt(inp.getAttribute('data-idx'), 10);
        inp.oninput = () => {
          doc.lines[idx].locationText = inp.value;
          persistTemp();
        };
      });

      holder.querySelectorAll('.ln-del').forEach((btn) => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        btn.onclick = () => {
          doc.lines.splice(idx, 1);
          redrawLinesOnly();
        };
      });
    }

    const initialHolder = body.querySelector('#doc-lines-holder');
    if (initialHolder) bindLineEvents(initialHolder);

    const addLineBtn = body.querySelector('#btn-add-line');
    if (addLineBtn) {
      addLineBtn.onclick = () => {
        doc.lines.push(createEmptyLine(docType, doc.warehouseId, doc.warehouseName));
        redrawLinesOnly(doc.lines.length - 1, '.ln-sku-input');
      };
    }

    const loadStockBtn = body.querySelector('#btn-kk-load-wh');
    if (loadStockBtn) {
      loadStockBtn.onclick = () => {
        const asOf = getAsOfLedger();
        const existingPids = {};
        doc.lines.forEach((l) => {
          if (l.productId) existingPids[l.productId] = true;
        });
        let addedCount = 0;
        (state.products || []).forEach((p) => {
          if (existingPids[p.id]) return;
          const st = Ledger.getStockInfo(asOf, doc.warehouseId, p.id);
          if (st.qty > 0 || p.defaultWarehouseId === doc.warehouseId) {
            doc.lines.push({
              id: Format.uid('ln'),
              productId: p.id,
              systemQty: st.qty,
              actualQty: st.qty,
              diffQty: 0,
              unitPrice: st.avgCost > 0 ? st.avgCost : Number(p.refImportPrice) || 0,
              diffValue: 0,
              note: '',
            });
            addedCount++;
          }
        });
        if (addedCount === 0) {
          UI.toast('Đã nạp đầy đủ các mặt hàng thuộc kho này.', 'info');
        } else {
          redrawLinesOnly();
        }
      };
    }

    const closeBtn = footer.querySelector('#dm-close');
    if (closeBtn) closeBtn.onclick = UI.closeModal;

    const printBtn = footer.querySelector('#dm-print');
    if (printBtn) {
      printBtn.onclick = () => {
        UI.openPrintModal(doc, state, (newSize) => {
          ctx.mutateState(
            (draft) => {
              draft.settings.paperSize = newSize;
            },
            null,
            true
          );
        });
      };
    }

    const cancelApprovedBtn = footer.querySelector('#dm-cancel-approved');
    if (cancelApprovedBtn) {
      cancelApprovedBtn.onclick = () => handleCancelApprovedDoc(ctx, existingDoc || doc);
    }

    const cloneBtn = footer.querySelector('#dm-clone-draft');
    if (cloneBtn) {
      cloneBtn.onclick = () => {
        const clonedLines = (doc.lines || []).map((ln) => ({ ...ln, id: Format.uid('ln') }));
        UI.closeModal();
        openDocumentModal(ctx, docType, null, clonedLines);
      };
    }

    const resetTempBtn = body.querySelector('#btn-reset-temp-draft');
    if (resetTempBtn) {
      resetTempBtn.onclick = () => {
        clearTempDraft(docType);
        UI.closeModal();
        openDocumentModal(ctx, docType, null, []);
      };
    }

    function collectPreparedData(requireApprovalValidation) {
      let cleanLines;
      if (docType === 'PN') {
        cleanLines = [];
        for (let i = 0; i < doc.lines.length; i++) {
          const ln = doc.lines[i];
          const hasSku = Boolean(ln.sku && ln.sku.trim());
          const hasName = Boolean((ln.name && ln.name.trim()) || (ln.altName && ln.altName.trim()));
          if (!ln.productId && !hasSku && !hasName) continue;
          if (!ln.productId && hasSku && !hasName) {
            UI.toast(`Dòng ${i + 1}: Vui lòng nhập Tên hàng cho mã mới "${ln.sku}".`, 'warning');
            return null;
          }
          cleanLines.push(ln);
        }
      } else {
        cleanLines = doc.lines.filter((ln) => Boolean(ln.productId));
      }

      if (cleanLines.length === 0) {
        UI.toast('Vui lòng nhập ít nhất 1 mặt hàng.', 'warning');
        return null;
      }

      const simState = JSON.parse(JSON.stringify(state));
      let createdNames = [];
      let createdWarehouses = [];
      let createdSuppliers = [];
      let createdReceivers = [];
      let candidate = { ...doc, lines: cleanLines };

      if (docType === 'PN') {
        if (!doc.warehouseId && !(doc.warehouseName && doc.warehouseName.trim())) {
          UI.toast('Vui lòng chọn hoặc gõ tên Kho nhập chính.', 'warning');
          return null;
        }
        const mat = materializePNEntities(simState, doc, cleanLines);
        candidate = mat.doc;
        createdNames = mat.createdNames;
        createdWarehouses = mat.createdWarehouses;
        createdSuppliers = mat.createdSuppliers;
      } else if (docType === 'PX') {
        const matPx = materializePXEntities(simState, candidate);
        candidate = matPx.doc;
        createdReceivers = matPx.createdReceivers;
      }

      if (requireApprovalValidation) {
        const check = Ledger.validateDocumentMutation(simState, candidate, 'APPROVED');
        if (!check.ok) {
          UI.toast(check.error, 'error');
          return null;
        }
      }

      return {
        simState,
        candidate,
        createdNames,
        createdWarehouses,
        createdSuppliers,
        createdReceivers,
      };
    }

    function buildAutoSavedSuffix(prep) {
      const parts = [];
      if (prep.createdWarehouses.length > 0) {
        parts.push(`${prep.createdWarehouses.length} kho mới (${prep.createdWarehouses.join(', ')})`);
      }
      if (prep.createdSuppliers.length > 0) parts.push(`${prep.createdSuppliers.length} NCC mới`);
      if (prep.createdReceivers.length > 0) parts.push(`${prep.createdReceivers.length} người nhận mới`);
      if (prep.createdNames.length > 0) parts.push(`${prep.createdNames.length} mặt hàng mới`);
      return parts.length > 0 ? ` & tự lưu ${parts.join(', ')}` : '';
    }

    function syncAutoCreatedEntities(draft, prep, docNo) {
      if (docType === 'PN') {
        if (prep.createdWarehouses.length > 0) {
          draft.warehouses = prep.simState.warehouses;
          ctx.pushAudit(
            draft,
            'TỰ THÊM KHO',
            'WAREHOUSE',
            docNo,
            `Tự lưu kho mới từ ${docNo}: ${prep.createdWarehouses.join(', ')}`
          );
        }
        if (prep.createdSuppliers.length > 0) {
          draft.partners = prep.simState.partners;
          ctx.pushAudit(
            draft,
            'TỰ THÊM NCC',
            'PARTNER',
            docNo,
            `Tự lưu NCC mới từ ${docNo}: ${prep.createdSuppliers.join(', ')}`
          );
        }
        if (prep.createdNames.length > 0) {
          draft.products = prep.simState.products;
          ctx.pushAudit(
            draft,
            'TỰ THÊM HÀNG',
            'PRODUCT',
            docNo,
            `Tự lưu hàng mới từ ${docNo}: ${prep.createdNames.join(', ')}`
          );
        }
      } else if (docType === 'PX' && prep.createdReceivers.length > 0) {
        draft.partners = prep.simState.partners;
        ctx.pushAudit(
          draft,
          'TỰ THÊM NGƯỜI NHẬN',
          'PARTNER',
          docNo,
          `Tự lưu người nhận từ ${docNo}: ${prep.createdReceivers.join(', ')}`
        );
      }
    }

    const saveDraftBtn = footer.querySelector('#dm-save-draft');
    if (saveDraftBtn) {
      saveDraftBtn.onclick = () => {
        const prep = collectPreparedData(false);
        if (!prep) return;
        const toSave = { ...prep.candidate, status: 'DRAFT' };
        clearTempDraft(docType);
        UI.closeModal();
        ctx.mutateState((draft) => {
          syncAutoCreatedEntities(draft, prep, toSave.docNo);
          const exists = draft.documents.some((d) => d.id === toSave.id);
          if (exists) {
            draft.documents = draft.documents.map((d) => (d.id === toSave.id ? toSave : d));
            ctx.pushAudit(draft, 'CẬP NHẬT NHÁP', docType, toSave.docNo, `Lưu nháp ${toSave.docNo} (${toSave.lines.length} dòng)`);
          } else {
            draft.documents.push(toSave);
            ctx.pushAudit(draft, 'TẠO NHÁP', docType, toSave.docNo, `Tạo nháp ${toSave.docNo} (${toSave.lines.length} dòng)`);
          }
        }, `Đã lưu nháp ${toSave.docNo}${buildAutoSavedSuffix(prep)}.`);
      };
    }

    const approveBtn = footer.querySelector('#dm-approve');
    if (approveBtn) {
      approveBtn.onclick = () => {
        const prep = collectPreparedData(true);
        if (!prep) return;
        const finalized = Ledger.prepareDocBeforeApprove(prep.simState, prep.candidate);
        clearTempDraft(docType);
        UI.closeModal();
        ctx.mutateState((draft) => {
          syncAutoCreatedEntities(draft, prep, finalized.docNo);
          const exists = draft.documents.some((d) => d.id === finalized.id);
          if (exists) {
            draft.documents = draft.documents.map((d) => (d.id === finalized.id ? finalized : d));
          } else {
            draft.documents.push(finalized);
          }
          const extra = finalized.adjustmentDocNo ? ` (sinh phiếu ĐC ${finalized.adjustmentDocNo})` : '';
          ctx.pushAudit(
            draft,
            `DUYỆT ${docType}`,
            docType,
            finalized.docNo,
            `Duyệt ${meta.singular} ${finalized.docNo}${extra} (${finalized.lines.length} dòng)`
          );
        }, `Đã duyệt ${finalized.docNo}${buildAutoSavedSuffix(prep)}.`);
      };
    }
  }

  const bodyHTML = `
    ${renderHeaderFormHTML()}
    <div class="toolbar toolbar-compact">
      <div class="toolbar-group">
        <span class="fw-700 text-md">Chi tiết hàng hóa</span>
        ${restoredFromTemp ? '<span class="badge badge-info">Đã khôi phục nháp đang gõ</span>' : ''}
      </div>
      <div class="toolbar-group">
        ${restoredFromTemp ? '<button class="btn btn-xs" id="btn-reset-temp-draft">Làm mới phiếu</button>' : ''}
        ${!isLocked && docType === 'KK' ? `<button class="btn btn-sm" id="btn-kk-load-wh">${Icons.svg('package', 14)} Nạp danh sách hàng hóa tại kho</button>` : ''}
        ${!isLocked ? `<button class="btn btn-sm btn-primary" id="btn-add-line">${Icons.svg('plus', 14)} Thêm dòng</button>` : ''}
      </div>
    </div>
    <div id="doc-lines-holder">${renderLinesTableHTML()}</div>
    <div id="doc-totals-bar" class="voucher-totals-bar">${computeModalTotalsHTML()}</div>`;

  const footerHTML = `
    <div class="toolbar-group">
      <button class="btn btn-sm" id="dm-print">${Icons.svg('printer', 14)} In phiếu A4/A5</button>
      ${doc.status === 'APPROVED' ? '<button class="btn btn-sm btn-outline-danger" id="dm-cancel-approved">Hủy phiếu (Hoàn tồn)</button>' : ''}
      ${doc.status !== 'DRAFT' ? '<button class="btn btn-sm" id="dm-clone-draft">Nhân bản phiếu mới</button>' : ''}
    </div>
    <div class="toolbar-group">
      <button class="btn" id="dm-close">Đóng</button>
      ${!isLocked ? '<button class="btn" id="dm-save-draft">Lưu Nháp</button>' : ''}
      ${!isLocked ? `<button class="btn btn-primary" id="dm-approve">${Icons.svg('check', 14)} ${docType === 'KK' ? 'Duyệt & Cân bằng tồn' : 'Lưu & Duyệt phiếu'}</button>` : ''}
    </div>`;

  UI.openModal({
    titleHTML: `${Icons.svg(meta.icon, 17)}<span>${isNew ? `Tạo ${meta.singular} mới` : `${meta.singular}: ${e(doc.docNo)}`}</span> ${statusBadgeHTML(doc.status)}`,
    size: 'xl',
    bodyHTML,
    footerHTML,
    onMount: bindModalBody,
  });
}

export function renderAuditLogs(container, ctx) {
  const { state } = ctx;
  const e = Format.escapeHTML;
  const uiState = ctx.viewState.audit || (ctx.viewState.audit = { search: '', page: 1 });
  const searchNorm = Format.normalizeText(uiState.search || '');

  const logs = (state.auditLogs || [])
    .filter((lg) => {
      if (!searchNorm) return true;
      const hay = Format.normalizeText(`${lg.actor} ${lg.action} ${lg.entityType} ${lg.entityCode} ${lg.summary}`);
      return hay.includes(searchNorm);
    })
    .slice()
    .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));

  const auditPg = UI.paginate(logs, uiState.page, 30);
  uiState.page = auditPg.page;

  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${Icons.svg('history', 17)}<span>Lịch sử thao tác hệ thống (${logs.length} bản ghi)</span></h2>
        <div class="search-wrap">
          ${Icons.svg('search', 14)}
          <input class="input input-sm w-search-lg" id="audit-search" placeholder="Lọc người thao tác, số phiếu, hành động..." value="${e(uiState.search)}" />
        </div>
      </div>
      <div class="panel-body">
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th style="width:150px">Thời gian</th>
                <th style="width:175px">Người thao tác</th>
                <th style="width:145px">Hành động</th>
                <th style="width:130px">Đối tượng / Phiếu</th>
                <th>Nội dung chi tiết</th>
              </tr>
            </thead>
            <tbody>
              ${
                logs.length === 0
                  ? '<tr><td colspan="5" class="tc muted empty-cell">Chưa có lịch sử thao tác phù hợp.</td></tr>'
                  : auditPg.items
                      .map(
                        (lg) => `
                    <tr>
                      <td class="muted tnum">${Format.formatDateTimeVN(lg.timestamp)}</td>
                      <td class="fw-600">${e(lg.actor || 'Hệ thống')}</td>
                      <td><span class="badge badge-neutral">${e(lg.action)}</span></td>
                      <td class="mono fw-700">${e(lg.entityCode || lg.entityType || '—')}</td>
                      <td>${e(lg.summary)}</td>
                    </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
        ${UI.renderPagerHTML('audit-pager', auditPg)}
      </div>
    </div>`;

  UI.bindPager(container, 'audit-pager', (p) => {
    uiState.page = p;
    ctx.rerender();
  });

  const inp = container.querySelector('#audit-search');
  if (inp) {
    inp.oninput = () => {
      uiState.search = inp.value;
      uiState.page = 1;
      ctx.rerenderKeepFocus('audit-search', inp.selectionStart);
    };
  }
}

export const VouchersPage = {
  render: renderVouchers,
  renderOps,
  openDocumentModal,
  renderAuditLogs,
  clearAllTempDrafts,
  materializePNProducts,
  materializePNEntities,
  materializePXEntities,
};
