const DB_NAME = 'KhoERP_Vietnamese_DB';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'main_state';
const LS_KEY = 'kho_erp_state_backup_v1';
const SCHEMA_VERSION = 2;

function canUseServerAPI() {
  return (
    typeof fetch === 'function' &&
    typeof window !== 'undefined' &&
    window.location &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  );
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error || new Error('Lỗi IndexedDB'));
  });
}

function readFromIDB() {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
        req.onsuccess = () => {
          db.close();
          resolve(req.result || null);
        };
        req.onerror = () => {
          db.close();
          reject(req.error);
        };
      })
  );
}

function writeToIDB(state) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).put(state, STATE_KEY);
        req.onsuccess = () => {
          db.close();
          resolve(true);
        };
        req.onerror = () => {
          db.close();
          reject(req.error);
        };
      })
  );
}

function readFromLocalStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeToLocalStorage(state) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(LS_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

async function fetchServerState() {
  const res = await fetch('/api/state', { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function pushServerState(state, preBackupPrefix) {
  const body = preBackupPrefix ? { ...state, preBackupPrefix } : state;
  const res = await fetch('/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function normalizeState(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const prevVer = Number(s.schemaVersion || 1);
  let products = Array.isArray(s.products) ? s.products : [];
  if (prevVer < 2 && s.schemaVersion !== undefined) {
    products = products.map((p) => {
      if (Number(p.minStock) === 5 && Number(p.warningStock) === 2 && Number(p.criticalStock) === 1) {
        return { ...p, minStock: 3, warningStock: 2, criticalStock: 1 };
      }
      return p;
    });
  }
  products = products.map((p) => ({
    altName: '',
    ...(p || {}),
    altName: String((p && p.altName) || ''),
  }));

  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: s.updatedAt || new Date().toISOString(),
    settings: {
      companyName: '',
      companyAddress: '',
      companyPhone: '',
      companyTaxCode: '',
      currentOperator: 'Thủ kho',
      paperSize: 'A4',
      defaultMinStock: 3,
      ...(s.settings || {}),
    },
    warehouses: Array.isArray(s.warehouses) ? s.warehouses : [],
    products,
    partners: Array.isArray(s.partners) ? s.partners : [],
    documents: Array.isArray(s.documents) ? s.documents : [],
    auditLogs: Array.isArray(s.auditLogs) ? s.auditLogs : [],
  };
}

async function readBestBrowserCache() {
  let idbData = null;
  try {
    idbData = await readFromIDB();
  } catch {
    idbData = null;
  }
  const lsData = readFromLocalStorage();

  if (idbData && typeof idbData === 'object') {
    const idbNorm = normalizeState(idbData);
    const lsNorm = lsData && typeof lsData === 'object' ? normalizeState(lsData) : null;
    const useLS = Boolean(lsNorm && String(lsNorm.updatedAt || '') > String(idbNorm.updatedAt || ''));
    return { data: useLS ? lsNorm : idbNorm, source: useLS ? 'localStorage' : 'IndexedDB' };
  }
  if (lsData && typeof lsData === 'object') {
    return { data: normalizeState(lsData), source: 'localStorage' };
  }
  return null;
}

export async function loadState(createInitialFn) {
  if (canUseServerAPI()) {
    try {
      const srv = await fetchServerState();
      if (srv && srv.initialized && srv.state) {
        const normalized = normalizeState(srv.state);
        writeToLocalStorage(normalized);
        try {
          await writeToIDB(normalized);
        } catch {}
        return { state: normalized, source: 'SQLite' };
      }
      const cached = await readBestBrowserCache();
      if (cached && cached.data) {
        await pushServerState(cached.data);
        return { state: cached.data, source: 'SQLite' };
      }
      const seeded = normalizeState(createInitialFn ? createInitialFn() : {});
      await saveState(seeded);
      return { state: seeded, source: 'SQLite' };
    } catch {}
  }

  const cached = await readBestBrowserCache();
  if (cached && cached.data) {
    writeToLocalStorage(cached.data);
    try {
      await writeToIDB(cached.data);
    } catch {}
    return { state: cached.data, source: cached.source };
  }

  const seeded = normalizeState(createInitialFn ? createInitialFn() : {});
  await saveState(seeded);
  return { state: seeded, source: 'IndexedDB' };
}

let saveQueue = Promise.resolve();

export function saveState(state, opts) {
  const normalized = normalizeState(state);
  normalized.updatedAt = new Date().toISOString();
  const lsOk = writeToLocalStorage(normalized);

  const runPersist = async () => {
    let idbOk = false;
    try {
      idbOk = await writeToIDB(normalized);
    } catch {
      idbOk = false;
    }
    let serverOk = false;
    if (canUseServerAPI()) {
      try {
        await pushServerState(normalized, opts && opts.preBackupPrefix);
        serverOk = true;
      } catch {
        serverOk = false;
      }
    }
    return { serverOk, idbOk, lsOk, updatedAt: normalized.updatedAt };
  };

  const nextTask = saveQueue.then(runPersist, runPersist);
  saveQueue = nextTask.then(
    () => {},
    () => {}
  );
  return nextTask;
}

export function buildBackupPayload(state) {
  return {
    app: 'KHO_ERP_PRO',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: normalizeState(state),
  };
}

export function parseBackupPayload(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('File JSON không hợp lệ hoặc bị lỗi cú pháp.');
  }
  const dataObj = parsed && parsed.data ? parsed.data : parsed;
  if (
    !dataObj ||
    !Array.isArray(dataObj.warehouses) ||
    !Array.isArray(dataObj.products) ||
    !Array.isArray(dataObj.documents)
  ) {
    throw new Error('Cấu trúc file sao lưu không đúng định dạng hệ thống Quản lý Kho.');
  }
  return {
    state: normalizeState(dataObj),
    exportedAt: (parsed && parsed.exportedAt) || dataObj.updatedAt || '',
  };
}

export const isServerMode = canUseServerAPI;

export const Store = {
  normalizeState,
  loadState,
  saveState,
  buildBackupPayload,
  parseBackupPayload,
  isServerMode,
};
