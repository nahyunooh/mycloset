/* ---------- 저장소 (IndexedDB, 실패 시 메모리) ---------- */
const mem = { items: new Map(), outfits: new Map(), kv: new Map() };
let dbPromise = null;
export let dbOK = true;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (!window.indexedDB) { dbOK = false; resolve(null); return; }
      const req = indexedDB.open('closet-lookbook', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('items', { keyPath: 'id' });
        db.createObjectStore('outfits', { keyPath: 'id' });
        db.createObjectStore('kv', { keyPath: 'key' });
      };
      req.onsuccess = () => {
        const db = req.result;
        // iPhone은 앱이 백그라운드에 갔다 오면 연결을 끊는 일이 있다. 끊기면 다음 요청 때 다시 연다.
        db.onclose = () => { dbPromise = null; };
        db.onversionchange = () => { db.close(); dbPromise = null; };
        resolve(db);
      };
      req.onerror = () => { dbOK = false; resolve(null); };
      req.onblocked = () => { dbOK = false; resolve(null); };
    } catch (e) { dbOK = false; resolve(null); }
  });
  return dbPromise;
}

/* 연결이 죽어 있으면(InvalidStateError 등) 새로 열어서 한 번 더 시도한다 */
const ATTEMPTS = 2;

export async function dbAll(store) {
  for (let n = 0; n < ATTEMPTS; n++) {
    const db = await openDB();
    if (!db) return [...mem[store].values()];
    try {
      return await new Promise((res, rej) => {
        const r = db.transaction(store).objectStore(store).getAll();
        r.onsuccess = () => res(r.result || []);
        r.onerror = () => rej(r.error);
      });
    } catch (e) { dbPromise = null; }
  }
  return [];
}
export async function dbPut(store, val) {
  mem[store].set(store === 'kv' ? val.key : val.id, val);
  for (let n = 0; n < ATTEMPTS; n++) {
    const db = await openDB();
    if (!db) return false;
    try {
      return await new Promise((res, rej) => {
        const t = db.transaction(store, 'readwrite');
        t.objectStore(store).put(val);
        t.oncomplete = () => res(true);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('aborted'));
      });
    } catch (e) {
      dbPromise = null;
      if (e && e.name === 'QuotaExceededError') return false;
    }
  }
  return false;
}
export async function dbDel(store, key) {
  mem[store].delete(key);
  for (let n = 0; n < ATTEMPTS; n++) {
    const db = await openDB();
    if (!db) return;
    try {
      return await new Promise((res, rej) => {
        const t = db.transaction(store, 'readwrite');
        t.objectStore(store).delete(key);
        t.oncomplete = () => res(true);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('aborted'));
      });
    } catch (e) { dbPromise = null; }
  }
}
