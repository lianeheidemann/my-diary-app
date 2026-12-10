/* Diary data layer. Everything stays on the device.

   Where it is stored:
   - IndexedDB (database "my-diary": "kv" with the data and "images" with the photos), when available;
   - localStorage as a fallback (Node in the tests, or if IndexedDB fails on the device).
   On the first launch with IndexedDB, old localStorage data ('diario.dados') is migrated
   automatically; the old key is only removed after the write is confirmed.
   The localStorage key names keep their original (Portuguese) spelling so existing data is found.

   Data format: { schemaVersion, pages: [Page], tags: [Tag], settings: {}, changedAt }
   Page: { id, date:'YYYY-MM-DD', title, titleKey?, body (sanitized HTML, see js/editor/sanitize.js), bodyKey?, tags:[tagId], images:[imageId],
            background ('' | preset name | 'img:<imageId>'), bgTone / bgPaper ('' | '#rrggbb': colors of the drawing / paper), fontSize (7–16 px, or null = default),
            favorite, createdAt, updatedAt }   (titleKey/bodyKey: samples translated via i18n)
   Tag:   { id, name, nameKey? }
   Photo: data URL (image/jpeg), stored separately, by id.

   Public API (all asynchronous): listPages, getPage, savePage, deletePage, listTags, saveTag,
   deleteTag, getSetting, setSetting, saveImage, getImage, discardImages, exportAll, importAll, summarize, changedAt, reset. */
