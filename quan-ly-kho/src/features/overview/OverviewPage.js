import { Format } from '../../core/format.js';
import { Ledger } from '../../core/ledger.js';
import { Icons } from '../../ui/icons.js';
import { UI } from '../../ui/primitives.js';

export function renderOverview(container, ctx) {
  const { state, ledger } = ctx;
  const e = Format.escapeHTML;
  const uiState =
    ctx.viewState.dashboard ||
    (ctx.viewState.dashboard = {
      alertFilter: 'ALL',
      warehouseId: 'ALL',
      search: '',
      page: 1,
    });

  const warehousesById = {};
  (state.warehouses || []).forEach((w) => {
    warehousesById[w.id] = w;
  });

  const totalSkus = (state.products || []).length;
  let totalStockValue = 0;
  let totalStockQty = 0;
  Object.keys(ledger.byProduct).forEach((pid) => {
    totalStockValue += ledger.byProduct[pid].value || 0;
    totalStockQty += ledger.byProduct[pid].qty || 0;
  });

  const curMonthPrefix = Format.todayISO().slice(0, 7);
  let monthPN = 0;
  let monthPX = 0;
  (state.documents || []).forEach((d) => {
    if (d.status !== 'APPROVED') return;
    if (String(d.docDate || '').startsWith(curMonthPrefix)) {
      if (d.type === 'PN') monthPN++;
      if (d.type === 'PX') monthPX++;
    }
  });

  const rows = (state.products || []).map((p) => {
    const stockInfo = Ledger.getStockInfo(ledger, uiState.warehouseId, p.id);
    const alertInfo = Ledger.evaluateAlertStatus(p, stockInfo.qty, state.settings);
    const wh = warehousesById[p.defaultWarehouseId];
    return {
      product: p,
      qty: stockInfo.qty,
      alert: alertInfo,
      warehouseName:
        uiState.warehouseId === 'ALL'
          ? wh
            ? wh.name
            : '—'
          : (warehousesById[uiState.warehouseId] || {}).name || '—',
    };
  });

  const countCritical = rows.filter((r) => r.alert.code === 'CRITICAL').length;
  const countLow = rows.filter((r) => r.alert.code === 'LOW').length;
  const countNeedBuy = rows.filter((r) => r.alert.needsPurchase).length;
  const countSafe = rows.filter((r) => r.alert.code === 'SAFE').length;

  const searchNorm = Format.normalizeText(uiState.search || '');
  const filteredRows = rows
    .filter((r) => {
      if (uiState.alertFilter === 'NEED_BUY' && !r.alert.needsPurchase) return false;
      if (uiState.alertFilter === 'CRITICAL' && r.alert.code !== 'CRITICAL') return false;
      if (uiState.alertFilter === 'LOW' && r.alert.code !== 'LOW') return false;
      if (uiState.alertFilter === 'SAFE' && r.alert.code !== 'SAFE') return false;
      if (searchNorm) {
        const hay = Format.normalizeText(
          `${r.product.sku} ${r.product.name} ${r.product.altName || ''} ${r.product.locationShelf || ''} ${r.product.locationBox || ''}`
        );
        if (!hay.includes(searchNorm)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.alert.priority !== b.alert.priority) return a.alert.priority - b.alert.priority;
      return a.qty - b.qty;
    });

  const whOptions = ['<option value="ALL">Tất cả kho</option>']
    .concat(
      (state.warehouses || []).map(
        (w) => `<option value="${e(w.id)}" ${uiState.warehouseId === w.id ? 'selected' : ''}>${e(w.name)}</option>`
      )
    )
    .join('');

  const dashPg = UI.paginate(filteredRows, uiState.page, 25);
  uiState.page = dashPg.page;

  const recentDocs = (state.documents || [])
    .slice()
    .sort((a, b) =>
      (String(b.docDate || '') + String(b.createdAt || '')).localeCompare(
        String(a.docDate || '') + String(a.createdAt || '')
      )
    )
    .slice(0, 5);

  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-top">
          <span>Tổng mã hàng</span>
          <span class="stat-icon stat-icon-brand">${Icons.svg('package', 16)}</span>
        </div>
        <div class="stat-value">${Format.formatMoney(totalSkus)}</div>
        <div class="stat-foot">Tổng tồn: ${Format.formatQty(totalStockQty)} đơn vị</div>
      </div>

      <div class="stat-card">
        <div class="stat-top">
          <span>Giá trị tồn kho</span>
          <span class="stat-icon stat-icon-emerald">${Icons.svg('barChart', 16)}</span>
        </div>
        <div class="stat-value">${Format.formatMoney(totalStockValue)} đ</div>
        <div class="stat-foot">Theo giá bình quân gia quyền</div>
      </div>

      <div class="stat-card">
        <div class="stat-top">
          <span>Phiếu tháng ${curMonthPrefix.slice(5, 7)}</span>
          <span class="stat-icon stat-icon-navy">${Icons.svg('repeat', 16)}</span>
        </div>
        <div class="stat-value">${monthPN + monthPX} phiếu</div>
        <div class="stat-foot">
          <strong class="text-success">${monthPN} Nhập</strong> · <strong class="text-danger">${monthPX} Xuất</strong>
        </div>
      </div>

      <div class="stat-card ${countCritical > 0 ? 'stat-card-alert' : ''}">
        <div class="stat-top">
          <span>Cần nhập thêm</span>
          <span class="stat-icon stat-icon-danger">${Icons.svg('alert', 16)}</span>
        </div>
        <div class="stat-value ${countCritical > 0 ? 'text-danger' : 'text-success'}">${countNeedBuy} mã</div>
        <div class="stat-foot">
          <span class="badge badge-danger badge-compact">${countCritical} Cần nhập</span>
          <span class="badge badge-warning badge-compact">${countLow} Sắp hết</span>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">
          ${Icons.svg('alert', 17)}
          <span>Tồn kho &amp; Cảnh báo</span>
        </h2>
        <button class="btn btn-sm btn-primary" id="btn-quick-need-buy">${Icons.svg('plus', 14)} Nhập bù tất cả mã thiếu</button>
      </div>
      <div class="panel-body">
        <div class="toolbar">
          <div class="filter-pills" id="dash-alert-pills">
            <button class="pill-btn ${uiState.alertFilter === 'ALL' ? 'active' : ''}" data-filter="ALL">Tất cả (${rows.length})</button>
            <button class="pill-btn ${uiState.alertFilter === 'NEED_BUY' ? 'active' : ''}" data-filter="NEED_BUY">Cần mua (${countNeedBuy})</button>
            <button class="pill-btn pill-danger ${uiState.alertFilter === 'CRITICAL' ? 'active' : ''}" data-filter="CRITICAL">Cần nhập (${countCritical})</button>
            <button class="pill-btn pill-warning ${uiState.alertFilter === 'LOW' ? 'active' : ''}" data-filter="LOW">Sắp hết (${countLow})</button>
            <button class="pill-btn pill-success ${uiState.alertFilter === 'SAFE' ? 'active' : ''}" data-filter="SAFE">An toàn (${countSafe})</button>
          </div>
          <div class="toolbar-group">
            <select class="select select-sm w-wh-select" id="dash-wh-select">${whOptions}</select>
            <div class="search-wrap">
              ${Icons.svg('search', 14)}
              <input class="input input-sm w-search-md" id="dash-search" placeholder="Tìm mã, tên kỹ thuật, truyền thống..." value="${e(uiState.search)}" />
            </div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th style="width:118px">Mã hàng</th>
                <th>Tên kỹ thuật</th>
                <th>Tên truyền thống</th>
                <th class="tc" style="width:62px">ĐVT</th>
                <th>Kho / Vị trí</th>
                <th class="tr" style="width:82px">Tồn</th>
                <th class="tc" style="width:96px">Trạng thái</th>
                <th class="tc" style="width:134px">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredRows.length === 0
                  ? '<tr><td colspan="8" class="tc muted empty-cell">Không có mặt hàng nào.</td></tr>'
                  : dashPg.items
                      .map((r) => {
                        const p = r.product;
                        const locStr = `${r.warehouseName} · ${Format.formatLocation(p)}`;
                        const qtyColorClass =
                          r.alert.code === 'CRITICAL'
                            ? 'text-danger'
                            : r.alert.code === 'LOW'
                              ? 'text-warning'
                              : '';
                        return `
                    <tr class="${r.alert.rowClass}">
                      <td><button class="sku-link mono" data-stockcard="${e(p.id)}">${e(p.sku)}</button></td>
                      <td class="fw-600 cell-truncate col-w-tech" title="${e(p.name)}">${e(p.name)}</td>
                      <td class="cell-truncate col-w-alt" title="${e(p.altName || '')}">${p.altName ? e(p.altName) : '<span class="muted">—</span>'}</td>
                      <td class="tc">${e(p.unit)}</td>
                      <td class="cell-truncate col-w-loc" title="${e(locStr)}">${e(r.warehouseName)} · <span class="muted">${e(Format.formatLocation(p))}</span></td>
                      <td class="tr fw-700 ${qtyColorClass}">${Format.formatQty(r.qty)}</td>
                      <td class="tc"><span class="badge ${r.alert.badgeClass}">${e(r.alert.label)}</span></td>
                      <td class="tc">
                        <div class="toolbar-group toolbar-center-tight">
                          <button class="btn btn-xs" data-stockcard="${e(p.id)}">Thẻ kho</button>
                          ${r.alert.needsPurchase ? `<button class="btn btn-xs btn-primary" data-reorder="${e(p.id)}">+ Nhập</button>` : ''}
                        </div>
                      </td>
                    </tr>`;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
        ${UI.renderPagerHTML('dash-pager', dashPg)}
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">Phiếu gần đây</h2>
        <button class="btn btn-sm" id="btn-goto-nxt">Xem Báo cáo N - X - T</button>
      </div>
      <div class="panel-body">
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr>
                <th>Số phiếu</th>
                <th>Loại</th>
                <th>Ngày</th>
                <th>Kho</th>
                <th class="tc">Trạng thái</th>
                <th class="tc" style="width:76px">Mở</th>
              </tr>
            </thead>
            <tbody>
              ${
                recentDocs.length === 0
                  ? '<tr><td colspan="6" class="tc muted empty-cell">Chưa có chứng từ phát sinh.</td></tr>'
                  : recentDocs
                      .map((d) => {
                        const typeMap = {
                          DK: 'Số dư đầu kỳ',
                          PN: 'Phiếu Nhập',
                          PX: 'Phiếu Xuất',
                          CK: 'Chuyển Kho',
                          KK: 'Kiểm Kê',
                        };
                        let whText = (warehousesById[d.warehouseId] || {}).name || '—';
                        if (d.type === 'CK') {
                          whText = `${(warehousesById[d.fromWarehouseId] || {}).name || '?'} → ${(warehousesById[d.toWarehouseId] || {}).name || '?'}`;
                        }
                        const stBadge =
                          d.status === 'APPROVED'
                            ? '<span class="badge badge-success">Đã duyệt</span>'
                            : d.status === 'CANCELLED'
                              ? '<span class="badge badge-danger">Đã hủy</span>'
                              : '<span class="badge badge-neutral">Nháp</span>';
                        return `
                    <tr>
                      <td class="fw-700 mono">${e(d.docNo)}</td>
                      <td>${e(typeMap[d.type] || d.type)}</td>
                      <td class="tnum">${Format.formatDateVN(d.docDate)}</td>
                      <td>${e(whText)}</td>
                      <td class="tc">${stBadge}</td>
                      <td class="tc"><button class="btn btn-xs" data-opendoc="${e(d.id)}" data-doctype="${e(d.type)}">Xem</button></td>
                    </tr>`;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>`;

  UI.bindPager(container, 'dash-pager', (p) => {
    uiState.page = p;
    ctx.rerender();
  });

  container.querySelectorAll('#dash-alert-pills [data-filter]').forEach((btn) => {
    btn.onclick = () => {
      uiState.alertFilter = btn.getAttribute('data-filter');
      uiState.page = 1;
      ctx.rerender();
    };
  });
  const whSel = container.querySelector('#dash-wh-select');
  if (whSel) {
    whSel.onchange = () => {
      uiState.warehouseId = whSel.value;
      uiState.page = 1;
      ctx.rerender();
    };
  }
  const searchInp = container.querySelector('#dash-search');
  if (searchInp) {
    searchInp.oninput = () => {
      uiState.search = searchInp.value;
      uiState.page = 1;
      ctx.rerenderKeepFocus('dash-search', searchInp.selectionStart);
    };
  }
  container.querySelectorAll('[data-stockcard]').forEach((btn) => {
    btn.onclick = () => {
      ctx.openStockCard(btn.getAttribute('data-stockcard'), uiState.warehouseId);
    };
  });
  container.querySelectorAll('[data-reorder]').forEach((btn) => {
    btn.onclick = () => {
      const pid = btn.getAttribute('data-reorder');
      const row = rows.find((r) => r.product.id === pid);
      if (row) {
        ctx.openQuickPNFromProducts([
          { product: row.product, suggestedQty: Math.max(1, row.alert.suggestedOrderQty) },
        ]);
      }
    };
  });
  const quickNeedBtn = container.querySelector('#btn-quick-need-buy');
  if (quickNeedBtn) {
    quickNeedBtn.onclick = () => {
      const items = rows
        .filter((r) => r.alert.needsPurchase)
        .map((r) => ({ product: r.product, suggestedQty: Math.max(1, r.alert.suggestedOrderQty) }));
      if (items.length === 0) {
        UI.toast('Tất cả mặt hàng đều đang đủ tồn.', 'success');
        return;
      }
      ctx.openQuickPNFromProducts(items);
    };
  }
  container.querySelectorAll('[data-opendoc]').forEach((btn) => {
    btn.onclick = () => {
      ctx.navigateAndOpenDoc(btn.getAttribute('data-doctype'), btn.getAttribute('data-opendoc'));
    };
  });
  const gotoNxt = container.querySelector('#btn-goto-nxt');
  if (gotoNxt) {
    gotoNxt.onclick = () => {
      ctx.navigate('reports');
    };
  }
}

export const OverviewPage = { render: renderOverview };
