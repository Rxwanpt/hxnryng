import { Format } from '../../core/format.js';
import { Ledger } from '../../core/ledger.js';
import { Excel } from '../../services/excel.js';
import { Icons } from '../../ui/icons.js';
import { UI } from '../../ui/primitives.js';

const OB_TEMP_DRAFT_KEY = 'kho_erp_opening_draft_v1';

function readOpeningTempDraft() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(OB_TEMP_DRAFT_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeOpeningTempDraft(draftByWh) {
  try {
    if (typeof localStorage === 'undefined') return;
    const toSave = {};
    Object.keys(draftByWh || {}).forEach((whId) => {
      const entry = draftByWh[whId];
      if (entry && entry.dirty) {
        toSave[whId] = { docDate: entry.docDate, lines: entry.lines || {} };
      }
    });
    if (Object.keys(toSave).length === 0) {
      localStorage.removeItem(OB_TEMP_DRAFT_KEY);
    } else {
      localStorage.setItem(OB_TEMP_DRAFT_KEY, JSON.stringify(toSave));
    }
  } catch {}
}

export function clearOpeningTempDraft() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(OB_TEMP_DRAFT_KEY);
  } catch {}
}

export function applyOpeningBalancesBatch(draft, batchByWh) {
  const whIds = Object.keys(batchByWh || {});
  if (whIds.length === 0) return { ok: false, error: 'Chưa có dữ liệu kho cần lưu.' };

  const whById = {};
  (draft.warehouses || []).forEach((w) => {
    whById[w.id] = w;
  });

  const validWhIds = whIds.filter((id) => Boolean(whById[id]));
  if (validWhIds.length === 0) return { ok: false, error: 'Kho đã chọn không tồn tại.' };

  let nextDocs = (draft.documents || []).slice();
  let totalCount = 0;
  let totalQty = 0;
  let totalValue = 0;
  const details = [];
  const priceHints = {};

  for (let wi = 0; wi < validWhIds.length; wi++) {
    const warehouseId = validWhIds[wi];
    const whDraft = batchByWh[warehouseId] || {};
    const docDate = whDraft.docDate;
    if (!docDate) {
      return {
        ok: false,
        error: `Vui lòng chọn Ngày chốt đầu kỳ cho ${(whById[warehouseId] || {}).name || warehouseId}.`,
      };
    }

    const entriesByProduct = whDraft.lines || {};
    const existingDoc = nextDocs.find(
      (d) => d.type === 'DK' && d.status === 'APPROVED' && d.warehouseId === warehouseId
    );

    const lines = [];
    let whQty = 0;
    let whVal = 0;

    (draft.products || []).forEach((p) => {
      const entry = entriesByProduct[p.id];
      if (!entry) return;
      const qty = Number(entry.qty) || 0;
      const unitPrice = Number(entry.unitPrice) || 0;
      if (qty <= 0 || unitPrice < 0) return;

      const total = Math.round(qty * unitPrice);
      whQty = Math.round((whQty + qty) * 1000) / 1000;
      whVal += total;
      if (unitPrice > 0 && !priceHints[p.id]) priceHints[p.id] = unitPrice;
      lines.push({
        id: Format.uid('ln'),
        productId: p.id,
        qty,
        unitPrice,
        total,
        warehouseId,
        locationText: Format.formatLocation(p),
        note: String(entry.note || '').trim(),
      });
    });

    nextDocs = nextDocs.filter(
      (d) => !(d.type === 'DK' && d.status === 'APPROVED' && d.warehouseId === warehouseId)
    );

    const wh = whById[warehouseId];
    if (lines.length > 0) {
      const whCode = wh && wh.code ? wh.code : 'KHO';
      nextDocs.push({
        id: existingDoc ? existingDoc.id : Format.uid('doc'),
        type: 'DK',
        docNo: existingDoc ? existingDoc.docNo : `DK-${whCode}`,
        docDate,
        supplierId: '',
        warehouseId,
        status: 'APPROVED',
        note: 'Bảng số dư đầu kỳ',
        createdBy: (draft.settings && draft.settings.currentOperator) || 'Thủ kho',
        createdAt: existingDoc ? existingDoc.createdAt : new Date().toISOString(),
        approvedAt: new Date().toISOString(),
        lines,
      });
    }

    totalCount += lines.length;
    totalQty = Math.round((totalQty + whQty) * 1000) / 1000;
    totalValue += whVal;
    details.push({
      warehouseId,
      whName: wh ? wh.name : warehouseId,
      count: lines.length,
      totalQty: whQty,
      totalValue: whVal,
    });
  }

  const simulated = Ledger.replayLedger({ ...draft, documents: nextDocs });
  if (simulated.negativeViolation) {
    const v = simulated.negativeViolation;
    return {
      ok: false,
      error: `Không thể lưu vì mặt hàng [${v.sku} - ${v.productName}] tại ${v.warehouseName} đã có phiếu xuất/chuyển kho [${v.docNo}] ngày ${Format.formatDateVN(v.docDate)}, nếu sửa đầu kỳ sẽ bị âm ${Format.formatQty(v.balanceQty)}.`,
    };
  }

  draft.documents = nextDocs;
  draft.products = (draft.products || []).map((p) => {
    if (priceHints[p.id] && !(Number(p.refImportPrice) > 0)) {
      return { ...p, refImportPrice: priceHints[p.id] };
    }
    return p;
  });

  return {
    ok: true,
    whCount: details.length,
    count: totalCount,
    totalQty,
    totalValue,
    whName: details.map((d) => d.whName).join(', '),
    details,
  };
}

export function applyOpeningBalances(draft, warehouseId, docDate, entriesByProduct) {
  if (!warehouseId) return { ok: false, error: 'Vui lòng chọn Kho.' };
  if (!docDate) return { ok: false, error: 'Vui lòng chọn Ngày chốt đầu kỳ.' };
  return applyOpeningBalancesBatch(draft, {
    [warehouseId]: { docDate, lines: entriesByProduct || {} },
  });
}

export function renderCatalog(container, ctx, subMode) {
  const { state, ledger } = ctx;
  const e = Format.escapeHTML;
  const uiState =
    ctx.viewState.master ||
    (ctx.viewState.master = {
      tab: 'products',
      search: '',
      whFilter: 'ALL',
      partnerType: 'ALL',
      page: 1,
    });

  const activeTab = subMode && subMode !== 'catalog' ? subMode : uiState.tab || 'products';

  container.innerHTML = `
    <div class="subtabs" id="master-subtabs">
      <button class="subtab-btn ${activeTab === 'products' ? 'active' : ''}" data-mtab="products">Hàng hóa (${state.products.length})</button>
      <button class="subtab-btn ${activeTab === 'opening' ? 'active' : ''}" data-mtab="opening">Số dư đầu kỳ</button>
      <button class="subtab-btn ${activeTab === 'warehouses' ? 'active' : ''}" data-mtab="warehouses">Kho hàng (${state.warehouses.length})</button>
      <button class="subtab-btn ${activeTab === 'partners' ? 'active' : ''}" data-mtab="partners">NCC &amp; Người nhận (${state.partners.length})</button>
    </div>
    <div id="master-tab-body"></div>`;

  container.querySelectorAll('#master-subtabs [data-mtab]').forEach((btn) => {
    btn.onclick = () => {
      uiState.tab = btn.getAttribute('data-mtab');
      ctx.rerender();
    };
  });

  const bodyEl = container.querySelector('#master-tab-body');
  if (activeTab === 'opening') {
    renderOpeningBalances(bodyEl, ctx, state, uiState, e);
  } else if (activeTab === 'warehouses') {
    renderWarehouses(bodyEl, ctx, state, ledger, e);
  } else if (activeTab === 'partners') {
    renderPartners(bodyEl, ctx, state, uiState, e);
  } else {
    renderProducts(bodyEl, ctx, state, ledger, uiState, e);
  }
}

