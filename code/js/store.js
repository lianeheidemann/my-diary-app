/* Diary data layer. Everything stays on the device.

   Where it is stored:
   - IndexedDB (database "my-diary": "kv" with the data and "images" with the photos), when available;
   - localStorage as a fallback (Node in the tests, or if IndexedDB fails on the device).
   Format and migrations: js/store/format.js; IndexedDB / localStorage: js/store/backends.js; loading and
   saving: js/store/core.js; backups (exportAll, importAll…): js/store/backup.js.
   On the first launch with IndexedDB, old localStorage data ('diario.dados') is migrated
   automatically; the old key is only removed after the write is confirmed.

   Data format: js/store/format.js.

   Public API (all asynchronous): listPages, getPage, savePage, deletePage, listTags, saveTag,
   deleteTag, getSetting, setSetting, saveImage, getImage, discardImages, exportAll, importAll, summarize, changedAt, reset. */
const store = (() => {
  const { SCHEMA_VERSION, SAMPLE_IMAGES, now, newId, copy, textToHtml, normalizePage, ownedImages } = storeFormat;

  const { load, persist } = storeCore;
  const backend = () => storeCore.backend();

  const byDateDesc = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

  return {
    SCHEMA_VERSION,
    textToHtml,
    /** 'indexedDB' or 'localStorage' (after first use). */
    async storageKind() { await load(); return backend().kind; },

    /* ---------- Pages ---------- */
    /** opts: { sort: 'newest'|'oldest', tag: tagId, favorite: true } */
    async listPages(opts = {}) {
      let list = (await load()).pages.slice();
      if (opts.tag) list = list.filter(e => e.tags.includes(opts.tag));
      if (opts.favorite) list = list.filter(e => e.favorite);
      list.sort(byDateDesc);
      if (opts.sort === 'oldest') list.reverse();
      return copy(list);
    },
    async getPage(id) { return copy((await load()).pages.find(e => e.id === id) || null); },
    /** Creates (no id) or updates (with id). Photos removed from the page (attachments or background) are deleted. */
    async savePage(page) {
      const data = await load();
      const i = page.id ? data.pages.findIndex(e => e.id === page.id) : -1;
      const before = i >= 0 ? data.pages[i] : null;
      const saved = normalizePage({ ...(before || {}), ...page, id: page.id || newId('e'), updatedAt: now() });
      if (i >= 0) data.pages[i] = saved; else data.pages.push(saved);
      await persist();
      if (before) { const keep = ownedImages(saved); for (const img of ownedImages(before)) if (!keep.includes(img)) await backend().deleteImage(img); }
      return copy(saved);
    },
    async deletePage(id) {
      const data = await load();
      const e = data.pages.find(x => x.id === id);
      data.pages = data.pages.filter(x => x.id !== id);
      await persist();
      for (const img of e ? ownedImages(e) : []) await backend().deleteImage(img);
    },

    /* ---------- Tags ---------- */
    async listTags() {
      const data = await load();
      return copy(data.tags.map(tag => ({ ...tag, count: data.pages.filter(e => e.tags.includes(tag.id)).length })));
    },
    async saveTag(tag) {
      const data = await load();
      const i = tag.id ? data.tags.findIndex(x => x.id === tag.id) : -1;
      const saved = { ...(i >= 0 ? data.tags[i] : {}), ...tag, id: tag.id || newId('tag') };
      if (tag.name) delete saved.nameKey;
      if (i >= 0) data.tags[i] = saved; else data.tags.push(saved);
      await persist();
      return copy(saved);
    },
    async deleteTag(id) {
      const data = await load();
      data.tags = data.tags.filter(x => x.id !== id);
      data.pages.forEach(e => { e.tags = e.tags.filter(tagId => tagId !== id); });
      await persist();
    },

    /* ---------- Settings ---------- */
    async getSetting(key, fallback = null) {
      const v = (await load()).settings[key];
      return v === undefined ? fallback : copy(v);
    },
    async setSetting(key, value) { (await load()).settings[key] = copy(value); await persist(); },

    /* ---------- Photos ---------- */
    /** Deletes photos that were saved but not kept by any page (e.g. inserted in the editor, then removed). */
    async discardImages(ids) {
      const data = await load();
      const used = new Set(data.pages.flatMap(ownedImages));
      for (const id of ids) if (!used.has(id)) await backend().deleteImage(id);
    },
    /** Stores a photo (data URL) and returns its id. Use the id in page.images. */
    async saveImage(dataUrl) { await load(); const id = newId('img'); await backend().putImage(id, dataUrl); return id; },
    async getImage(id) { await load(); return (await backend().getImage(id)) || SAMPLE_IMAGES[id] || null; },
  };
})();
