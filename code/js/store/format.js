/* Data format of the diary (used by js/store.js): constants, the samples, page normalization, the photos a page owns
   and the migrations between format versions. Pure functions, no storage.

   Data format: { schemaVersion, pages: [Page], tags: [Tag], settings: {}, changedAt }
   Page: { id, date:'YYYY-MM-DD', title, titleKey?, body (sanitized HTML, see js/editor/sanitize.js), bodyKey?, tags:[tagId], images:[imageId],
            background ('' | preset name | 'img:<imageId>'), bgTone / bgPaper ('' | '#rrggbb': colors of the drawing / paper), fontSize (7–16 px, or null = default),
            favorite, createdAt, updatedAt }   (titleKey/bodyKey: samples translated via i18n)
   Tag:   { id, name, nameKey? }
   Photo: data URL (image/jpeg), stored separately, by id. */
const storeFormat = (() => {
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

  return { SCHEMA_VERSION, BACKUP_FORMAT, SAMPLE_IMAGES, now, newId, copy, textToHtml, hexColor, normalizePage, ownedImages, seed, renameEntries, migrate };
})();
