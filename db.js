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
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { dbOK = false; resolve(null); };
      req.onblocked = () => { dbOK = false; resolve(null); };
    } catch (e) { dbOK = false; resolve(null); }
  });
  return dbPromise;
}
export async function dbAll(store) {
  const db = await openDB();
  if (!db) return [...mem[store].values()];
  return new Promise((res) => {
    try {
      const r = db.transaction(store).objectStore(store).getAll();
      r.onsuccess = () => res(r.result || []);
      r.onerror = () => res([]);
    } catch (e) { res([]); }
  });
}
export async function dbPut(store, val) {
  mem[store].set(store === 'kv' ? val.key : val.id, val);
  const db = await openDB();
  if (!db) return false;
  return new Promise((res) => {
    try {
      const t = db.transaction(store, 'readwrite');
      t.objectStore(store).put(val);
      t.oncomplete = () => res(true);
      t.onerror = () => res(false);
      t.onabort = () => res(false);
    } catch (e) { res(false); }
  });
}
export async function dbDel(store, key) {
  mem[store].delete(key);
  const db = await openDB();
  if (!db) return;
  return new Promise((res) => {
    try {
      const t = db.transaction(store, 'readwrite');
      t.objectStore(store).delete(key);
      t.oncomplete = () => res(true);
      t.onerror = () => res(false);
      t.onabort = () => res(false);
    } catch (e) { res(false); }
  });
}