const store = (() => {
  const LS_KEY = 'diario.dados';
  const LS_IMG = 'diario.img.';
  const DB_NAME = 'my-diary';
  const SCHEMA_VERSION = 4;           // 2: pages gained "images"; 3: body is HTML (was plain text); 4: formatted samples
  const BACKUP_FORMAT = 1;

  const SEED_TAGS = ['ideas', 'events', 'personal', 'projects', 'inspiration']
    .map(k => ({ id: 'tag-' + k, name: '', nameKey: 'tag.' + k }));
  /* Samples: each one shows different formatting (the HTML lives in js/i18n/en.js and pt.js, demo.b1…b5, in both languages). */
  const SAMPLE_LOOK = {
    'demo-1': { bodyKey: 'demo.b1', background: 'ocean' },                   // bold, bullets, italic quote, under-the-sea paper
    'demo-2': { bodyKey: 'demo.b2', background: 'lined' },                   // checklist, underline
    'demo-3': { bodyKey: 'demo.b3', background: 'lemon' },                   // numbered list, strikethrough
    'demo-4': { bodyKey: 'demo.b4', background: 'lavender', fontSize: 16 },  // centered quote, larger text
    'demo-5': { bodyKey: 'demo.b5', background: 'mint' },                    // bullets, checklist, right-aligned
  };
  const SEED_PAGES = [
    { id: 'demo-1', date: '2026-12-01', titleKey: 'demo.e1', tags: ['tag-events'] },
    { id: 'demo-2', date: '2026-11-30', titleKey: 'demo.e2', tags: ['tag-personal'] },
    { id: 'demo-3', date: '2026-11-28', titleKey: 'demo.e3', tags: ['tag-ideas', 'tag-projects'], favorite: true },
    { id: 'demo-4', date: '2026-11-24', titleKey: 'demo.e4', tags: ['tag-inspiration'] },
    { id: 'demo-5', date: '2026-11-19', titleKey: 'demo.e5', tags: ['tag-personal'], favorite: true },
  ].map(e => ({ ...e, ...SAMPLE_LOOK[e.id] }));

  /* Illustrations of the samples: files shipped with the app (assets/samples/), never copied into the store or backups.
     Their ids follow the photo id format, so the sanitizer and the editor treat them like any photo. */
  const SAMPLE_IMAGES = { 'img-sample-coffee': 'assets/samples/coffee.svg', 'img-sample-pasta': 'assets/samples/pasta.svg' };
  const now = () => new Date().toISOString();
  const newId = prefix => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const copy = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
  /** Plain text → editor HTML: one <div> per line, an empty line as <div><br></div> (what the editor itself produces). */
  const textToHtml = text => String(text || '').split('\n')
    .map(line => '<div>' + (line ? line.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) : '<br>') + '</div>')
    .join('');

  /** A color chosen for a background ('#rrggbb'), or '' for none. */
  const hexColor = v => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '');
  function normalizePage(e) {
    return {
      id: e.id, date: e.date, title: e.title || '', body: e.body || '',
      ...(e.titleKey ? { titleKey: e.titleKey } : {}), ...(e.bodyKey ? { bodyKey: e.bodyKey } : {}),
      tags: Array.isArray(e.tags) ? e.tags : [], images: Array.isArray(e.images) ? e.images : [],
      background: typeof e.background === 'string' ? e.background : '',
      bgTone: hexColor(e.bgTone), bgPaper: hexColor(e.bgPaper),
      fontSize: Number.isInteger(e.fontSize) && e.fontSize >= 7 && e.fontSize <= 20 ? e.fontSize : null,
      favorite: !!e.favorite, createdAt: e.createdAt || now(), updatedAt: e.updatedAt || e.createdAt || now(),
    };
  }
  /** Photos placed in the text of a page (img data-img="…" in its HTML body). */
  const bodyImages = e => [...String(e.body || '').matchAll(/data-(?:img|audio)="(img-[a-z0-9-]+)"/g)].map(m => m[1]);   // photos and voice recordings
  /** Photos a page owns: its attachments, the photos in its text and its background image, if any. */
  const ownedImages = e => (e.images || []).concat(bodyImages(e), e.background && e.background.startsWith('img:') ? [e.background.slice(4)] : []);
  const seed = () => ({ schemaVersion: SCHEMA_VERSION, pages: SEED_PAGES.map(normalizePage), tags: copy(SEED_TAGS), settings: {} });

  /* Format migrations: MIGRATIONS[n] goes from version n to n+1. */
  const MIGRATIONS = {
    0: d => ({ ...seed(), ...d }),
    1: d => ({ ...d, pages: (d.pages || []).map(normalizePage) }),
    2: d => ({ ...d, pages: d.pages.map(e => ({ ...e, body: e.body ? textToHtml(e.body) : '' })) }),
    // Samples the user never edited (still translated, no own text) get the formatted versions.
    3: d => ({ ...d, pages: d.pages.map(e => {
      const look = SAMPLE_LOOK[e.id];
      if (!look || !e.titleKey || e.body) return e;
      return { ...e, bodyKey: look.bodyKey, background: e.background || look.background || '', fontSize: e.fontSize || look.fontSize || null };
    }) }),
  };
  /** Data and backups saved before 2.4.0 call the pages "entries"; read them as "pages". */
  const renameEntries = d => {
    if (!d || Array.isArray(d.pages) || !Array.isArray(d.entries)) return d;
    const { entries, ...rest } = d;
    return { ...rest, pages: entries };
  };
  function migrate(data) {
    data = { pages: [], tags: [], settings: {}, ...renameEntries(data) };
    while ((data.schemaVersion || 0) < SCHEMA_VERSION) {
      const from = data.schemaVersion || 0;
      data = MIGRATIONS[from](data);
      data.schemaVersion = from + 1;
    }
    return data;
  }

  /* ---------- Where to store ---------- */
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

  const byDateDesc = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
  const isBackup = b => b && b.app === 'my-diary' && b.data && Array.isArray(renameEntries(b.data).pages) && Array.isArray(b.data.tags);

  return {
    SCHEMA_VERSION,
    textToHtml,
    /** 'indexedDB' or 'localStorage' (after first use). */
    async storageKind() { await load(); return backend.kind; },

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
      if (before) { const keep = ownedImages(saved); for (const img of ownedImages(before)) if (!keep.includes(img)) await backend.deleteImage(img); }
      return copy(saved);
    },
    async deletePage(id) {
      const data = await load();
      const e = data.pages.find(x => x.id === id);
      data.pages = data.pages.filter(x => x.id !== id);
      await persist();
      for (const img of e ? ownedImages(e) : []) await backend.deleteImage(img);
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
    /** Stores a photo (data URL) and returns its id. Use the id in page.images. */
    /** Deletes photos that were saved but not kept by any page (e.g. inserted in the editor, then removed). */
    async discardImages(ids) {
      const data = await load();
      const used = new Set(data.pages.flatMap(ownedImages));
      for (const id of ids) if (!used.has(id)) await backend.deleteImage(id);
    },
    async saveImage(dataUrl) { await load(); const id = newId('img'); await backend.putImage(id, dataUrl); return id; },
    async getImage(id) { await load(); return (await backend.getImage(id)) || SAMPLE_IMAGES[id] || null; },

    /* ---------- Backup ---------- */
    /** When the data last changed (ISO time; '' if never saved). */
    async changedAt() { return (await load()).changedAt || ''; },
    /** Everything in a single object (data + photos), ready for JSON.stringify. */
    async exportAll() {
      const data = await load();
      const all = await backend.allImages();
      const used = new Set(data.pages.flatMap(ownedImages));
      const images = Object.fromEntries(Object.entries(all).filter(([id]) => used.has(id)));
      return { app: 'my-diary', format: BACKUP_FORMAT, schemaVersion: SCHEMA_VERSION, exportedAt: now(), data: copy(data), images };
    },
    /** Counts to show before importing. Accepts a backup or nothing (= current data). */
    async summarize(backup) {
      const d = backup ? renameEntries(backup.data) : await load();
      const images = backup ? Object.keys(backup.images || {}).length : (await load()).pages.reduce((n, e) => n + ownedImages(e).length, 0);
      return { pages: d.pages.length, tags: d.tags.length, images };
    },
    /** Checks that the object is a valid backup. Throws Error('invalid' | 'newer'). */
    validateBackup(backup) {
      if (!isBackup(backup)) throw new Error('invalid');
      if ((backup.schemaVersion || 0) > SCHEMA_VERSION || (backup.format || 0) > BACKUP_FORMAT) throw new Error('newer');
      return true;
    },
    /** Replaces ALL data and photos with the backup's. */
    async importAll(backup) {
      this.validateBackup(backup);
      await load();
      cache = migrate(copy(backup.data));
      await backend.clearImages();
      for (const [id, url] of Object.entries(backup.images || {})) await backend.putImage(id, url);
      await persist();
    },

    /** Erases everything and goes back to the samples. */
    async reset() { await load(); await backend.clearImages(); cache = seed(); await persist(); },
  };
})();
