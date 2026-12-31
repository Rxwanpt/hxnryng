import { createDefaultState } from '../core/bootstrap.js';
import { Format } from '../core/format.js';
import { Ledger } from '../core/ledger.js';
import { Store } from '../core/store.js';
import { CatalogPage } from '../features/catalog/CatalogPage.js';
import { OverviewPage } from '../features/overview/OverviewPage.js';
import { ReportsPage } from '../features/reports/ReportsPage.js';
import { openSettingsModal } from '../features/settings/SettingsModal.js';
import { VouchersPage } from '../features/vouchers/VouchersPage.js';
import { UI } from '../ui/primitives.js';

const ROUTE_META = {
  dashboard: { title: 'Tổng quan & Cảnh báo' },
  PN: { title: 'Phiếu Nhập kho' },
  PX: { title: 'Phiếu Xuất kho' },
  ops: { title: 'Chuyển kho & Kiểm kê' },
  reports: { title: 'Báo cáo N - X - T' },
  catalog: { title: 'Hàng hóa & Danh mục' },
};

const appState = {
  state: null,
  ledger: null,
  route: 'dashboard',
  viewState: {},
  storageSource: '',
};

function recomputeLedger() {
  appState.ledger = Ledger.replayLedger(appState.state);
}

function pushAudit(draft, action, entityType, entityCode, summary) {
  if (!Array.isArray(draft.auditLogs)) draft.auditLogs = [];
  draft.auditLogs.unshift({
    id: Format.uid('log'),
    timestamp: new Date().toISOString(),
    actor: (draft.settings && draft.settings.currentOperator) || 'Thủ kho',
    action,
    entityType,
    entityCode,
    summary,
  });
  if (draft.auditLogs.length > 500) {
    draft.auditLogs = draft.auditLogs.slice(0, 500);
  }
}

async function mutateState(mutatorFn, toastMessage, silent) {
  const next = JSON.parse(JSON.stringify(appState.state));
  mutatorFn(next);
  appState.state = Store.normalizeState(next);
  recomputeLedger();
  if (!silent) renderApp();
  if (toastMessage) UI.toast(toastMessage, 'success');
  const saveRes = await Store.saveState(appState.state);
  if (Store.isServerMode() && saveRes && !saveRes.serverOk) {
    UI.toast(
      'Cảnh báo: Không kết nối được máy chủ dữ liệu, thay đổi hiện chỉ lưu tạm trên trình duyệt.',
      'error',
      6000
    );
    return;
  }
  if (saveRes && !saveRes.serverOk && !saveRes.idbOk && !saveRes.lsOk) {
    UI.toast('Cảnh báo: Không thể lưu dữ liệu. Vui lòng tải bản sao lưu .json.', 'error', 6000);
  }
}

function updateSidebarBadges() {
  let needBuyCount = 0;
  (appState.state.products || []).forEach((p) => {
    const st = Ledger.getStockInfo(appState.ledger, 'ALL', p.id);
    if (Ledger.evaluateAlertStatus(p, st.qty, appState.state.settings).needsPurchase) {
      needBuyCount++;
    }
  });
  const badge = document.getElementById('nav-alert-badge');
  if (badge) {
    badge.textContent = String(needBuyCount);
    badge.style.display = needBuyCount > 0 ? 'inline-block' : 'none';
  }
}

function openMobileSidebar() {
  document.getElementById('sidebar')?.classList.add('open');
  document.getElementById('sidebar-overlay')?.classList.add('open');
}

function closeMobileSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebar-overlay')?.classList.remove('open');
}

