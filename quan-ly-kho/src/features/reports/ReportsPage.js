import { Format } from '../../core/format.js';
import { Ledger } from '../../core/ledger.js';
import { Excel } from '../../services/excel.js';
import { Icons } from '../../ui/icons.js';
import { UI } from '../../ui/primitives.js';
import { renderAuditLogs } from '../vouchers/VouchersPage.js';

export function renderReports(container, ctx) {
  const { state } = ctx;
  const e = Format.escapeHTML;
  const uiState =
    ctx.viewState.reports ||
    (ctx.viewState.reports = {
      tab: 'nxt',
      fromDate: Format.firstDayOfMonthISO(),
      toDate: Format.todayISO(),
      warehouseId: 'ALL',
      search: '',
      includeTransfers: true,
      page: 1,
    });

  const tab = uiState.tab === 'audit' ? 'audit' : 'nxt';
  container.innerHTML = `
    <div class="subtabs" id="rep-subtabs">
      <button class="subtab-btn ${tab === 'nxt' ? 'active' : ''}" data-rtab="nxt">Tổng hợp Nhập - Xuất - Tồn</button>
      <button class="subtab-btn ${tab === 'audit' ? 'active' : ''}" data-rtab="audit">Lịch sử thao tác (${(state.auditLogs || []).length})</button>
    </div>
    <div id="rep-tab-body"></div>`;

  container.querySelectorAll('#rep-subtabs [data-rtab]').forEach((btn) => {
    btn.onclick = () => {
      uiState.tab = btn.getAttribute('data-rtab');
      ctx.rerender();
    };
  });

  const bodyEl = container.querySelector('#rep-tab-body');
  if (tab === 'audit') {
    renderAuditLogs(bodyEl, ctx);
    return;
  }

  const report = Ledger.computeNXTReport(state, uiState);
  const nxtPg = UI.paginate(report.rows, uiState.page, 50);
  uiState.page = nxtPg.page;
  const warehousesById = {};
  (state.warehouses || []).forEach((w) => {
    warehousesById[w.id] = w;
  });

  const whOptions = ['<option value="ALL">Tất cả các kho</option>']
    .concat(
      (state.warehouses || []).map(
        (w) => `<option value="${e(w.id)}" ${uiState.warehouseId === w.id ? 'selected' : ''}>${e(w.name)}</option>`
      )
    )
    .join('');

  const currentWhName =
    uiState.warehouseId === 'ALL' ? 'Tất cả các kho' : (warehousesById[uiState.warehouseId] || {}).name || '—';

  bodyEl.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">
          ${Icons.svg('barChart', 17)}
          <span>Báo cáo Tổng hợp N - X - T</span>
        </h2>
        <div class="toolbar-group">
          <button class="btn btn-primary btn-sm" id="btn-export-nxt-xlsx">
            ${Icons.svg('fileSpreadsheet', 14)} Xuất Excel (.xlsx)
          </button>
        </div>
      </div>
      <div class="panel-body">
        <div class="toolbar filter-surface">
          <div class="toolbar-group">
            <div class="field w-date-field">
              <label class="field-label">Từ ngày</label>
              <input class="input input-sm" type="date" id="nxt-from" value="${e(uiState.fromDate)}" />
            </div>
            <div class="field w-date-field">
              <label class="field-label">Đến ngày</label>
              <input class="input input-sm" type="date" id="nxt-to" value="${e(uiState.toDate)}" />
            </div>
            <div class="field w-wh-field">
              <label class="field-label">Kho</label>
              <select class="select select-sm" id="nxt-wh">${whOptions}</select>
            </div>
            <div class="field w-search-field">
              <label class="field-label">Tìm hàng hóa / Kệ-Hộp</label>
              <div class="search-wrap">
                ${Icons.svg('search', 14)}
                <input class="input input-sm" id="nxt-search" placeholder="Mã, tên kỹ thuật, truyền thống..." value="${e(uiState.search)}" />
              </div>
            </div>
          </div>

          <div class="toolbar-group align-end">
            <button class="btn btn-xs" id="nxt-preset-this">Tháng này</button>
            <button class="btn btn-xs" id="nxt-preset-prev">Tháng trước</button>
            <button class="btn btn-xs" id="nxt-preset-year">Từ đầu năm</button>
          </div>
        </div>

        <div class="table-wrap table-wrap-sticky">
          <table class="erp-table nxt-table">
            <thead>
              <tr class="tier-1">
                <th rowspan="2" class="col-sticky-1 tc">STT</th>
                <th rowspan="2" class="col-sticky-2 tl">Mã hàng</th>
                <th rowspan="2" class="tl">Tên kỹ thuật</th>
                <th rowspan="2" class="tl">Tên truyền thống</th>
                <th rowspan="2" class="tc nxt-col-unit">ĐVT</th>
                <th colspan="2" class="col-open">Tồn đầu</th>
                <th colspan="2" class="col-in">Nhập</th>
                <th colspan="2" class="col-out">Xuất</th>
                <th colspan="3" class="col-close">Tồn cuối</th>
              </tr>
              <tr class="tier-2">
                <th class="col-open">SL</th>
                <th class="col-open">Đơn giá</th>
                <th class="col-in">SL</th>
                <th class="col-in">Đơn giá</th>
                <th class="col-out">SL</th>
                <th class="col-out">Đơn giá</th>
                <th class="col-close">SL</th>
                <th class="col-close">Đơn giá</th>
                <th class="col-close">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              ${
                report.rows.length === 0
                  ? '<tr><td colspan="14" class="tc muted empty-cell">Không có mặt hàng nào khớp bộ lọc báo cáo.</td></tr>'
                  : nxtPg.items
                      .map((r, idx) => {
                        const p = r.product;
                        return `
                    <tr class="clickable-row" data-nxt-pid="${e(p.id)}" title="Vị trí: ${e(Format.formatLocation(p))} — Bấm để xem Thẻ kho">
                      <td class="col-sticky-1 tc muted tnum">${nxtPg.startIdx + idx + 1}</td>
                      <td class="col-sticky-2 mono fw-700 text-brand cell-truncate" title="${e(p.sku)}">${e(p.sku)}</td>
                      <td class="fw-600 cell-truncate nxt-col-tech" title="${e(p.name)}">${e(p.name)}</td>
                      <td class="cell-truncate nxt-col-alt" title="${e(p.altName || '')}">${p.altName ? e(p.altName) : '<span class="muted">—</span>'}</td>
                      <td class="tc">${e(p.unit)}</td>
                      <td class="tr">${Format.formatQty(r.openQty)}</td>
                      <td class="tr muted">${r.openQty > 0 ? Format.formatMoney(r.openPrice) : '0'}</td>
                      <td class="tr text-success ${r.inQty > 0 ? 'fw-700' : ''}">${Format.formatQty(r.inQty)}</td>
                      <td class="tr muted">${r.inQty > 0 ? Format.formatMoney(r.inPrice) : '0'}</td>
                      <td class="tr text-danger ${r.outQty > 0 ? 'fw-700' : ''}">${Format.formatQty(r.outQty)}</td>
                      <td class="tr muted">${r.outQty > 0 ? Format.formatMoney(r.outPrice) : '0'}</td>
                      <td class="tr fw-700">${Format.formatQty(r.closeQty)}</td>
                      <td class="tr">${r.closeQty > 0 ? Format.formatMoney(r.closePrice) : '0'}</td>
                      <td class="tr fw-700 nxt-close-val">${Format.formatMoney(r.closeValue)}</td>
                    </tr>`;
                      })
                      .join('')
              }
            </tbody>
            <tfoot>
              <tr class="total-row">
                <td colspan="5" class="tc">TỔNG CỘNG (${report.rows.length} mã hàng)</td>
                <td class="tr">${Format.formatQty(report.totals.openQty)}</td>
                <td class="tc muted">—</td>
                <td class="tr text-success">${Format.formatQty(report.totals.inQty)}</td>
                <td class="tc muted">—</td>
                <td class="tr text-danger">${Format.formatQty(report.totals.outQty)}</td>
                <td class="tc muted">—</td>
                <td class="tr">${Format.formatQty(report.totals.closeQty)}</td>
                <td class="tc muted">—</td>
                <td class="tr text-navy nxt-grand-total">${Format.formatMoney(report.totals.closeValue)} đ</td>
              </tr>
            </tfoot>
          </table>
        </div>
        ${UI.renderPagerHTML('nxt-pager', nxtPg)}
      </div>
    </div>`;

  UI.bindPager(bodyEl, 'nxt-pager', (p) => {
    uiState.page = p;
    ctx.rerender();
  });

  container.querySelector('#nxt-from').onchange = (ev) => {
    uiState.fromDate = ev.target.value;
    uiState.page = 1;
    ctx.rerender();
  };
  container.querySelector('#nxt-to').onchange = (ev) => {
    uiState.toDate = ev.target.value;
    uiState.page = 1;
    ctx.rerender();
  };
  container.querySelector('#nxt-wh').onchange = (ev) => {
    uiState.warehouseId = ev.target.value;
    uiState.page = 1;
    ctx.rerender();
  };
  const searchInp = container.querySelector('#nxt-search');
  if (searchInp) {
    searchInp.oninput = () => {
      uiState.search = searchInp.value;
      uiState.page = 1;
      ctx.rerenderKeepFocus('nxt-search', searchInp.selectionStart);
    };
  }

  container.querySelector('#nxt-preset-this').onclick = () => {
    uiState.fromDate = Format.firstDayOfMonthISO();
    uiState.toDate = Format.todayISO();
    uiState.page = 1;
    ctx.rerender();
  };
  container.querySelector('#nxt-preset-prev').onclick = () => {
    const now = new Date(`${Format.todayISO()}T00:00:00`);
    const firstPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastPrev = new Date(now.getFullYear(), now.getMonth(), 0);
    const fmt = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    uiState.fromDate = fmt(firstPrev);
    uiState.toDate = fmt(lastPrev);
    uiState.page = 1;
    ctx.rerender();
  };
  container.querySelector('#nxt-preset-year').onclick = () => {
    uiState.fromDate = `${Format.todayISO().slice(0, 4)}-01-01`;
    uiState.toDate = Format.todayISO();
    uiState.page = 1;
    ctx.rerender();
  };

  container.querySelector('#btn-export-nxt-xlsx').onclick = () => {
    Excel.exportNXTToXlsx(report, {
      companyName: state.settings && state.settings.companyName,
      warehouseName: currentWhName,
    });
    UI.toast('Đã xuất báo cáo Excel N - X - T thành công.', 'success');
  };

  container.querySelectorAll('[data-nxt-pid]').forEach((tr) => {
    tr.onclick = () => {
      openStockCardModal(ctx, tr.getAttribute('data-nxt-pid'), {
        warehouseId: uiState.warehouseId,
        fromDate: uiState.fromDate,
        toDate: uiState.toDate,
      });
    };
  });
}

export function openStockCardModal(ctx, productId, initialOpts = {}) {
  const { state } = ctx;
  const e = Format.escapeHTML;
  const opts = {
    warehouseId: 'ALL',
    fromDate: Format.firstDayOfMonthISO(),
    toDate: Format.todayISO(),
    ...initialOpts,
  };

  function renderCardBody() {
    const card = Ledger.computeStockCard(state, productId, opts);
    const p = card.product || {};
    const whOpts = ['<option value="ALL">Tất cả các kho</option>']
      .concat(
        (state.warehouses || []).map(
          (w) => `<option value="${e(w.id)}" ${opts.warehouseId === w.id ? 'selected' : ''}>${e(w.name)}</option>`
        )
      )
      .join('');

    return `
      <div class="alert-banner alert-info stockcard-banner">
        <div>
          <div class="stockcard-title">${e(p.sku || '')} — ${e(p.name || '')}</div>
          ${p.altName ? `<div class="stockcard-alt">Tên truyền thống: <strong>${e(p.altName)}</strong></div>` : ''}
          <div class="text-xs">ĐVT: <strong>${e(p.unit || '')}</strong> · Vị trí: <strong>${e(Format.formatLocation(p))}</strong> ${p.locationNote ? `(${e(p.locationNote)})` : ''}</div>
        </div>
        <div class="toolbar-group">
          <select class="select select-sm w-wh-select" id="sc-wh">${whOpts}</select>
          <input class="input input-sm w-date-compact" type="date" id="sc-from" value="${e(opts.fromDate)}" />
          <input class="input input-sm w-date-compact" type="date" id="sc-to" value="${e(opts.toDate)}" />
        </div>
      </div>

      <div class="stats-grid stats-grid-compact">
        <div class="stat-card stat-card-compact">
          <div class="stat-top"><span>Tồn đầu kỳ</span></div>
          <div class="stat-value stat-value-sm">${Format.formatQty(card.openingQty)} ${e(p.unit || '')}</div>
          <div class="stat-foot">${Format.formatMoney(card.openingValue)} đ (Đơn giá: ${Format.formatMoney(card.openingAvgCost)})</div>
        </div>
        <div class="stat-card stat-card-compact">
          <div class="stat-top"><span>Tổng Nhập trong kỳ</span></div>
          <div class="stat-value stat-value-sm text-success">+${Format.formatQty(card.totalInQty)}</div>
          <div class="stat-foot">${Format.formatMoney(card.totalInValue)} đ</div>
        </div>
        <div class="stat-card stat-card-compact">
          <div class="stat-top"><span>Tổng Xuất trong kỳ</span></div>
          <div class="stat-value stat-value-sm text-danger">-${Format.formatQty(card.totalOutQty)}</div>
          <div class="stat-foot">${Format.formatMoney(card.totalOutValue)} đ</div>
        </div>
        <div class="stat-card stat-card-compact stat-card-highlight">
          <div class="stat-top"><span>Tồn cuối kỳ</span></div>
          <div class="stat-value stat-value-sm text-brand">${Format.formatQty(card.closingQty)} ${e(p.unit || '')}</div>
          <div class="stat-foot">${Format.formatMoney(card.closingValue)} đ (BQGQ: ${Format.formatMoney(card.closingAvgCost)})</div>
        </div>
      </div>

      <div class="table-wrap table-scroll-y">
        <table class="erp-table">
          <thead>
            <tr>
              <th>Ngày CT</th>
              <th>Số phiếu</th>
              <th>Loại GD</th>
              <th>Kho</th>
              <th>Đối tượng / Diễn giải</th>
              <th class="tr">SL Nhập</th>
              <th class="tr">Đơn giá Nhập</th>
              <th class="tr">SL Xuất</th>
              <th class="tr">Đơn giá Xuất</th>
              <th class="tr">Tồn lũy kế</th>
              <th class="tr">Giá trị tồn</th>
            </tr>
          </thead>
          <tbody>
            <tr class="opening-row">
              <td class="tnum">${Format.formatDateVN(opts.fromDate)}</td>
              <td colspan="4">Số dư Tồn đầu kỳ</td>
              <td class="tr">—</td><td class="tr">—</td><td class="tr">—</td><td class="tr">—</td>
              <td class="tr fw-700">${Format.formatQty(card.openingQty)}</td>
              <td class="tr">${Format.formatMoney(card.openingValue)}</td>
            </tr>
            ${
              card.movements.length === 0
                ? '<tr><td colspan="11" class="tc muted empty-cell">Không phát sinh giao dịch nhập/xuất trong khoảng thời gian này.</td></tr>'
                : card.movements
                    .map(
                      (mv) => `
                  <tr>
                    <td class="tnum">${Format.formatDateVN(mv.docDate)}</td>
                    <td><button class="sku-link mono" data-sc-doc="${e(mv.docId)}" data-sc-type="${e(mv.docType)}">${e(mv.docNo)}</button></td>
                    <td>${e(mv.typeLabel)}</td>
                    <td>${e(mv.warehouseName)}</td>
                    <td>
                      <div>${e(mv.partnerOrDesc)}</div>
                      ${mv.note ? `<div class="muted text-2xs">${e(mv.note)}</div>` : ''}
                    </td>
                    <td class="tr text-success fw-600">${mv.inQty > 0 ? Format.formatQty(mv.inQty) : '—'}</td>
                    <td class="tr muted">${mv.inQty > 0 ? Format.formatMoney(mv.inPrice) : '—'}</td>
                    <td class="tr text-danger fw-600">${mv.outQty > 0 ? Format.formatQty(mv.outQty) : '—'}</td>
                    <td class="tr muted">${mv.outQty > 0 ? Format.formatMoney(mv.outPrice) : '—'}</td>
                    <td class="tr fw-700">${Format.formatQty(mv.runningQty)}</td>
                    <td class="tr">${Format.formatMoney(mv.runningValue)}</td>
                  </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>`;
  }

  UI.openModal({
    titleHTML: `${Icons.svg('package', 17)}<span>Thẻ Kho Chi Tiết</span>`,
    size: 'xl',
    bodyHTML: renderCardBody(),
    footerHTML: `
      <div class="muted text-xs">Bấm vào Số phiếu để mở xem chi tiết chứng từ gốc</div>
      <button class="btn" id="sc-close">Đóng</button>`,
    onMount(body, footer) {
      function bindInner() {
        const whSel = body.querySelector('#sc-wh');
        const fromInp = body.querySelector('#sc-from');
        const toInp = body.querySelector('#sc-to');
        if (whSel) {
          whSel.onchange = () => {
            opts.warehouseId = whSel.value;
            body.innerHTML = renderCardBody();
            bindInner();
          };
        }
        if (fromInp) {
          fromInp.onchange = () => {
            opts.fromDate = fromInp.value;
            body.innerHTML = renderCardBody();
            bindInner();
          };
        }
        if (toInp) {
          toInp.onchange = () => {
            opts.toDate = toInp.value;
            body.innerHTML = renderCardBody();
            bindInner();
          };
        }
        body.querySelectorAll('[data-sc-doc]').forEach((btn) => {
          btn.onclick = () => {
            const docId = btn.getAttribute('data-sc-doc');
            const docType = btn.getAttribute('data-sc-type');
            UI.closeModal();
            ctx.navigateAndOpenDoc(docType, docId);
          };
        });
      }
      bindInner();
      footer.querySelector('#sc-close').onclick = UI.closeModal;
    },
  });
}

export const ReportsPage = {
  render: renderReports,
  openStockCardModal,
};
