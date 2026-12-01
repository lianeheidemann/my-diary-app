/* Camada de dados do diário. Tudo fica só no aparelho (localStorage).
   API assíncrona (Promises) de propósito: na etapa 18 o armazenamento muda
   para IndexedDB sem que as telas precisem mudar.

   Formato salvo em localStorage['diario.dados']:
   { schemaVersion, entries: [Entry], tags: [Tag], settings: {} }
   Entry: { id, date:'AAAA-MM-DD', title, titleKey?, body, bodyKey?, tags:[tagId],
            favorite, createdAt, updatedAt }   (titleKey/bodyKey: exemplos traduzidos via i18n)
   Tag:   { id, name, nameKey? } */
const store = (() => {
  const KEY = 'diario.dados';
  const SCHEMA_VERSION = 1;

  // Registros de exemplo gravados na primeira abertura (textos traduzidos por chave).
  const SEED_TAGS = ['ideas', 'events', 'personal', 'projects', 'inspiration']
    .map(k => ({ id: 'tag-' + k, name: '', nameKey: 'tag.' + k }));
  const SEED_ENTRIES = [
    { id: 'demo-1', date: '2026-12-01', titleKey: 'demo.e1', bodyKey: 'demo.page', tags: ['tag-events'] },
    { id: 'demo-2', date: '2026-11-30', titleKey: 'demo.e2', tags: ['tag-personal'] },
    { id: 'demo-3', date: '2026-11-28', titleKey: 'demo.e3', tags: ['tag-ideas', 'tag-projects'], favorite: true },
    { id: 'demo-4', date: '2026-11-24', titleKey: 'demo.e4', tags: ['tag-inspiration'] },
    { id: 'demo-5', date: '2026-11-19', titleKey: 'demo.e5', tags: ['tag-personal'], favorite: true },
  ];

  let cache = null;

  function now() { return new Date().toISOString(); }
  function newId(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function copy(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }

  function normalizeEntry(e) {
    return {
      id: e.id, date: e.date, title: e.title || '', body: e.body || '',
      ...(e.titleKey ? { titleKey: e.titleKey } : {}), ...(e.bodyKey ? { bodyKey: e.bodyKey } : {}),
      tags: Array.isArray(e.tags) ? e.tags : [], favorite: !!e.favorite,
      createdAt: e.createdAt || now(), updatedAt: e.updatedAt || e.createdAt || now(),
    };
  }

  function seed() {
    return { schemaVersion: SCHEMA_VERSION, entries: SEED_ENTRIES.map(normalizeEntry), tags: copy(SEED_TAGS), settings: {} };
  }

  // Migrações entre versões do esquema: adicione "n: data => data" ao mudar o formato.
  const MIGRATIONS = {};
  function migrate(data) {
    while ((data.schemaVersion || 0) < SCHEMA_VERSION) {
      const from = data.schemaVersion || 0;
      data = MIGRATIONS[from] ? MIGRATIONS[from](data) : { ...seed(), ...data };
      data.schemaVersion = from + 1;
    }
    return data;
  }

  function load() {
    if (cache) return cache;
    let data = null;
    try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
    cache = data ? migrate(data) : seed();
    if (!data || data.schemaVersion !== cache.schemaVersion) persist();
    return cache;
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* sem armazenamento: segue só em memória */ }
  }

  const byDateDesc = (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

  return {
    SCHEMA_VERSION,

    /** Registros. opts: { sort: 'newest'|'oldest', tag: tagId, favorite: true } */
    async listEntries(opts = {}) {
      let list = load().entries.slice();
      if (opts.tag) list = list.filter(e => e.tags.includes(opts.tag));
      if (opts.favorite) list = list.filter(e => e.favorite);
      list.sort(byDateDesc);
      if (opts.sort === 'oldest') list.reverse();
      return copy(list);
    },
    async getEntry(id) { return copy(load().entries.find(e => e.id === id) || null); },
    /** Cria (sem id) ou atualiza (com id). Devolve o registro salvo. */
    async saveEntry(entry) {
      const data = load();
      const i = entry.id ? data.entries.findIndex(e => e.id === entry.id) : -1;
      const saved = normalizeEntry({ ...(i >= 0 ? data.entries[i] : {}), ...entry, id: entry.id || newId('e'), updatedAt: now() });
      if (i >= 0) data.entries[i] = saved; else data.entries.push(saved);
      persist();
      return copy(saved);
    },
    async deleteEntry(id) {
      const data = load();
      data.entries = data.entries.filter(e => e.id !== id);
      persist();
    },

    /** Tags, com a contagem de registros de cada uma. */
    async listTags() {
      const data = load();
      return copy(data.tags.map(tag => ({ ...tag, count: data.entries.filter(e => e.tags.includes(tag.id)).length })));
    },
    async saveTag(tag) {
      const data = load();
      const i = tag.id ? data.tags.findIndex(x => x.id === tag.id) : -1;
      const saved = { ...(i >= 0 ? data.tags[i] : {}), ...tag, id: tag.id || newId('tag') };
      if (tag.name) delete saved.nameKey; // nome escrito pela pessoa substitui o de exemplo
      if (i >= 0) data.tags[i] = saved; else data.tags.push(saved);
      persist();
      return copy(saved);
    },
    async deleteTag(id) {
      const data = load();
      data.tags = data.tags.filter(x => x.id !== id);
      data.entries.forEach(e => { e.tags = e.tags.filter(tagId => tagId !== id); });
      persist();
    },

    /** Configurações simples (chave → valor). */
    async getSetting(key, fallback = null) {
      const v = load().settings[key];
      return v === undefined ? fallback : copy(v);
    },
    async setSetting(key, value) {
      load().settings[key] = copy(value);
      persist();
    },

    /** Apaga tudo e volta aos exemplos (uso em testes e, depois, em Configurações). */
    async reset() { cache = seed(); persist(); },
  };
})();
