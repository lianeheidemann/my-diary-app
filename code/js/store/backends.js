/* Where the diary is stored (used by js/store.js): IndexedDB (database "my-diary": "kv" with the data and "images"
   with the photos) or localStorage as a fallback. The localStorage key names keep their original (Portuguese)
   spelling so existing data is found. */
const storeBackends = (() => {
  const LS_KEY = 'diario.dados';
  const LS_IMG = 'diario.img.';
  const DB_NAME = 'my-diary';
  const { copy } = storeFormat;

  const lsBackend = {
    kind: 'localStorage',
    async load() { try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { return null; } },
    async save(data) { localStorage.setItem(LS_KEY, JSON.stringify(data)); },
    async getImage(id) { return localStorage.getItem(LS_IMG + id); },
    async putImage(id, url) { localStorage.setItem(LS_IMG + id, url); },
    async deleteImage(id) { localStorage.removeItem(LS_IMG + id); },
    async allImages() {
      const out = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LS_IMG)) out[k.slice(LS_IMG.length)] = localStorage.getItem(k);
      }
      return out;
    },
    async clearImages() { Object.keys(await this.allImages()).forEach(id => localStorage.removeItem(LS_IMG + id)); },
  };

  function idbBackend(db) {
    const tx = (name, mode, fn) => new Promise((resolve, reject) => {
      const t = db.transaction(name, mode);
      let result;
      Promise.resolve(fn(t.objectStore(name))).then(r => { result = r; });
      t.oncomplete = () => resolve(result);
      t.onerror = t.onabort = () => reject(t.error);
    });
    const req = r => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
    return {
      kind: 'indexedDB',
      async load() { return (await tx('kv', 'readonly', s => req(s.get('data')))) || null; },
      async save(data) { await tx('kv', 'readwrite', s => { s.put(copy(data), 'data'); }); },
      async getImage(id) { return (await tx('images', 'readonly', s => req(s.get(id)))) || null; },
      async putImage(id, url) { await tx('images', 'readwrite', s => { s.put(url, id); }); },
      async deleteImage(id) { await tx('images', 'readwrite', s => { s.delete(id); }); },
      async allImages() {
        return tx('images', 'readonly', async s => {
          const [keys, values] = await Promise.all([req(s.getAllKeys()), req(s.getAll())]);
          return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
        });
      },
      async clearImages() { await tx('images', 'readwrite', s => { s.clear(); }); },
    };
  }

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('no IndexedDB'));
      const timer = setTimeout(() => reject(new Error('IndexedDB did not respond')), 3000);
      let r;
      try { r = indexedDB.open(DB_NAME, 1); } catch (e) { clearTimeout(timer); return reject(e); }
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('images'); };
      r.onsuccess = () => { clearTimeout(timer); resolve(r.result); };
      r.onerror = r.onblocked = () => { clearTimeout(timer); reject(r.error || new Error('IndexedDB blocked')); };
    });
  }

  return { LS_KEY, ls: lsBackend, idb: idbBackend, openIdb };
})();
