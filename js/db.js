// Tiny IndexedDB wrapper with an in-memory fallback (private mode, sandboxed frames).

const NAME = 'cozy-notes';
const STORES = ['notes', 'calendars', 'folders', 'blobs', 'kv'];
let dbp = null;
let mem = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise(resolve => {
    try {
      const req = indexedDB.open(NAME, 2);
      req.onupgradeneeded = () => {
        const d = req.result;
        for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  }).then(d => {
    if (!d) mem = Object.fromEntries(STORES.map(s => [s, new Map()]));
    return d;
  });
  return dbp;
}

function run(store, mode, fn) {
  return open().then(d => {
    if (!d) return fn(null, mem[store]);
    return new Promise((resolve, reject) => {
      const tx = d.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(req && req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  });
}

export const db = {
  all: s => run(s, 'readonly', (os, m) => (m ? [...m.values()] : os.getAll())),
  get: (s, id) => run(s, 'readonly', (os, m) => (m ? m.get(id) : os.get(id))),
  put: (s, v) => run(s, 'readwrite', (os, m) => (m ? m.set(v.id, v) : os.put(v))),
  del: (s, id) => run(s, 'readwrite', (os, m) => (m ? m.delete(id) : os.delete(id))),
  keys: s => run(s, 'readonly', (os, m) => (m ? [...m.keys()] : os.getAllKeys())),
  get persistent() { return !mem; },
};

export async function requestPersist() {
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch { /* ignore */ }
}
