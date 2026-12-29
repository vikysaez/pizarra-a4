// Guardado en el propio dispositivo (IndexedDB): pizarras, hojas y fotos por separado,
// para reescribir solo la hoja que cambia. Sin IndexedDB funciona en memoria.
const Store = (() => {
  const mem = { boards: new Map(), pages: new Map(), assets: new Map() };
  let db = null, ok = true;
  const ready = new Promise(res => {
    try {
      const r = indexedDB.open('pizarra', 1);
      r.onupgradeneeded = () => ['boards', 'pages', 'assets'].forEach(n => r.result.createObjectStore(n, { keyPath: 'id' }));
      r.onsuccess = () => { db = r.result; res(); };
      r.onerror = () => { ok = false; res(); };
    } catch { ok = false; res(); }
  });
  async function run(name, mode, fn) {
    await ready;
    return new Promise((res, rej) => {
      const tx = db.transaction(name, mode), q = fn(tx.objectStore(name));
      tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error);
    });
  }
  const get = async (n, id) => { await ready; return db ? run(n, 'readonly', s => s.get(id)) : mem[n].get(id); };
  const all = async n => { await ready; return db ? run(n, 'readonly', s => s.getAll()) : [...mem[n].values()]; };
  const put = async (n, v) => { await ready; if (db) return run(n, 'readwrite', s => s.put(v)); mem[n].set(v.id, v); };
  const del = async (n, id) => { await ready; if (db) return run(n, 'readwrite', s => s.delete(id)); mem[n].delete(id); };
  return { ready, get, all, put, del, persistent: () => ok };
})();