function buildContext() {
  return {
    state: appState.state,
    ledger: appState.ledger,
    viewState: appState.viewState,
    rerender: renderCurrentView,
    rerenderKeepFocus(inputId, caretPos) {
      renderCurrentView();
      const el = document.getElementById(inputId);
      if (el) {
        el.focus();
        if (typeof caretPos === 'number' && typeof el.setSelectionRange === 'function') {
          el.setSelectionRange(caretPos, caretPos);
        }
      }
    },
    mutateState,
    pushAudit,
    navigate(route) {
      appState.route = route;
      closeMobileSidebar();
      renderApp();
    },
    navigateAndOpenDoc(docType, docId) {
      if (docType === 'DK') {
        const dkDoc = (appState.state.documents || []).find((d) => d.id === docId);
        const prevOpening = (appState.viewState.master && appState.viewState.master.opening) || {};
        appState.route = 'catalog';
        appState.viewState.master = {
          ...appState.viewState.master,
          tab: 'opening',
          opening: dkDoc ? { ...prevOpening, warehouseId: dkDoc.warehouseId } : prevOpening,
        };
        closeMobileSidebar();
        renderApp();
        return;
      }
      if (docType === 'CK' || docType === 'KK') {
        appState.route = 'ops';
        appState.viewState.ops = { ...appState.viewState.ops, tab: docType };
      } else {
        appState.route = docType;
      }
      closeMobileSidebar();
      renderApp();
      const doc = (appState.state.documents || []).find((d) => d.id === docId);
      if (doc) VouchersPage.openDocumentModal(buildContext(), docType, doc);
    },
    openStockCard(productId, warehouseId) {
      ReportsPage.openStockCardModal(buildContext(), productId, {
        warehouseId: warehouseId || 'ALL',
        fromDate: Format.firstDayOfMonthISO(),
        toDate: Format.todayISO(),
      });
    },
    openQuickPNFromProducts(items) {
      const defaultWh = (appState.state.warehouses[0] && appState.state.warehouses[0].id) || '';
      const presetLines = items.map((entry) => {
        const p = entry.product;
        const qty = Number(entry.suggestedQty) || 1;
        const unitPrice = Number(p.refImportPrice) || 0;
        return {
          id: Format.uid('ln'),
          productId: p.id,
          qty,
          unitPrice,
          total: Math.round(qty * unitPrice),
          note: '',
          warehouseId: p.defaultWarehouseId || defaultWh,
          locationText: Format.formatLocation(p),
        };
      });
      appState.route = 'PN';
      renderApp();
      VouchersPage.openDocumentModal(buildContext(), 'PN', null, presetLines);
    },
  };
}

function renderCurrentView() {
  const root = document.getElementById('view-root');
  if (!root) return;
  const ctx = buildContext();
  const r = appState.route;
  if (r === 'dashboard') OverviewPage.render(root, ctx);
  else if (r === 'PN' || r === 'PX') VouchersPage.render(root, ctx, r);
  else if (r === 'ops') VouchersPage.renderOps(root, ctx);
  else if (r === 'reports') ReportsPage.render(root, ctx);
  else if (r === 'catalog') CatalogPage.render(root, ctx, 'catalog');
  updateSidebarBadges();
}

function renderApp() {
  const meta = ROUTE_META[appState.route] || ROUTE_META.dashboard;
  const titleEl = document.getElementById('topbar-title');
  if (titleEl) titleEl.textContent = meta.title;

  document.querySelectorAll('.nav-btn[data-route]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-route') === appState.route);
  });

  renderCurrentView();
}

export async function mountApp() {
  if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
    try {
      navigator.storage.persist();
    } catch {}
  }

  const loaded = await Store.loadState(createDefaultState);
  appState.state = loaded.state;
  appState.storageSource = loaded.source;
  recomputeLedger();

  document.querySelectorAll('.nav-btn[data-route]').forEach((btn) => {
    btn.onclick = () => {
      appState.route = btn.getAttribute('data-route');
      closeMobileSidebar();
      renderApp();
    };
  });

  const mobileBtn = document.getElementById('mobile-menu-btn');
  if (mobileBtn) mobileBtn.onclick = openMobileSidebar;
  const overlay = document.getElementById('sidebar-overlay');
  if (overlay) overlay.onclick = closeMobileSidebar;

  const modalClose = document.getElementById('modal-close-x');
  if (modalClose) modalClose.onclick = UI.closeModal;

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (UI.hasOpenDropdown()) {
        UI.closeAllDropdowns();
        return;
      }
      const bd = document.getElementById('modal-backdrop');
      if (bd && !bd.classList.contains('hidden')) {
        UI.closeModal();
      }
    }
  });

  const qPN = document.getElementById('quick-btn-pn');
  if (qPN) {
    qPN.onclick = () => {
      appState.route = 'PN';
      renderApp();
      VouchersPage.openDocumentModal(buildContext(), 'PN', null);
    };
  }

  const qPX = document.getElementById('quick-btn-px');
  if (qPX) {
    qPX.onclick = () => {
      appState.route = 'PX';
      renderApp();
      VouchersPage.openDocumentModal(buildContext(), 'PX', null);
    };
  }

  const sbSettings = document.getElementById('sb-open-settings');
  if (sbSettings) {
    sbSettings.onclick = () => {
      openSettingsModal({
        getState: () => appState.state,
        onSaveSettings(partial) {
          mutateState((draft) => {
            draft.settings = { ...draft.settings, ...partial };
          }, 'Đã lưu cài đặt.');
        },
        async onRestoreState(restored, fileName) {
          VouchersPage.clearAllTempDrafts();
          CatalogPage.clearOpeningTempDraft();
          pushAudit(restored, 'KHÔI PHỤC JSON', 'BACKUP', fileName, `Khôi phục dữ liệu từ ${fileName}`);
          appState.state = restored;
          recomputeLedger();
          await Store.saveState(appState.state, { preBackupPrefix: 'pre_restore' });
          renderApp();
          UI.toast('Khôi phục dữ liệu thành công.', 'success');
        },
      });
    };
  }

  renderApp();
}
