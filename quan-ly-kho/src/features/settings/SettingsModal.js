import { Format } from '../../core/format.js';
import { Store } from '../../core/store.js';
import { Icons } from '../../ui/icons.js';
import { UI } from '../../ui/primitives.js';

export function exportJSONBackup(state) {
  const payload = Store.buildBackupPayload(state);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const stamp = Format.compactDate(Format.todayISO());
  Format.downloadBlob(blob, `Backup_Quan_Ly_Kho_${stamp}.json`);
  UI.toast('Đã tải xuống file sao lưu JSON.', 'success');
}

export async function importJSONBackup(file, callbacks) {
  try {
    const text = await file.text();
    const { state: restored, exportedAt } = Store.parseBackupPayload(text);
    const e = Format.escapeHTML;
    const exportedLine = exportedAt
      ? `<div class="restore-meta-row"><span>Thời điểm xuất:</span><strong>${e(Format.formatDateTimeVN(exportedAt))}</strong></div>`
      : '';

    const ok = await UI.confirmDialog({
      title: 'Xác nhận khôi phục dữ liệu từ file JSON',
      danger: true,
      confirmText: 'Xác nhận khôi phục',
      bodyHTML: `
        <p class="dialog-message">Bạn đang chuẩn bị khôi phục toàn bộ dữ liệu từ file <strong>${e(file.name)}</strong>:</p>
        <div class="restore-summary-box">
          ${exportedLine}
          <div class="restore-meta-row"><span>Số kho hàng:</span><strong class="tnum">${restored.warehouses.length} kho</strong></div>
          <div class="restore-meta-row"><span>Danh mục hàng hóa:</span><strong class="tnum">${restored.products.length} mã hàng</strong></div>
          <div class="restore-meta-row"><span>Chứng từ phát sinh:</span><strong class="tnum">${restored.documents.length} phiếu</strong></div>
          <div class="restore-meta-row"><span>Đối tượng NCC / Người nhận:</span><strong class="tnum">${restored.partners.length} đối tượng</strong></div>
        </div>
        <p class="dialog-note">Hệ thống sẽ tự động tạo bản sao lưu dự phòng trên máy chủ trước khi áp dụng dữ liệu mới. Bạn có chắc chắn muốn tiếp tục?</p>`,
    });
    if (!ok) return;
    await callbacks.onRestoreState(restored, file.name);
  } catch (err) {
    UI.toast(err.message || 'File JSON không hợp lệ.', 'error');
  }
}

export function openSettingsModal({ getState, onSaveSettings, onRestoreState }) {
  const state = getState();
  const s = state.settings || {};

  UI.openModal({
    titleHTML: `${Icons.svg('settings', 17)}<span>Sao lưu &amp; Cài đặt hệ thống</span>`,
    bodyHTML: `
      <div class="settings-section">
        <div class="settings-section-title">Sao lưu &amp; Khôi phục dữ liệu (.json)</div>
        <p class="settings-desc">Tải toàn bộ danh mục, số dư và chứng từ về máy tính dưới dạng file chuẩn JSON hoặc khôi phục lại từ bản sao lưu đã lưu.</p>
        <div class="toolbar-group">
          <button class="btn btn-primary btn-sm" id="mdl-export-json">${Icons.svg('download', 14)} Tải bản sao lưu (.json)</button>
          <label class="btn btn-sm file-btn-label">
            ${Icons.svg('upload', 14)} Khôi phục từ file (.json)
            <input type="file" id="mdl-import-json" accept=".json" class="sr-only" />
          </label>
        </div>
      </div>

      <div class="settings-section settings-section-divider">
        <div class="settings-section-title">Cấu hình cảnh báo tồn kho</div>
        <div class="field w-threshold-field">
          <label class="field-label" for="cfg-min-stock">Ngưỡng cảnh báo tồn tối thiểu mặc định</label>
          <input class="input num" type="number" min="0" step="1" id="cfg-min-stock" value="${s.defaultMinStock ?? 3}" />
          <span class="field-hint">Áp dụng cho các mã hàng không đặt ngưỡng cảnh báo riêng.</span>
        </div>
      </div>`,
    footerHTML: `
      <div></div>
      <div class="toolbar-group">
        <button class="btn" id="cfg-close">Đóng</button>
        <button class="btn btn-primary" id="cfg-save">${Icons.svg('check', 14)} Lưu cài đặt</button>
      </div>`,
    onMount(body, footer) {
      body.querySelector('#mdl-export-json').onclick = () => exportJSONBackup(getState());
      body.querySelector('#mdl-import-json').onchange = (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (f) importJSONBackup(f, { onRestoreState });
        ev.target.value = '';
      };
      footer.querySelector('#cfg-close').onclick = UI.closeModal;
      footer.querySelector('#cfg-save').onclick = () => {
        const defaultMinStock = Math.max(0, Number(body.querySelector('#cfg-min-stock').value) || 0);
        UI.closeModal();
        onSaveSettings({ defaultMinStock });
      };
    },
  });
}
