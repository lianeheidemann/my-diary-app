/* Loading and saving the diary (used by js/store.js and js/store/backup.js): opens IndexedDB or falls back to
   localStorage, moves old localStorage data into IndexedDB on the first launch (the old key is only removed after the
   write is confirmed), migrates old formats, keeps the data in memory and writes it back on every change. */
const storeCore = (() => {
  const { now, seed, migrate } = storeFormat;
  const { LS_KEY, ls: lsBackend, idb: idbBackend, openIdb } = storeBackends;

  let backend = null;
  let cache = null;
  let ready = null;

  async function init() {
    try {
      const db = await openIdb();
      backend = idbBackend(db);
      let data = await backend.load();
      if (!data && typeof localStorage !== 'undefined' && localStorage.getItem(LS_KEY)) {
        // localStorage → IndexedDB migration (data and photos).
        data = await lsBackend.load();
        const images = await lsBackend.allImages();
        for (const [id, url] of Object.entries(images)) await backend.putImage(id, url);
        await backend.save(migrate(data || seed()));
        localStorage.removeItem(LS_KEY);
        await lsBackend.clearImages();
        data = await backend.load();
      }
      return finish(data);
    } catch (e) {
      backend = lsBackend;
      return finish(await backend.load());
    }
  }
  async function finish(data) {
    cache = data ? migrate(data) : seed();
    if (!data || data.schemaVersion !== cache.schemaVersion) await persist();
  }
  function load() { return (ready = ready || init()).then(() => cache); }
  async function persist() {
    cache.changedAt = now();   // the automatic backup (js/backup.js) runs only when this is newer than its last copy
    try { await backend.save(cache); } catch (e) { console.warn('store: could not save', e); throw e; }
  }

  return {
    load,
    persist,
    /** Where the data is: storeBackends.ls or an IndexedDB backend (after load()). */
    backend: () => backend,
    /** Replaces all the data in memory (import, reset); call persist() afterwards. */
    replace(data) { cache = data; },
  };
})();
