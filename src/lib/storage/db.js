/**
 * Lapisan IndexedDB — semua data tersimpan LOKAL di browser pengguna
 * (tidak ada server, tidak ada pengiriman data keluar).
 *
 * Skema (v1)
 *  memories    keyPath id, index createdAt    -> metadata RINGAN + thumbnail (untuk galeri)
 *  memoryData  keyPath id                     -> payload BERAT (4 foto Blob) dimuat hanya saat dibuka
 *  draft       keyPath key ("current")        -> autosave editor
 *
 * Memisahkan payload berat dari metadata membuat daftar galeri cepat:
 * membuka 12 kartu tidak ikut membaca 12 x 4 foto dari disk.
 */
import { getSessionId } from './session.js';

const DB_NAME = 'snapstrip';
const DB_VERSION = 1;
export const STORE = { memories: 'memories', data: 'memoryData', draft: 'draft' };
export const MAX_MEMORIES = 30;
export const PAGE_SIZE = 12;

export class StorageError extends Error {
  constructor(code, message) {
    super(message ?? code);
    this.name = 'StorageError';
    this.code = code;
  }
}

let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new StorageError('unavailable', 'IndexedDB is not available'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE.memories)) {
        db.createObjectStore(STORE.memories, { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
      }
      if (!db.objectStoreNames.contains(STORE.data)) db.createObjectStore(STORE.data, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(STORE.draft)) db.createObjectStore(STORE.draft, { keyPath: 'key' });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(new StorageError('open', request.error?.message));
    request.onblocked = () => reject(new StorageError('blocked', 'Database upgrade blocked by another tab'));
  });
  dbPromise.catch(() => {
    dbPromise = null; // izinkan percobaan ulang
  });
  return dbPromise;
}

/** Jalankan satu transaksi; `work(tx, done)` memanggil done(value) saat hasil siap. */
async function run(stores, mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    let result;
    let tx;
    try {
      tx = db.transaction(stores, mode);
    } catch (err) {
      reject(new StorageError('tx', err.message));
      return;
    }
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error instanceof Error ? tx.error : new StorageError('aborted'));
    tx.onerror = () => reject(tx.error);
    work(tx, (value) => {
      result = value;
    });
  });
}

const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/* ---------------------------------- draft --------------------------------- */

export function saveDraft(draft) {
  return run([STORE.draft], 'readwrite', (tx) => {
    tx.objectStore(STORE.draft).put({ ...draft, key: 'current', session: getSessionId(), updatedAt: Date.now() });
  });
}

/** Draft hanya valid untuk sesi tab yang sama; draft sesi lain dibuang. */
export async function loadDraft(sessionId = getSessionId()) {
  const draft = await run([STORE.draft], 'readonly', (tx, done) => {
    tx.objectStore(STORE.draft).get('current').onsuccess = (e) => done(e.target.result ?? null);
  });
  if (draft && draft.session !== sessionId) {
    await clearDraft();
    return null;
  }
  return draft;
}

/** Dipanggil saat aplikasi dibuka: buang sisa draft dari tab/sesi sebelumnya. */
export async function purgeStaleDraft(sessionId = getSessionId()) {
  try {
    await loadDraft(sessionId); // loadDraft sudah menghapus draft sesi lain
  } catch {
    /* penyimpanan tidak tersedia */
  }
}

export function clearDraft() {
  return run([STORE.draft], 'readwrite', (tx) => {
    tx.objectStore(STORE.draft).delete('current');
  });
}

/* --------------------------------- memories -------------------------------- */

/**
 * Simpan (atau perbarui bila `id` diberikan) sebuah memory.
 * Batas MAX_MEMORIES dijaga di dalam transaksi yang sama (atomik).
 */
export function saveMemory({ id, templateId, caption, dateText, fit, views, photos, thumb }) {
  const memoryId = id ?? newId();
  return run([STORE.memories, STORE.data], 'readwrite', (tx, done) => {
    const memories = tx.objectStore(STORE.memories);
    const write = (createdAt) => {
      memories.put({ id: memoryId, createdAt, updatedAt: Date.now(), templateId, caption, dateText, thumb });
      tx.objectStore(STORE.data).put({ id: memoryId, fit, views, photos });
      done(memoryId);
    };
    memories.get(memoryId).onsuccess = (e) => {
      const existing = e.target.result;
      if (existing) return write(existing.createdAt);
      memories.count().onsuccess = (c) => {
        if (c.target.result >= MAX_MEMORIES) {
          tx.abort();
          return;
        }
        write(Date.now());
      };
    };
  }).catch((err) => {
    // abort karena batas -> kode khusus supaya UI bisa menjelaskan
    if (err?.code === 'aborted') throw new StorageError('limit', `Gallery is full (${MAX_MEMORIES} max)`);
    if (err?.name === 'QuotaExceededError') throw new StorageError('quota', 'Not enough storage space');
    throw err;
  });
}

/** Daftar ringan, terbaru dulu, dengan pagination berbasis kursor. */
export function listMemories({ limit = PAGE_SIZE, before = Infinity } = {}) {
  return run([STORE.memories], 'readonly', (tx, done) => {
    const items = [];
    const range = before === Infinity ? null : IDBKeyRange.upperBound(before, true);
    const req = tx.objectStore(STORE.memories).index('createdAt').openCursor(range, 'prev');
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor && items.length < limit + 1) {
        items.push(cursor.value);
        cursor.continue();
        return;
      }
      const hasMore = items.length > limit;
      if (hasMore) items.pop();
      done({ items, hasMore, nextBefore: items.length ? items[items.length - 1].createdAt : null });
    };
  });
}

export function getMemory(id) {
  return run([STORE.memories, STORE.data], 'readonly', (tx, done) => {
    const out = {};
    tx.objectStore(STORE.memories).get(id).onsuccess = (e) => (out.meta = e.target.result);
    tx.objectStore(STORE.data).get(id).onsuccess = (e) => {
      out.data = e.target.result;
      done(out.meta && out.data ? out : null);
    };
  });
}

export function deleteMemory(id) {
  return run([STORE.memories, STORE.data], 'readwrite', (tx) => {
    tx.objectStore(STORE.memories).delete(id);
    tx.objectStore(STORE.data).delete(id);
  });
}

/** Hapus SEMUA data aplikasi di perangkat (kontrol privasi untuk pengguna). */
export function clearAll() {
  return run([STORE.memories, STORE.data, STORE.draft], 'readwrite', (tx) => {
    tx.objectStore(STORE.memories).clear();
    tx.objectStore(STORE.data).clear();
    tx.objectStore(STORE.draft).clear();
  });
}

export async function storageUsage() {
  try {
    const { usage = 0, quota = 0 } = (await navigator.storage?.estimate?.()) ?? {};
    return { usage, quota };
  } catch {
    return { usage: 0, quota: 0 };
  }
}