function renderProducts(container, ctx, state, ledger, uiState, e) {
  const warehousesById = {};
  (state.warehouses || []).forEach((w) => {
    warehousesById[w.id] = w;
  });
  const searchNorm = Format.normalizeText(uiState.search || '');

  const filtered = (state.products || []).filter((p) => {
    if (uiState.whFilter !== 'ALL' && p.defaultWarehouseId !== uiState.whFilter) return false;
    if (searchNorm) {
      const whName = (warehousesById[p.defaultWarehouseId] || {}).name || '';
      const hay = Format.normalizeText(
        `${p.sku} ${p.name} ${p.altName || ''} ${p.unit} ${whName} ${p.locationShelf || ''} ${p.locationBox || ''} ${p.locationNote || ''}`
      );
      if (!hay.includes(searchNorm)) return false;
    }
    return true;
  });

  const whOptions = ['<option value="ALL">Tất cả kho mặc định</option>']
    .concat(
      (state.warehouses || []).map(
        (w) => `<option value="${e(w.id)}" ${uiState.whFilter === w.id ? 'selected' : ''}>${e(w.name)}</option>`
      )
    )
    .join('');

  const prodPg = UI.paginate(filtered, uiState.page, 30);
  uiState.page = prodPg.page;

  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${Icons.svg('package', 17)}<span>Danh mục Hàng hóa (${filtered.length}/${state.products.length})</span></h2>
        <div class="toolbar-group">
          <button class="btn btn-sm" id="btn-import-excel">${Icons.svg('upload', 14)} Import Excel (.xlsx)</button>
          <button class="btn btn-primary btn-sm" id="btn-add-product">${Icons.svg('plus', 14)} Thêm mặt hàng</button>
        </div>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="toolbar-group">
            <div class="search-wrap">
              ${Icons.svg('search', 14)}
              <input class="input input-sm w-search-md" id="master-prod-search" placeholder="Mã hàng, tên kỹ thuật, truyền thống, kệ/hộp..." value="${e(uiState.search)}" />
            </div>
            <select class="select select-sm w-wh-filter" id="master-prod-wh">${whOptions}</select>
          </div>
        </div>

        <div class="table-wrap table-wrap-sticky">
          <table class="erp-table catalog-table">
            <thead>
              <tr>
                <th class="col-sticky-1 tc">STT</th>
                <th class="col-sticky-2 tl">Mã hàng</th>
                <th class="tl">Tên kỹ thuật</th>
                <th class="tl">Tên truyền thống</th>
                <th class="tc cat-col-unit">ĐVT</th>
                <th class="tl cat-col-wh">Kho mặc định</th>
                <th class="tl cat-col-loc">Vị trí</th>
                <th class="tc cat-col-status">Trạng thái</th>
                <th class="tr cat-col-price">Đơn giá TK</th>
                <th class="tr cat-col-stock">Tồn</th>
                <th class="tc cat-col-act">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="11" class="tc muted empty-cell">Chưa có mặt hàng phù hợp.</td></tr>'
                  : prodPg.items
                      .map((p, idx) => {
                        const wh = warehousesById[p.defaultWarehouseId];
                        const whName = wh ? wh.name : '—';
                        const locStr = Format.formatLocation(p);
                        const stock = Ledger.getStockInfo(ledger, 'ALL', p.id);
                        const alert = Ledger.evaluateAlertStatus(p, stock.qty, state.settings);
                        const nameTooltip = p.note ? `${p.name} — ${p.note}` : p.name;
                        const locTooltip = p.locationNote ? `${locStr} (${p.locationNote})` : locStr;
                        return `
                    <tr>
                      <td class="col-sticky-1 tc muted tnum">${prodPg.startIdx + idx + 1}</td>
                      <td class="col-sticky-2 cell-truncate" title="${e(p.sku)}"><button class="sku-link mono" data-stockcard="${e(p.id)}">${e(p.sku)}</button></td>
                      <td class="fw-600 cell-truncate cat-col-tech" title="${e(nameTooltip)}">${e(p.name)}</td>
                      <td class="cell-truncate cat-col-alt" title="${e(p.altName || '')}">${p.altName ? e(p.altName) : '<span class="muted">—</span>'}</td>
                      <td class="tc">${e(p.unit)}</td>
                      <td class="cell-truncate cat-col-wh" title="${e(whName)}">${e(whName)}</td>
                      <td class="cell-truncate cat-col-loc" title="${e(locTooltip)}">${e(locStr)}</td>
                      <td class="tc">
                        <span class="badge ${alert.badgeClass}">${e(alert.label)}</span>
                      </td>
                      <td class="tr">${Format.formatMoney(p.refImportPrice || 0)}</td>
                      <td class="tr fw-700">${Format.formatQty(stock.qty)}</td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-edit-prod="${e(p.id)}" title="Sửa">${Icons.svg('edit', 13)}</button>
                          <button class="btn btn-xs btn-outline-danger" data-del-prod="${e(p.id)}" title="Xóa">${Icons.svg('trash', 13)}</button>
                        </div>
                      </td>
                    </tr>`;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
        ${UI.renderPagerHTML('master-prod-pager', prodPg)}
      </div>
    </div>`;

  UI.bindPager(container, 'master-prod-pager', (p) => {
    uiState.page = p;
    ctx.rerender();
  });

  const searchInp = container.querySelector('#master-prod-search');
  if (searchInp) {
    searchInp.oninput = () => {
      uiState.search = searchInp.value;
      uiState.page = 1;
      ctx.rerenderKeepFocus('master-prod-search', searchInp.selectionStart);
    };
  }
  const whSel = container.querySelector('#master-prod-wh');
  if (whSel) {
    whSel.onchange = () => {
      uiState.whFilter = whSel.value;
      uiState.page = 1;
      ctx.rerender();
    };
  }

  container.querySelector('#btn-add-product').onclick = () => {
    openProductModal(ctx, null);
  };
  container.querySelector('#btn-import-excel').onclick = () => {
    openImportExcelModal(ctx);
  };
  container.querySelectorAll('[data-stockcard]').forEach((btn) => {
    btn.onclick = () => {
      ctx.openStockCard(btn.getAttribute('data-stockcard'), 'ALL');
    };
  });
  container.querySelectorAll('[data-edit-prod]').forEach((btn) => {
    btn.onclick = () => {
      const prod = state.products.find((p) => p.id === btn.getAttribute('data-edit-prod'));
      if (prod) openProductModal(ctx, prod);
    };
  });
  container.querySelectorAll('[data-del-prod]').forEach((btn) => {
    btn.onclick = async () => {
      const pid = btn.getAttribute('data-del-prod');
      const prod = state.products.find((p) => p.id === pid);
      if (!prod) return;
      const used = (state.documents || []).some((d) => (d.lines || []).some((l) => l.productId === pid));
      if (used) {
        UI.toast(`Không thể xóa [${prod.sku}] vì đã phát sinh trong chứng từ kho.`, 'error');
        return;
      }
      const ok = await UI.confirmDialog({
        title: 'Xóa mặt hàng',
        message: `Bạn chắc chắn muốn xóa mặt hàng "${prod.sku} - ${prod.name}" khỏi danh mục?`,
        danger: true,
        confirmText: 'Xóa mặt hàng',
      });
      if (!ok) return;
      ctx.mutateState((draft) => {
        draft.products = draft.products.filter((p) => p.id !== pid);
        ctx.pushAudit(draft, 'XÓA HÀNG HÓA', 'PRODUCT', prod.sku, `Xóa mặt hàng ${prod.sku} - ${prod.name}`);
      }, 'Đã xóa mặt hàng.');
    };
  });
}

function openProductModal(ctx, existing, presetWarehouseId) {
  const e = Format.escapeHTML;
  const { state } = ctx;
  const isEdit = Boolean(existing);
  const globalMin =
    state.settings && state.settings.defaultMinStock !== undefined
      ? Number(state.settings.defaultMinStock)
      : 3;
  const globalDefs = Ledger.defaultThresholdsForMin(globalMin);
  const p = existing || {
    sku: '',
    name: '',
    altName: '',
    unit: '',
    customThreshold: false,
    minStock: globalDefs.minStock,
    warningStock: globalDefs.warningStock,
    criticalStock: globalDefs.criticalStock,
    defaultWarehouseId: presetWarehouseId || (state.warehouses[0] && state.warehouses[0].id) || '',
    locationShelf: '',
    locationBox: '',
    locationNote: '',
    refImportPrice: 0,
    note: '',
  };

  const whOpts = (state.warehouses || [])
    .map((w) => `<option value="${e(w.id)}" ${p.defaultWarehouseId === w.id ? 'selected' : ''}>${e(w.name)}</option>`)
    .join('');

  UI.openModal({
    titleHTML: `${Icons.svg('package', 17)}<span>${isEdit ? `Sửa Hàng hóa: ${e(p.sku)}` : 'Thêm Mặt hàng'}</span>`,
    size: 'lg',
    bodyHTML: `
      <form id="prod-form" class="form-grid" onsubmit="return false">
        <div class="field">
          <label class="field-label">Mã hàng *</label>
          <input class="input mono" id="pf-sku" value="${e(p.sku)}" placeholder="VT-LOC-09" required />
        </div>
        <div class="field">
          <label class="field-label">Tên kỹ thuật *</label>
          <input class="input" id="pf-name" value="${e(p.name)}" placeholder="VD: Lọc nhiên liệu tinh DL08K" required />
        </div>
        <div class="field span-full">
          <label class="field-label">Tên truyền thống (tùy chọn)</label>
          <input class="input" id="pf-altname" value="${e(p.altName || '')}" placeholder="VD: Lọc dầu tinh / tên gọi quen thuộc..." />
        </div>
        <div class="field">
          <label class="field-label">ĐVT *</label>
          <input class="input" id="pf-unit" value="${e(p.unit)}" placeholder="Chọn hoặc gõ ĐVT..." autocomplete="off" required />
        </div>
        <div class="field">
          <label class="field-label">Kho mặc định *</label>
          <select class="select" id="pf-wh">${whOpts}</select>
        </div>
        <div class="field">
          <label class="field-label">Kệ hàng</label>
          <input class="input" id="pf-shelf" value="${e(p.locationShelf || '')}" placeholder="Kệ A1" />
        </div>
        <div class="field">
          <label class="field-label">Hộp / Ngăn</label>
          <input class="input" id="pf-box" value="${e(p.locationBox || '')}" placeholder="Hộp B2" />
        </div>
        <div class="field">
          <label class="field-label">Giá nhập tham khảo (đ)</label>
          <input class="input num" type="number" min="0" step="any" id="pf-price" value="${Number(p.refImportPrice) || 0}" />
        </div>
        <div class="field">
          <label class="field-label">Ghi chú</label>
          <input class="input" id="pf-note" value="${e(p.note || '')}" />
        </div>

        <details class="form-details span-full" ${p.customThreshold ? 'open' : ''}>
          <summary class="form-details-summary">Tùy chọn nâng cao</summary>
          <div class="form-grid mt-sm">
            <div class="field span-full">
              <label class="checkbox-label">
                <input type="checkbox" id="pf-custom-th" ${p.customThreshold ? 'checked' : ''} />
                <span>Đặt ngưỡng cảnh báo riêng cho mã này</span>
              </label>
            </div>
            <div class="field">
              <label class="field-label">Mức an toàn (Xanh ≥)</label>
              <input class="input num" type="number" min="0" step="any" id="pf-min" value="${p.minStock ?? globalDefs.minStock}" ${p.customThreshold ? '' : 'disabled'} />
            </div>
            <div class="field">
              <label class="field-label">Sắp hết (Vàng ≤)</label>
              <input class="input num" type="number" min="0" step="any" id="pf-warn" value="${p.warningStock ?? globalDefs.warningStock}" ${p.customThreshold ? '' : 'disabled'} />
            </div>
            <div class="field">
              <label class="field-label">Cần nhập (Đỏ ≤)</label>
              <input class="input num" type="number" min="0" step="any" id="pf-crit" value="${p.criticalStock ?? globalDefs.criticalStock}" ${p.customThreshold ? '' : 'disabled'} />
            </div>
            <div class="field">
              <label class="field-label">Mô tả vị trí</label>
              <input class="input" id="pf-locnote" value="${e(p.locationNote || '')}" />
            </div>
          </div>
        </details>
      </form>`,
    footerHTML: `
      <div></div>
      <div class="toolbar-group">
        <button class="btn" id="pf-cancel">Hủy</button>
        <button class="btn btn-primary" id="pf-save">${isEdit ? 'Lưu thay đổi' : 'Thêm mặt hàng'}</button>
      </div>`,
    onMount(body, footer) {
      const unitInp = body.querySelector('#pf-unit');
      if (unitInp) {
        UI.attachQuickCombobox(
          unitInp,
          () => Format.getUnitSuggestions(state, [unitInp.value]).map((u) => ({ id: u, label: u, sub: '' })),
          (chosen) => {
            unitInp.value = chosen.label;
          },
          { newHintPrefix: 'Dùng ĐVT mới', selectOnFocus: true, hideWhenEmpty: true, minWidth: 180 }
        );
      }
      const customCb = body.querySelector('#pf-custom-th');
      const minInp = body.querySelector('#pf-min');
      const warnInp = body.querySelector('#pf-warn');
      const critInp = body.querySelector('#pf-crit');
      let touchedSub = false;

      customCb.onchange = () => {
        const on = customCb.checked;
        minInp.disabled = !on;
        warnInp.disabled = !on;
        critInp.disabled = !on;
      };
      warnInp.oninput = () => {
        touchedSub = true;
      };
      critInp.oninput = () => {
        touchedSub = true;
      };
      minInp.oninput = () => {
        if (!touchedSub) {
          const def = Ledger.defaultThresholdsForMin(minInp.value);
          warnInp.value = def.warningStock;
          critInp.value = def.criticalStock;
        }
      };

      footer.querySelector('#pf-cancel').onclick = UI.closeModal;
      footer.querySelector('#pf-save').onclick = () => {
        const sku = body.querySelector('#pf-sku').value.trim();
        const name = body.querySelector('#pf-name').value.trim();
        const altNameEl = body.querySelector('#pf-altname');
        const altName = altNameEl ? altNameEl.value.trim() : '';
        const unit = body.querySelector('#pf-unit').value.trim() || 'Cái';
        const whId = body.querySelector('#pf-wh').value;
        const refPrice = Math.max(0, Math.round(Number(body.querySelector('#pf-price').value) || 0));
        const customThreshold = customCb.checked;
        const minStock = customThreshold ? Math.max(0, Number(minInp.value) || 0) : globalDefs.minStock;
        const warningStock = customThreshold ? Math.max(0, Number(warnInp.value) || 0) : globalDefs.warningStock;
        const criticalStock = customThreshold ? Math.max(0, Number(critInp.value) || 0) : globalDefs.criticalStock;

        if (!sku || !name) {
          UI.toast('Vui lòng nhập Mã hàng và Tên kỹ thuật.', 'warning');
          return;
        }
        const dup = state.products.find(
          (other) =>
            other.id !== (existing && existing.id) &&
            String(other.sku || '').trim().toUpperCase() === sku.toUpperCase()
        );
        if (dup) {
          UI.toast(`Mã hàng "${sku}" đã tồn tại (${dup.name}).`, 'error');
          return;
        }
        if (customThreshold && (criticalStock > warningStock || warningStock > minStock)) {
          UI.toast('Ngưỡng phải thỏa: Cần nhập ≤ Sắp hết ≤ Mức an toàn.', 'warning');
          return;
        }

        const payload = {
          id: isEdit ? existing.id : Format.uid('pr'),
          sku,
          name,
          altName,
          unit,
          customThreshold,
          minStock,
          warningStock,
          criticalStock,
          defaultWarehouseId: whId,
          locationShelf: body.querySelector('#pf-shelf').value.trim(),
          locationBox: body.querySelector('#pf-box').value.trim(),
          locationNote: body.querySelector('#pf-locnote').value.trim(),
          refImportPrice: refPrice,
          note: body.querySelector('#pf-note').value.trim(),
        };

        UI.closeModal();
        ctx.mutateState((draft) => {
          if (isEdit) {
            draft.products = draft.products.map((item) => (item.id === payload.id ? payload : item));
            ctx.pushAudit(draft, 'CẬP NHẬT HÀNG HÓA', 'PRODUCT', payload.sku, `Cập nhật ${payload.sku} - ${payload.name}`);
          } else {
            draft.products.push(payload);
            ctx.pushAudit(draft, 'THÊM HÀNG HÓA', 'PRODUCT', payload.sku, `Thêm mới ${payload.sku} - ${payload.name}`);
          }
        }, isEdit ? 'Đã cập nhật hàng hóa.' : 'Đã thêm mặt hàng mới.');
      };
    },
  });
}

function openImportExcelModal(ctx) {
  const e = Format.escapeHTML;
  let parsedRows = [];

  UI.openModal({
    titleHTML: `${Icons.svg('fileSpreadsheet', 17)}<span>Import Hàng hóa &amp; Tồn đầu kỳ (.xlsx / .csv)</span>`,
    size: 'xl',
    bodyHTML: `
      <div class="toolbar">
        <div class="toolbar-group">
          <button class="btn btn-sm" id="imp-dl-template">${Icons.svg('download', 14)} Tải file mẫu Excel (.xlsx)</button>
          <label class="btn btn-primary btn-sm file-btn-label">
            ${Icons.svg('upload', 14)} Chọn file .xlsx / .csv
            <input type="file" id="imp-file-input" accept=".xlsx,.csv" class="sr-only" />
          </label>
        </div>
        <div class="toolbar-group">
          <label class="checkbox-label">
            <input type="checkbox" id="imp-update-dup" /> Cập nhật nếu Mã hàng đã tồn tại
          </label>
        </div>
      </div>
      <div id="imp-preview-area">
        <div class="muted tc empty-dropzone">
          Chưa có file được chọn. Hỗ trợ định dạng <strong>.xlsx</strong> và <strong>.csv</strong> (UTF-8).
        </div>
      </div>`,
    footerHTML: `
      <div id="imp-summary" class="muted text-xs">Chờ nạp dữ liệu...</div>
      <div class="toolbar-group">
        <button class="btn" id="imp-cancel">Đóng</button>
        <button class="btn btn-primary" id="imp-commit" disabled>${Icons.svg('check', 14)} Xác nhận Import vào Kho</button>
      </div>`,
    onMount(body, footer) {
      const previewEl = body.querySelector('#imp-preview-area');
      const summaryEl = footer.querySelector('#imp-summary');
      const commitBtn = footer.querySelector('#imp-commit');

      body.querySelector('#imp-dl-template').onclick = () => {
        Excel.downloadImportTemplate(ctx.state.warehouses);
        UI.toast('Đã tải xuống file Excel mẫu.', 'success');
      };

      footer.querySelector('#imp-cancel').onclick = UI.closeModal;

      body.querySelector('#imp-file-input').onchange = async (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        try {
          const rawRows = await Excel.readSpreadsheetFile(file);
          parsedRows = Excel.mapProductImportRows(rawRows, ctx.state.products, ctx.state.warehouses);
          const errCount = parsedRows.filter((r) => r.errors.length > 0).length;
          const openCount = parsedRows.filter((r) => r.errors.length === 0 && r.openQty > 0).length;

          summaryEl.textContent = `Đọc được ${parsedRows.length} dòng (${errCount} dòng lỗi, ${openCount} dòng có SL tồn đầu kỳ).`;
          commitBtn.disabled = parsedRows.filter((r) => r.errors.length === 0).length === 0;

          previewEl.innerHTML = `
            <div class="table-wrap table-scroll-y">
              <table class="erp-table">
                <thead>
                  <tr>
                    <th>Dòng</th>
                    <th>Mã hàng</th>
                    <th>Tên kỹ thuật</th>
                    <th>Tên truyền thống</th>
                    <th>ĐVT</th>
                    <th>Kho mặc định</th>
                    <th>Vị trí</th>
                    <th class="tr">Tồn tối thiểu</th>
                    <th class="tr">SL tồn đầu</th>
                    <th class="tr">Đơn giá tồn đầu</th>
                    <th>Trạng thái đọc</th>
                  </tr>
                </thead>
                <tbody>
                  ${parsedRows
                    .map((r) => {
                      const badge =
                        r.errors.length > 0
                          ? `<span class="badge badge-danger">${e(r.errors.join(', '))}</span>`
                          : r.existsInCatalog
                            ? '<span class="badge badge-warning">Đã có mã này</span>'
                            : '<span class="badge badge-success">Mới · Hợp lệ</span>';
                      return `
                        <tr>
                          <td class="tc tnum">${r.rowNum}</td>
                          <td class="mono fw-700">${e(r.sku)}</td>
                          <td>${e(r.name)}</td>
                          <td>${r.altName ? e(r.altName) : '<span class="muted">—</span>'}</td>
                          <td class="tc">${e(r.unit)}</td>
                          <td>${e(r.warehouseName)}</td>
                          <td>${e([r.locationShelf, r.locationBox].filter(Boolean).join(' - ') || '—')}</td>
                          <td class="tr">${Format.formatQty(r.minStock)}</td>
                          <td class="tr fw-700">${Format.formatQty(r.openQty)}</td>
                          <td class="tr">${Format.formatMoney(r.openPrice)}</td>
                          <td>${badge}</td>
                        </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>`;
        } catch (err) {
          UI.toast(err.message || 'Không thể đọc file Excel.', 'error');
        }
      };

      commitBtn.onclick = () => {
        const updateDup = body.querySelector('#imp-update-dup').checked;
        const validRows = parsedRows.filter((r) => r.errors.length === 0);
        if (validRows.length === 0) return;

        UI.closeModal();
        ctx.mutateState((draft) => {
          let added = 0;
          let updated = 0;
          const openingByWh = {};

          validRows.forEach((r) => {
            let productId = r.existingId;
            if (r.existsInCatalog) {
              if (updateDup) {
                draft.products = draft.products.map((p) => {
                  if (p.id !== r.existingId) return p;
                  return {
                    ...p,
                    name: r.name,
                    altName: r.hasAltNameCol ? r.altName || '' : p.altName || '',
                    unit: r.unit,
                    minStock: r.minStock,
                    warningStock: r.warningStock,
                    criticalStock: r.criticalStock,
                    defaultWarehouseId: r.defaultWarehouseId || p.defaultWarehouseId,
                    locationShelf: r.locationShelf,
                    locationBox: r.locationBox,
                    locationNote: r.locationNote,
                    refImportPrice: r.refImportPrice || p.refImportPrice,
                  };
                });
                updated++;
              }
            } else {
              productId = Format.uid('pr');
              draft.products.push({
                id: productId,
                sku: r.sku,
                name: r.name,
                altName: r.altName || '',
                unit: r.unit,
                minStock: r.minStock,
                warningStock: r.warningStock,
                criticalStock: r.criticalStock,
                defaultWarehouseId: r.defaultWarehouseId,
                locationShelf: r.locationShelf,
                locationBox: r.locationBox,
                locationNote: r.locationNote,
                refImportPrice: r.refImportPrice,
                note: 'Import từ Excel',
              });
              added++;
            }

            if (r.openQty > 0 && productId && (!r.existsInCatalog || updateDup)) {
              const whId = r.defaultWarehouseId || (draft.warehouses[0] && draft.warehouses[0].id);
              if (whId) {
                if (!openingByWh[whId]) openingByWh[whId] = [];
                openingByWh[whId].push({
                  id: Format.uid('ln'),
                  productId,
                  qty: r.openQty,
                  unitPrice: r.openPrice,
                  total: Math.round(r.openQty * r.openPrice),
                  note: 'Tồn đầu kỳ từ Excel',
                  warehouseId: whId,
                  locationText: [r.locationShelf, r.locationBox].filter(Boolean).join(' - '),
                });
              }
            }
          });

          const today = Format.todayISO();
          let pnCreated = 0;
          Object.keys(openingByWh).forEach((whId) => {
            const pnNo = Format.generateDocNo('PN', today, draft.documents);
            draft.documents.push({
              id: Format.uid('doc'),
              type: 'PN',
              docNo: pnNo,
              docDate: today,
              supplierId: '',
              warehouseId: whId,
              status: 'APPROVED',
              note: 'Nhập tồn đầu kỳ từ file Excel',
              createdBy: draft.settings.currentOperator,
              createdAt: new Date().toISOString(),
              approvedAt: new Date().toISOString(),
              lines: openingByWh[whId],
            });
            pnCreated++;
          });

          ctx.pushAudit(
            draft,
            'IMPORT EXCEL',
            'PRODUCT',
            'EXCEL',
            `Thêm mới ${added} mã, cập nhật ${updated} mã, tạo ${pnCreated} phiếu nhập tồn đầu kỳ`
          );
        }, 'Import dữ liệu từ Excel thành công.');
      };
    },
  });
}

