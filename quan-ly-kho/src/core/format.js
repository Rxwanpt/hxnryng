export function uid(prefix) {
  const p = prefix ? `${prefix}_` : '';
  return `${p}${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function firstDayOfMonthISO(dateStr) {
  const base = dateStr || todayISO();
  return `${base.slice(0, 7)}-01`;
}

export function nowTimestamp() {
  return new Date().toISOString();
}

export function formatDateVN(isoDate) {
  if (!isoDate) return '';
  const parts = String(isoDate).slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeVN(isoDateTime) {
  if (!isoDateTime) return '';
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return String(isoDateTime);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

export function compactDate(isoDate) {
  return String(isoDate || todayISO()).slice(0, 10).replace(/-/g, '');
}

export function formatMoney(val) {
  const num = Math.round(Number(val) || 0);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  return sign + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatQty(val) {
  const num = Number(val) || 0;
  const rounded = Math.round(num * 1000) / 1000;
  if (Math.abs(rounded) < 1e-9) return '0';
  const sign = rounded < 0 ? '-' : '';
  const parts = Math.abs(rounded).toString().split('.');
  const intFormatted = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return parts[1] ? `${sign}${intFormatted},${parts[1]}` : `${sign}${intFormatted}`;
}

export function parseNumber(raw, fallback = 0) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : fallback;
  if (raw === null || raw === undefined) return fallback;
  let s = String(raw).trim();
  if (!s) return fallback;
  s = s.replace(/\s+/g, '');
  if (s.includes('.') && s.includes(',')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (s.includes(',')) {
    if (/^-?\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, '');
    } else {
      s = s.replace(',', '.');
    }
  } else if (s.includes('.')) {
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}

export function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function formatLocation(product) {
  if (!product) return '';
  const shelf = (product.locationShelf || '').trim();
  const box = (product.locationBox || '').trim();
  if (shelf && box) return `${shelf} - ${box}`;
  return shelf || box || (product.locationNote || '').trim() || '—';
}

export function generateDocNo(prefix, docDate, existingDocs) {
  const compact = compactDate(docDate);
  const head = `${prefix}-${compact}-`;
  let maxSeq = 0;
  (existingDocs || []).forEach((doc) => {
    if (doc && typeof doc.docNo === 'string' && doc.docNo.startsWith(head)) {
      const tail = doc.docNo.slice(head.length);
      const n = parseInt(tail, 10);
      if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
    }
  });
  return head + String(maxSeq + 1).padStart(3, '0');
}

export function numberToVietnameseWords(amount) {
  const num = Math.round(Math.abs(Number(amount) || 0));
  if (num === 0) return 'Không đồng';
  const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const scales = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

  function readThree(n, showZeroHundred) {
    const h = Math.floor(n / 100);
    const t = Math.floor((n % 100) / 10);
    const u = n % 10;
    const parts = [];
    if (h > 0 || showZeroHundred) {
      parts.push(`${digits[h]} trăm`);
    }
    if (t > 1) {
      parts.push(`${digits[t]} mươi`);
      if (u === 1) parts.push('mốt');
      else if (u === 5) parts.push('lăm');
      else if (u > 0) parts.push(digits[u]);
    } else if (t === 1) {
      parts.push('mười');
      if (u === 5) parts.push('lăm');
      else if (u > 0) parts.push(digits[u]);
    } else if (t === 0 && u > 0) {
      if (h > 0 || showZeroHundred) parts.push('lẻ');
      parts.push(digits[u]);
    }
    return parts.join(' ');
  }

  const groups = [];
  let temp = num;
  while (temp > 0) {
    groups.push(temp % 1000);
    temp = Math.floor(temp / 1000);
  }

  const words = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g > 0) {
      const showZero = i < groups.length - 1;
      words.push(readThree(g, showZero) + (scales[i] ? ` ${scales[i]}` : ''));
    }
  }
  const sentence = words.join(' ').replace(/\s+/g, ' ').trim();
  const capitalized = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  return `${Number(amount) < 0 ? `Âm ${capitalized.toLowerCase()}` : capitalized} đồng`;
}

export function parseCSV(text) {
  if (!text) return [];
  const clean = String(text).replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delim = semiCount > commaCount ? ';' : ',';

  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

export const DEFAULT_UNITS = [];

export function getUnitSuggestions(state, extraUnits) {
  const seen = {};
  const out = [];
  function add(u) {
    const clean = String(u || '').trim();
    if (!clean) return;
    const key = normalizeText(clean);
    if (seen[key]) return;
    seen[key] = true;
    out.push(clean);
  }
  ((state && state.products) || []).forEach((p) => add(p && p.unit));
  (extraUnits || []).forEach(add);
  return out;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 300);
}

export const Format = {
  uid,
  todayISO,
  firstDayOfMonthISO,
  nowTimestamp,
  formatDateVN,
  formatDateTimeVN,
  compactDate,
  formatMoney,
  formatQty,
  parseNumber,
  escapeHTML,
  normalizeText,
  formatLocation,
  generateDocNo,
  numberToVietnameseWords,
  parseCSV,
  DEFAULT_UNITS,
  getUnitSuggestions,
  downloadBlob,
};