function renderWarehouses(container, ctx, state, ledger, e) {
  const whStats = {};
  (state.warehouses || []).forEach((w) => {
    whStats[w.id] = { skuSet: {}, qty: 0, value: 0 };
  });
  Object.keys(ledger.balances).forEach((key) => {
    const b = ledger.balances[key];
    if (!whStats[b.warehouseId]) whStats[b.warehouseId] = { skuSet: {}, qty: 0, value: 0 };
    if (b.qty > 0) {
      whStats[b.warehouseId].skuSet[b.productId] = true;
      whStats[b.warehouseId].qty += b.qty;
      whStats[b.warehouseId].value += b.value;
    }
  });

  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${Icons.svg('warehouse', 17)}<span>Danh mục Kho hàng (${state.warehouses.length})</span></h2>
        <button class="btn btn-primary btn-sm" id="btn-add-wh">${Icons.svg('plus', 14)} Thêm kho mới</button>
      </div>
      <div class="panel-body">
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:42px">STT</th>
                <th>Mã kho</th>
                <th>Tên kho</th>
                <th>Địa chỉ / Khu vực</th>
                <th>Thủ kho phụ trách</th>
                <th class="tr">Số mặt hàng đang tồn</th>
                <th class="tr">Tổng SL tồn</th>
                <th class="tr">Giá trị tồn kho</th>
                <th class="tc" style="width:86px">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${state.warehouses
                .map((w, idx) => {
                  const st = whStats[w.id] || { skuSet: {}, qty: 0, value: 0 };
                  return `
                    <tr>
                      <td class="tc muted tnum">${idx + 1}</td>
                      <td class="mono fw-700">${e(w.code)}</td>
                      <td>
                        <div class="fw-600">${e(w.name)}</div>
                        ${w.note ? `<div class="muted text-2xs">${e(w.note)}</div>` : ''}
                      </td>
                      <td>${e(w.address || '—')}</td>
                      <td>${e(w.manager || '—')}</td>
                      <td class="tr fw-600">${Object.keys(st.skuSet).length}</td>
                      <td class="tr fw-600">${Format.formatQty(st.qty)}</td>
                      <td class="tr fw-700">${Format.formatMoney(st.value)} đ</td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-edit-wh="${e(w.id)}">${Icons.svg('edit', 13)}</button>
                          <button class="btn btn-xs btn-outline-danger" data-del-wh="${e(w.id)}">${Icons.svg('trash', 13)}</button>
                        </div>
                      </td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;

  container.querySelector('#btn-add-wh').onclick = () => openWarehouseModal(ctx, null);
  container.querySelectorAll('[data-edit-wh]').forEach((btn) => {
    btn.onclick = () => {
      const w = state.warehouses.find((x) => x.id === btn.getAttribute('data-edit-wh'));
      if (w) openWarehouseModal(ctx, w);
    };
  });
  container.querySelectorAll('[data-del-wh]').forEach((btn) => {
    btn.onclick = async () => {
      const wid = btn.getAttribute('data-del-wh');
      const w = state.warehouses.find((x) => x.id === wid);
      if (!w) return;
      const used =
        (state.documents || []).some(
          (d) =>
            d.warehouseId === wid ||
            d.fromWarehouseId === wid ||
            d.toWarehouseId === wid ||
            (d.lines || []).some((l) => l.warehouseId === wid)
        ) || (state.products || []).some((p) => p.defaultWarehouseId === wid);
      if (used) {
        UI.toast(`Không thể xóa [${w.name}] vì đang gắn với hàng hóa hoặc chứng từ.`, 'error');
        return;
      }
      const ok = await UI.confirmDialog({
        title: 'Xóa kho',
        message: `Bạn muốn xóa kho "${w.name}"?`,
        danger: true,
        confirmText: 'Xóa kho',
      });
      if (!ok) return;
      ctx.mutateState((draft) => {
        draft.warehouses = draft.warehouses.filter((x) => x.id !== wid);
        ctx.pushAudit(draft, 'XÓA KHO', 'WAREHOUSE', w.code, `Xóa kho ${w.name}`);
      }, 'Đã xóa kho.');
    };
  });
}

function openWarehouseModal(ctx, existing) {
  const e = Format.escapeHTML;
  const isEdit = Boolean(existing);
  const w = existing || { code: '', name: '', address: '', manager: '', note: '', active: true };

  UI.openModal({
    titleHTML: `${Icons.svg('warehouse', 17)}<span>${isEdit ? `Chỉnh sửa Kho: ${e(w.name)}` : 'Thêm Kho mới'}</span>`,
    bodyHTML: `
      <form class="form-grid" onsubmit="return false">
        <div class="field">
          <label class="field-label">Mã kho *</label>
          <input class="input mono" id="whf-code" value="${e(w.code)}" placeholder="VD: KHO-PHU" />
        </div>
        <div class="field">
          <label class="field-label">Tên kho *</label>
          <input class="input" id="whf-name" value="${e(w.name)}" placeholder="VD: Kho Phụ Tùng 2" />
        </div>
        <div class="field">
          <label class="field-label">Địa chỉ / Vị trí</label>
          <input class="input" id="whf-addr" value="${e(w.address || '')}" />
        </div>
        <div class="field">
          <label class="field-label">Thủ kho phụ trách</label>
          <input class="input" id="whf-mgr" value="${e(w.manager || '')}" />
        </div>
        <div class="field span-full">
          <label class="field-label">Ghi chú</label>
          <input class="input" id="whf-note" value="${e(w.note || '')}" />
        </div>
      </form>`,
    footerHTML: `
      <div></div>
      <div class="toolbar-group">
        <button class="btn" id="whf-cancel">Hủy</button>
        <button class="btn btn-primary" id="whf-save">${isEdit ? 'Lưu thay đổi' : 'Thêm kho'}</button>
      </div>`,
    onMount(body, footer) {
      footer.querySelector('#whf-cancel').onclick = UI.closeModal;
      footer.querySelector('#whf-save').onclick = () => {
        const code = body.querySelector('#whf-code').value.trim();
        const name = body.querySelector('#whf-name').value.trim();
        if (!code || !name) {
          UI.toast('Vui lòng nhập Mã kho và Tên kho.', 'warning');
          return;
        }
        const dup = ctx.state.warehouses.find(
          (other) => other.id !== (existing && existing.id) && other.code.toUpperCase() === code.toUpperCase()
        );
        if (dup) {
          UI.toast(`Mã kho "${code}" đã tồn tại.`, 'error');
          return;
        }
        const payload = {
          id: isEdit ? existing.id : Format.uid('wh'),
          code,
          name,
          address: body.querySelector('#whf-addr').value.trim(),
          manager: body.querySelector('#whf-mgr').value.trim(),
          note: body.querySelector('#whf-note').value.trim(),
          active: true,
        };
        UI.closeModal();
        ctx.mutateState((draft) => {
          if (isEdit) {
            draft.warehouses = draft.warehouses.map((x) => (x.id === payload.id ? payload : x));
            ctx.pushAudit(draft, 'CẬP NHẬT KHO', 'WAREHOUSE', payload.code, `Cập nhật kho ${payload.name}`);
          } else {
            draft.warehouses.push(payload);
            ctx.pushAudit(draft, 'THÊM KHO', 'WAREHOUSE', payload.code, `Thêm kho ${payload.name}`);
          }
        }, isEdit ? 'Đã cập nhật kho.' : 'Đã thêm kho mới.');
      };
    },
  });
}

function renderPartners(container, ctx, state, uiState, e) {
  const searchNorm = Format.normalizeText(uiState.search || '');
  const filtered = (state.partners || []).filter((pt) => {
    if (uiState.partnerType !== 'ALL' && pt.type !== uiState.partnerType) return false;
    if (searchNorm) {
      const hay = Format.normalizeText(
        `${pt.code} ${pt.name} ${pt.contactPerson || ''} ${pt.departmentOrAddress || ''} ${pt.phone || ''}`
      );
      if (!hay.includes(searchNorm)) return false;
    }
    return true;
  });

  const supCount = state.partners.filter((p) => p.type === 'SUPPLIER').length;
  const recCount = state.partners.filter((p) => p.type === 'RECEIVER').length;
  const ptPg = UI.paginate(filtered, uiState.partnerPage, 30);
  uiState.partnerPage = ptPg.page;

  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${Icons.svg('users', 17)}<span>Đối tượng: Nhà cung cấp &amp; Bộ phận / Người nhận</span></h2>
        <button class="btn btn-primary btn-sm" id="btn-add-partner">${Icons.svg('plus', 14)} Thêm đối tượng</button>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="filter-pills" id="pt-filter-pills">
            <button class="pill-btn ${uiState.partnerType === 'ALL' ? 'active' : ''}" data-pt="ALL">Tất cả (${state.partners.length})</button>
            <button class="pill-btn ${uiState.partnerType === 'SUPPLIER' ? 'active' : ''}" data-pt="SUPPLIER">Nhà cung cấp (${supCount})</button>
            <button class="pill-btn ${uiState.partnerType === 'RECEIVER' ? 'active' : ''}" data-pt="RECEIVER">Bộ phận / Người nhận (${recCount})</button>
          </div>
          <div class="search-wrap">
            ${Icons.svg('search', 14)}
            <input class="input input-sm w-search-md" id="pt-search" placeholder="Tìm mã, tên, người liên hệ..." value="${e(uiState.search)}" />
          </div>
        </div>

        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="tc" style="width:42px">STT</th>
                <th>Mã</th>
                <th>Phân loại</th>
                <th>Tên Nhà cung cấp / Bộ phận nhận</th>
                <th>Người liên hệ</th>
                <th>Điện thoại</th>
                <th>Địa chỉ / Phân xưởng</th>
                <th class="tc" style="width:86px">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="8" class="tc muted empty-cell">Không có đối tượng phù hợp.</td></tr>'
                  : ptPg.items
                      .map((pt, idx) => {
                        const badge =
                          pt.type === 'SUPPLIER'
                            ? '<span class="badge badge-info">Nhà cung cấp</span>'
                            : '<span class="badge badge-success">Bộ phận / Người nhận</span>';
                        return `
                    <tr>
                      <td class="tc muted tnum">${ptPg.startIdx + idx + 1}</td>
                      <td class="mono fw-700">${e(pt.code)}</td>
                      <td>${badge}</td>
                      <td>
                        <div class="fw-600">${e(pt.name)}</div>
                        ${pt.note ? `<div class="muted text-2xs">${e(pt.note)}</div>` : ''}
                      </td>
                      <td>${e(pt.contactPerson || '—')}</td>
                      <td class="tnum">${e(pt.phone || '—')}</td>
                      <td>${e(pt.departmentOrAddress || '—')}</td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-edit-pt="${e(pt.id)}">${Icons.svg('edit', 13)}</button>
                          <button class="btn btn-xs btn-outline-danger" data-del-pt="${e(pt.id)}">${Icons.svg('trash', 13)}</button>
                        </div>
                      </td>
                    </tr>`;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
        ${UI.renderPagerHTML('pt-pager', ptPg)}
      </div>
    </div>`;

  UI.bindPager(container, 'pt-pager', (p) => {
    uiState.partnerPage = p;
    ctx.rerender();
  });

  container.querySelectorAll('#pt-filter-pills [data-pt]').forEach((btn) => {
    btn.onclick = () => {
      uiState.partnerType = btn.getAttribute('data-pt');
      uiState.partnerPage = 1;
      ctx.rerender();
    };
  });
  const searchInp = container.querySelector('#pt-search');
  if (searchInp) {
    searchInp.oninput = () => {
      uiState.search = searchInp.value;
      uiState.partnerPage = 1;
      ctx.rerenderKeepFocus('pt-search', searchInp.selectionStart);
    };
  }
  container.querySelector('#btn-add-partner').onclick = () => openPartnerModal(ctx, null);
  container.querySelectorAll('[data-edit-pt]').forEach((btn) => {
    btn.onclick = () => {
      const pt = state.partners.find((x) => x.id === btn.getAttribute('data-edit-pt'));
      if (pt) openPartnerModal(ctx, pt);
    };
  });
  container.querySelectorAll('[data-del-pt]').forEach((btn) => {
    btn.onclick = async () => {
      const pid = btn.getAttribute('data-del-pt');
      const pt = state.partners.find((x) => x.id === pid);
      if (!pt) return;
      const used = (state.documents || []).some((d) => d.supplierId === pid || d.receiverId === pid);
      if (used) {
        UI.toast(`Không thể xóa [${pt.name}] vì đã gắn trên chứng từ Nhập/Xuất.`, 'error');
        return;
      }
      const ok = await UI.confirmDialog({
        title: 'Xóa đối tượng',
        message: `Bạn muốn xóa "${pt.name}"?`,
        danger: true,
        confirmText: 'Xóa',
      });
      if (!ok) return;
      ctx.mutateState((draft) => {
        draft.partners = draft.partners.filter((x) => x.id !== pid);
        ctx.pushAudit(draft, 'XÓA ĐỐI TƯỢNG', 'PARTNER', pt.code, `Xóa đối tượng ${pt.name}`);
      }, 'Đã xóa đối tượng.');
    };
  });
}

function openPartnerModal(ctx, existing) {
  const e = Format.escapeHTML;
  const isEdit = Boolean(existing);
  const pt = existing || {
    code: '',
    type: 'SUPPLIER',
    name: '',
    contactPerson: '',
    phone: '',
    departmentOrAddress: '',
    note: '',
  };

  UI.openModal({
    titleHTML: `${Icons.svg('users', 17)}<span>${isEdit ? 'Cập nhật Đối tượng' : 'Thêm Nhà cung cấp / Bộ phận nhận'}</span>`,
    bodyHTML: `
      <form class="form-grid" onsubmit="return false">
        <div class="field">
          <label class="field-label">Phân loại *</label>
          <select class="select" id="ptf-type">
            <option value="SUPPLIER" ${pt.type === 'SUPPLIER' ? 'selected' : ''}>Nhà cung cấp</option>
            <option value="RECEIVER" ${pt.type === 'RECEIVER' ? 'selected' : ''}>Bộ phận / Người nhận hàng</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label">Mã đối tượng *</label>
          <input class="input mono" id="ptf-code" value="${e(pt.code)}" placeholder="VD: NCC-04 hoặc BP-SX2" />
        </div>
        <div class="field span-full">
          <label class="field-label">Tên Nhà cung cấp / Bộ phận / Người nhận *</label>
          <input class="input" id="ptf-name" value="${e(pt.name)}" />
        </div>
        <div class="field">
          <label class="field-label">Người liên hệ</label>
          <input class="input" id="ptf-contact" value="${e(pt.contactPerson || '')}" />
        </div>
        <div class="field">
          <label class="field-label">Điện thoại / Số nội bộ</label>
          <input class="input" id="ptf-phone" value="${e(pt.phone || '')}" />
        </div>
        <div class="field span-full">
          <label class="field-label">Địa chỉ / Phân xưởng</label>
          <input class="input" id="ptf-addr" value="${e(pt.departmentOrAddress || '')}" />
        </div>
        <div class="field span-full">
          <label class="field-label">Ghi chú</label>
          <input class="input" id="ptf-note" value="${e(pt.note || '')}" />
        </div>
      </form>`,
    footerHTML: `
      <div></div>
      <div class="toolbar-group">
        <button class="btn" id="ptf-cancel">Hủy</button>
        <button class="btn btn-primary" id="ptf-save">${isEdit ? 'Lưu thay đổi' : 'Thêm đối tượng'}</button>
      </div>`,
    onMount(body, footer) {
      footer.querySelector('#ptf-cancel').onclick = UI.closeModal;
      footer.querySelector('#ptf-save').onclick = () => {
        const code = body.querySelector('#ptf-code').value.trim();
        const name = body.querySelector('#ptf-name').value.trim();
        if (!code || !name) {
          UI.toast('Vui lòng nhập Mã và Tên đối tượng.', 'warning');
          return;
        }
        const payload = {
          id: isEdit ? existing.id : Format.uid('pt'),
          type: body.querySelector('#ptf-type').value,
          code,
          name,
          contactPerson: body.querySelector('#ptf-contact').value.trim(),
          phone: body.querySelector('#ptf-phone').value.trim(),
          departmentOrAddress: body.querySelector('#ptf-addr').value.trim(),
          note: body.querySelector('#ptf-note').value.trim(),
        };
        UI.closeModal();
        ctx.mutateState((draft) => {
          if (isEdit) {
            draft.partners = draft.partners.map((x) => (x.id === payload.id ? payload : x));
            ctx.pushAudit(draft, 'CẬP NHẬT ĐỐI TƯỢNG', 'PARTNER', payload.code, `Cập nhật ${payload.name}`);
          } else {
            draft.partners.push(payload);
            ctx.pushAudit(draft, 'THÊM ĐỐI TƯỢNG', 'PARTNER', payload.code, `Thêm ${payload.name}`);
          }
        }, isEdit ? 'Đã cập nhật đối tượng.' : 'Đã thêm đối tượng.');
      };
    },
  });
}

function renderOpeningBalances(container, ctx, state, uiState, e) {
  const warehouses = state.warehouses || [];
  if (warehouses.length === 0) {
    container.innerHTML =
      '<div class="panel"><div class="panel-body tc muted empty-cell">Vui lòng tạo ít nhất 1 Kho hàng trước khi nhập số dư đầu kỳ.</div></div>';
    return;
  }

  const obState =
    uiState.opening ||
    (uiState.opening = {
      warehouseId: warehouses[0].id,
      prodWhFilter: 'MATCH_CUR',
      search: '',
      onlyNonZero: false,
      page: 1,
      draftByWh: {},
      hydratedTemp: false,
    });
  if (!obState.draftByWh) obState.draftByWh = {};
  if (!obState.prodWhFilter) obState.prodWhFilter = 'MATCH_CUR';

  if (!obState.hydratedTemp) {
    const savedTemp = readOpeningTempDraft();
    Object.keys(savedTemp).forEach((whId) => {
      if (!obState.draftByWh[whId] && warehouses.some((w) => w.id === whId)) {
        obState.draftByWh[whId] = {
          docDate: savedTemp[whId].docDate || Format.firstDayOfMonthISO(),
          lines: savedTemp[whId].lines || {},
          dirty: true,
        };
      }
    });
    obState.hydratedTemp = true;
  }

  if (!warehouses.some((w) => w.id === obState.warehouseId)) {
    obState.warehouseId = warehouses[0].id;
  }

  function ensureWhDraft(whId) {
    if (obState.draftByWh[whId]) return obState.draftByWh[whId];
    const dkDoc = (state.documents || []).find(
      (d) => d.type === 'DK' && d.status === 'APPROVED' && d.warehouseId === whId
    );
    const map = {};
    if (dkDoc && Array.isArray(dkDoc.lines)) {
      dkDoc.lines.forEach((ln) => {
        map[ln.productId] = {
          qty: Number(ln.qty) || 0,
          unitPrice: Number(ln.unitPrice) || 0,
          note: ln.note || '',
        };
      });
    }
    obState.draftByWh[whId] = {
      docDate: dkDoc && dkDoc.docDate ? dkDoc.docDate : Format.firstDayOfMonthISO(),
      lines: map,
      dirty: false,
    };
    return obState.draftByWh[whId];
  }

  const curDraft = ensureWhDraft(obState.warehouseId);

  function getDirtyWarehouseIds() {
    return Object.keys(obState.draftByWh).filter(
      (whId) => obState.draftByWh[whId] && obState.draftByWh[whId].dirty && warehouses.some((w) => w.id === whId)
    );
  }

  const warehousesById = {};
  warehouses.forEach((w) => {
    warehousesById[w.id] = w;
  });

  const whOptions = warehouses
    .map((w) => {
      const isDirtyWh = obState.draftByWh[w.id] && obState.draftByWh[w.id].dirty;
      return `<option value="${e(w.id)}" ${obState.warehouseId === w.id ? 'selected' : ''}>${e(w.name)}${isDirtyWh ? ' · (chưa lưu)' : ''}</option>`;
    })
    .join('');

  const prodWhFilterOptions = [
    `<option value="MATCH_CUR" ${obState.prodWhFilter === 'MATCH_CUR' ? 'selected' : ''}>Đúng kho / hãng đang chọn</option>`,
    `<option value="ALL" ${obState.prodWhFilter === 'ALL' ? 'selected' : ''}>Tất cả kho / hãng</option>`,
  ]
    .concat(
      warehouses.map(
        (w) => `<option value="${e(w.id)}" ${obState.prodWhFilter === w.id ? 'selected' : ''}>${e(w.name)}</option>`
      )
    )
    .join('');

  const searchNorm = Format.normalizeText(obState.search || '');
  const products = state.products || [];

  function calcSummary() {
    let count = 0;
    let totalQty = 0;
    let totalVal = 0;
    products.forEach((p) => {
      const d = curDraft.lines[p.id];
      if (!d) return;
      const q = Number(d.qty) || 0;
      const pr = Number(d.unitPrice) || 0;
      if (q > 0) {
        count++;
        totalQty = Math.round((totalQty + q) * 1000) / 1000;
        totalVal += Math.round(q * pr);
      }
    });
    return { count, totalQty, totalVal };
  }

  const filtered = products.filter((p) => {
    const entry = curDraft.lines[p.id];
    const q = entry ? Number(entry.qty) || 0 : 0;
    if (obState.onlyNonZero && q <= 0) return false;
    if (obState.prodWhFilter === 'MATCH_CUR') {
      if (p.defaultWarehouseId !== obState.warehouseId && q <= 0) return false;
    } else if (obState.prodWhFilter !== 'ALL') {
      if (p.defaultWarehouseId !== obState.prodWhFilter) return false;
    }
    if (searchNorm) {
      const whName = (warehousesById[p.defaultWarehouseId] || {}).name || '';
      const hay = Format.normalizeText(
        `${p.sku} ${p.name} ${p.altName || ''} ${p.unit} ${whName} ${p.locationShelf || ''} ${p.locationBox || ''}`
      );
      if (!hay.includes(searchNorm)) return false;
    }
    return true;
  });

  const pg = UI.paginate(filtered, obState.page, 30);
  obState.page = pg.page;
  const summary = calcSummary();
  const dirtyWhIds = getDirtyWarehouseIds();
  const saveBtnLabel =
    dirtyWhIds.length > 1 ? `Lưu số dư đầu kỳ (${dirtyWhIds.length} kho)` : 'Lưu số dư đầu kỳ';

  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">${Icons.svg('clipboardCheck', 17)}<span>Bảng nhập Số dư đầu kỳ (${filtered.length}/${products.length})</span></h2>
        <div class="toolbar-group">
          <button class="btn btn-sm" id="ob-add-wh">${Icons.svg('warehouse', 14)} Thêm kho mới</button>
          <button class="btn btn-sm" id="ob-add-product">${Icons.svg('plus', 14)} Thêm mặt hàng</button>
          <button class="btn btn-primary btn-sm" id="ob-save-btn">${Icons.svg('check', 14)} <span id="ob-save-label">${saveBtnLabel}</span></button>
        </div>
      </div>
      <div class="panel-body">
        <div class="toolbar filter-surface">
          <div class="toolbar-group">
            <div class="field w-wh-field">
              <label class="field-label">Kho nhập số dư</label>
              <select class="select select-sm" id="ob-wh">${whOptions}</select>
            </div>
            <div class="field w-wh-field">
              <label class="field-label">Phân loại kho / hãng</label>
              <select class="select select-sm" id="ob-prod-wh">${prodWhFilterOptions}</select>
            </div>
            <div class="field w-date-field">
              <label class="field-label">Ngày chốt đầu kỳ</label>
              <input class="input input-sm" type="date" id="ob-date" value="${e(curDraft.docDate)}" />
            </div>
            <div class="field w-search-field">
              <label class="field-label">Tìm mã / tên hàng</label>
              <div class="search-wrap">
                ${Icons.svg('search', 14)}
                <input class="input input-sm" id="ob-search" placeholder="Mã, tên kỹ thuật, truyền thống..." value="${e(obState.search)}" />
              </div>
            </div>
          </div>
          <div class="toolbar-group align-end">
            <label class="checkbox-label">
              <input type="checkbox" id="ob-nonzero" ${obState.onlyNonZero ? 'checked' : ''} />
              <span>Chỉ hiện mã có SL &gt; 0</span>
            </label>
          </div>
        </div>

        <div class="toolbar toolbar-compact">
          <div class="toolbar-group text-sm" id="ob-summary">
            <span>Đã nhập: <strong class="tnum">${summary.count}</strong> mã</span>
            <span>·</span>
            <span>Tổng SL: <strong class="tnum">${Format.formatQty(summary.totalQty)}</strong></span>
            <span>·</span>
            <span>Tổng giá trị: <strong class="text-navy tnum">${Format.formatMoney(summary.totalVal)} đ</strong></span>
          </div>
          <div id="ob-dirty-badge">
            ${
              dirtyWhIds.length > 0
                ? `<span class="badge badge-warning">Chưa lưu (${dirtyWhIds.length} kho — bấm Lưu 1 lần để lưu hết)</span>`
                : '<span class="badge badge-success">Đã đồng bộ sổ kho</span>'
            }
          </div>
        </div>

        <div class="table-wrap table-wrap-sticky">
          <table class="erp-table">
            <thead>
              <tr>
                <th class="col-sticky-1 tc">STT</th>
                <th class="col-sticky-2 tl">Mã hàng</th>
                <th>Tên kỹ thuật</th>
                <th>Tên truyền thống</th>
                <th class="tc" style="width:62px">ĐVT</th>
                <th style="width:125px">Kho / Hãng</th>
                <th class="tr" style="width:108px">SL đầu kỳ</th>
                <th class="tr" style="width:128px">Đơn giá đầu kỳ</th>
                <th class="tr" style="width:122px">Thành tiền</th>
                <th style="width:145px">Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              ${
                products.length === 0
                  ? '<tr><td colspan="10" class="tc muted empty-cell">Chưa có mặt hàng nào. Bấm <strong>+ Thêm mặt hàng</strong> ở trên để tạo hàng hóa trước.</td></tr>'
                  : filtered.length === 0
                    ? '<tr><td colspan="10" class="tc muted empty-cell">Chưa có mặt hàng nào thuộc phân loại kho/hãng này. Đổi mục <strong>Phân loại kho / hãng → Tất cả kho / hãng</strong> hoặc bấm <strong>+ Thêm mặt hàng</strong>.</td></tr>'
                    : pg.items
                        .map((p, idx) => {
                          const whObj = warehousesById[p.defaultWarehouseId];
                          const d = curDraft.lines[p.id];
                          const qtyVal = d && d.qty > 0 ? d.qty : '';
                          const priceVal = d ? d.unitPrice : p.refImportPrice || 0;
                          const lineTotal =
                            d && d.qty > 0 ? Math.round((Number(d.qty) || 0) * (Number(d.unitPrice) || 0)) : 0;
                          const noteVal = d ? d.note || '' : '';
                          return `
                    <tr>
                      <td class="col-sticky-1 tc muted tnum">${pg.startIdx + idx + 1}</td>
                      <td class="col-sticky-2 cell-truncate" title="${e(p.sku)}"><button class="sku-link mono" data-ob-stock="${e(p.id)}">${e(p.sku)}</button></td>
                      <td class="fw-600 cell-truncate col-w-tech" title="${e(p.name)}">${e(p.name)}</td>
                      <td class="cell-truncate col-w-alt" title="${e(p.altName || '')}">${p.altName ? e(p.altName) : '<span class="muted">—</span>'}</td>
                      <td class="tc">${e(p.unit)}</td>
                      <td class="cell-truncate" title="${e(whObj ? whObj.name : '—')}">${e(whObj ? whObj.name : '—')}</td>
                      <td>
                        <input class="input input-sm num ob-qty" type="number" min="0" step="any"
                          data-pid="${e(p.id)}" value="${qtyVal}" placeholder="0" />
                      </td>
                      <td>
                        <input class="input input-sm num ob-price" type="number" min="0" step="any"
                          data-pid="${e(p.id)}" value="${priceVal || ''}" placeholder="${p.refImportPrice || 0}" />
                      </td>
                      <td class="tr fw-700" data-ob-total="${e(p.id)}">${Format.formatMoney(lineTotal)}</td>
                      <td>
                        <input class="input input-sm ob-note" type="text"
                          data-pid="${e(p.id)}" value="${e(noteVal)}" placeholder="Ghi chú..." />
                      </td>
                    </tr>`;
                        })
                        .join('')
              }
            </tbody>
          </table>
        </div>
        ${UI.renderPagerHTML('ob-pager', pg)}
      </div>
    </div>`;

  function refreshLiveSummary() {
    const s = calcSummary();
    const dIds = getDirtyWarehouseIds();
    const sumEl = container.querySelector('#ob-summary');
    if (sumEl) {
      sumEl.innerHTML = `
        <span>Đã nhập: <strong class="tnum">${s.count}</strong> mã</span>
        <span>·</span>
        <span>Tổng SL: <strong class="tnum">${Format.formatQty(s.totalQty)}</strong></span>
        <span>·</span>
        <span>Tổng giá trị: <strong class="text-navy tnum">${Format.formatMoney(s.totalVal)} đ</strong></span>`;
    }
    const badgeEl = container.querySelector('#ob-dirty-badge');
    if (badgeEl) {
      badgeEl.innerHTML =
        dIds.length > 0
          ? `<span class="badge badge-warning">Chưa lưu (${dIds.length} kho — bấm Lưu 1 lần để lưu hết)</span>`
          : '<span class="badge badge-success">Đã đồng bộ sổ kho</span>';
    }
    const lblEl = container.querySelector('#ob-save-label');
    if (lblEl) {
      lblEl.textContent = dIds.length > 1 ? `Lưu số dư đầu kỳ (${dIds.length} kho)` : 'Lưu số dư đầu kỳ';
    }
    writeOpeningTempDraft(obState.draftByWh);
  }

  function ensureDraftEntry(pid) {
    if (!curDraft.lines[pid]) {
      const prod = products.find((x) => x.id === pid);
      curDraft.lines[pid] = {
        qty: 0,
        unitPrice: prod ? Number(prod.refImportPrice) || 0 : 0,
        note: '',
      };
    }
    return curDraft.lines[pid];
  }

  container.querySelectorAll('.ob-qty').forEach((inp) => {
    inp.onfocus = () => {
      if (typeof inp.select === 'function') inp.select();
    };
    inp.oninput = () => {
      const pid = inp.getAttribute('data-pid');
      const entry = ensureDraftEntry(pid);
      const qty = Math.max(0, Number(inp.value) || 0);
      entry.qty = qty;
      const priceInp = container.querySelector(`.ob-price[data-pid="${pid}"]`);
      if (qty > 0 && !(Number(entry.unitPrice) > 0) && priceInp) {
        const prod = products.find((x) => x.id === pid);
        const suggested = prod ? Number(prod.refImportPrice) || 0 : 0;
        if (suggested > 0) {
          entry.unitPrice = suggested;
          priceInp.value = String(suggested);
        }
      }
      curDraft.dirty = true;
      const totalEl = container.querySelector(`[data-ob-total="${pid}"]`);
      if (totalEl) totalEl.textContent = Format.formatMoney(Math.round(qty * (Number(entry.unitPrice) || 0)));
      refreshLiveSummary();
    };
  });

  container.querySelectorAll('.ob-price').forEach((inp) => {
    inp.onfocus = () => {
      if (typeof inp.select === 'function') inp.select();
    };
    inp.oninput = () => {
      const pid = inp.getAttribute('data-pid');
      const entry = ensureDraftEntry(pid);
      entry.unitPrice = Math.max(0, Number(inp.value) || 0);
      curDraft.dirty = true;
      const totalEl = container.querySelector(`[data-ob-total="${pid}"]`);
      if (totalEl) totalEl.textContent = Format.formatMoney(Math.round((Number(entry.qty) || 0) * entry.unitPrice));
      refreshLiveSummary();
    };
  });

  container.querySelectorAll('.ob-note').forEach((inp) => {
    inp.oninput = () => {
      const pid = inp.getAttribute('data-pid');
      const entry = ensureDraftEntry(pid);
      entry.note = inp.value;
      curDraft.dirty = true;
      refreshLiveSummary();
    };
  });

  UI.bindPager(container, 'ob-pager', (p) => {
    obState.page = p;
    ctx.rerender();
  });

  const whSel = container.querySelector('#ob-wh');
  if (whSel) {
    whSel.onchange = () => {
      obState.warehouseId = whSel.value;
      obState.page = 1;
      ctx.rerender();
    };
  }

  const prodWhSel = container.querySelector('#ob-prod-wh');
  if (prodWhSel) {
    prodWhSel.onchange = () => {
      obState.prodWhFilter = prodWhSel.value;
      obState.page = 1;
      ctx.rerender();
    };
  }

  const dateInp = container.querySelector('#ob-date');
  if (dateInp) {
    dateInp.onchange = () => {
      curDraft.docDate = dateInp.value;
      curDraft.dirty = true;
      refreshLiveSummary();
    };
  }

  const searchInp = container.querySelector('#ob-search');
  if (searchInp) {
    searchInp.oninput = () => {
      obState.search = searchInp.value;
      obState.page = 1;
      ctx.rerenderKeepFocus('ob-search', searchInp.selectionStart);
    };
  }

  const nzChk = container.querySelector('#ob-nonzero');
  if (nzChk) {
    nzChk.onchange = () => {
      obState.onlyNonZero = nzChk.checked;
      obState.page = 1;
      ctx.rerender();
    };
  }

  container.querySelector('#ob-add-wh').onclick = () => openWarehouseModal(ctx, null);
  container.querySelector('#ob-add-product').onclick = () => openProductModal(ctx, null, obState.warehouseId);

  container.querySelectorAll('[data-ob-stock]').forEach((btn) => {
    btn.onclick = () => {
      ctx.openStockCard(btn.getAttribute('data-ob-stock'), obState.warehouseId);
    };
  });

  container.querySelector('#ob-save-btn').onclick = () => {
    const targets = getDirtyWarehouseIds();
    const saveIds = targets.length > 0 ? targets : [obState.warehouseId];
    const batch = {};
    saveIds.forEach((whId) => {
      const d = ensureWhDraft(whId);
      batch[whId] = { docDate: d.docDate, lines: d.lines };
    });

    const probe = JSON.parse(JSON.stringify(ctx.state));
    const checkRes = applyOpeningBalancesBatch(probe, batch);
    if (!checkRes.ok) {
      UI.toast(checkRes.error, 'error', 5200);
      return;
    }

    obState.draftByWh = {};
    clearOpeningTempDraft();
    ctx.mutateState(
      (draft) => {
        const res = applyOpeningBalancesBatch(draft, batch);
        if (res.ok) {
          ctx.pushAudit(
            draft,
            'SỐ DƯ ĐẦU KỲ',
            'DK',
            saveIds.length > 1 ? `${saveIds.length} KHO` : saveIds[0],
            `Lưu số dư đầu kỳ (${res.whName}): ${res.count} mã, giá trị ${Format.formatMoney(res.totalValue)} đ`
          );
        }
      },
      checkRes.whCount > 1
        ? `Đã lưu số dư đầu kỳ cho ${checkRes.whCount} kho (${checkRes.count} mã hàng).`
        : `Đã lưu số dư đầu kỳ (${checkRes.count} mã hàng).`
    );
  };
}

export const CatalogPage = {
  render: renderCatalog,
  clearOpeningTempDraft,
  applyOpeningBalancesBatch,
  applyOpeningBalances,
};
