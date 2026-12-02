/* Screen registry (each js/pages/<screen>.js adds its own) and shared components. */
const pages = {};


/** i18n text with values: tf('backup.summary', {entries: 3}) replaces {entries} with 3. */
function tf(key, vars = {}) {
  return t(key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

/** Escapes text typed by the user before putting it into HTML. */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Quick notice at the bottom ("Saved", "Deleted"…). */
function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

/** Custom confirmation dialog (the native confirm() does not show in the Android WebView).
    Returns a Promise<boolean>. */
function confirmDialog({ message, confirmLabel, danger = false }) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'dialog-backdrop';
    wrap.innerHTML = `<div class="dialog card" role="alertdialog" aria-modal="true" aria-labelledby="dialog-msg">
      <p id="dialog-msg">${esc(message)}</p>
      <div class="dialog-actions">
        <button class="btn" type="button" data-answer="no">${t('action.cancel')}</button>
        <button class="btn-primary${danger ? ' btn-danger' : ''}" type="button" data-answer="yes">${esc(confirmLabel)}</button>
      </div></div>`;
    const close = answer => { wrap.remove(); document.removeEventListener('keydown', onKey); resolve(answer); };
    const onKey = e => { if (e.key === 'Escape') close(false); };
    wrap.addEventListener('click', e => {
      if (e.target === wrap) return close(false);
      const b = e.target.closest('[data-answer]');
      if (b) close(b.dataset.answer === 'yes');
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    wrap.querySelector('[data-answer="yes"]').focus();
  });
}

/** Information dialog with a single OK button (e.g. the "?" help in Settings).
    Focus returns to the element that opened it. Returns a Promise that resolves on close. */
function infoDialog(message) {
  return new Promise(resolve => {
    const opener = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'dialog-backdrop';
    wrap.innerHTML = `<div class="dialog card" role="alertdialog" aria-modal="true" aria-labelledby="dialog-msg">
      <p id="dialog-msg">${esc(message)}</p>
      <div class="dialog-actions"><button class="btn-primary" type="button" data-answer="ok">${t('action.ok')}</button></div></div>`;
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); opener?.focus?.(); resolve(); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-answer]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    wrap.querySelector('[data-answer="ok"]').focus();
  });
}

/** Custom text input dialog (the native prompt() does not show in the Android WebView).
    Returns a Promise<string|null> (null = cancelled; the text is trimmed). */
function promptDialog({ label, value = '', confirmLabel, maxLength = 40 }) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'dialog-backdrop';
    wrap.innerHTML = `<form class="dialog card" role="dialog" aria-modal="true" aria-labelledby="dialog-label">
      <label class="dialog-label" id="dialog-label" for="dialog-input">${esc(label)}</label>
      <input class="input" id="dialog-input" maxlength="${maxLength}" value="${esc(value)}" autocomplete="off">
      <div class="dialog-actions">
        <button class="btn" type="button" data-answer="no">${t('action.cancel')}</button>
        <button class="btn-primary" type="submit" data-answer="yes">${esc(confirmLabel)}</button>
      </div></form>`;
    const input = wrap.querySelector('input');
    const close = answer => { wrap.remove(); document.removeEventListener('keydown', onKey); resolve(answer); };
    const onKey = e => { if (e.key === 'Escape') close(null); };
    wrap.querySelector('form').addEventListener('submit', e => { e.preventDefault(); close(input.value.trim() || null); });
    wrap.addEventListener('click', e => {
      if (e.target === wrap || e.target.closest('[data-answer="no"]')) close(null);
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    input.focus();
    input.select();
  });
}

/* ---- Tags ---- */
/** Displayed tag name: the one typed by the user or, for samples, the translated text. */
const tagName = tag => tag.name || (tag.nameKey ? t(tag.nameKey) : '');
/** "1 entry" / "3 entries". */
const entryCount = n => (n === 1 ? t('tags.countOne') : tf('tags.countMany', { n }));
/** Tag chips linking to each tag's list (ids not found among `tags` are skipped). */
function tagLinks(ids, tags) {
  const byId = Object.fromEntries(tags.map(x => [x.id, x]));
  const chips = ids.filter(id => byId[id]).map(id => `<a class="chip" href="#tags/${encodeURIComponent(id)}">${I('tag')}${esc(tagName(byId[id]))}</a>`);
  return chips.length ? `<div class="tag-row entry-tags">${chips.join('')}</div>` : '';
}
/** Asks for a tag name and creates it. Returns the new tag, or null (cancelled or name already used). */
async function createTagFlow() {
  const name = await promptDialog({ label: t('tags.name'), confirmLabel: t('tags.create') });
  if (!name) return null;
  const tags = await store.listTags();
  if (tags.some(x => tagName(x).toLocaleLowerCase() === name.toLocaleLowerCase())) { toast(t('tags.exists')); return null; }
  const tag = await store.saveTag({ name });
  toast(t('tags.created'));
  return tag;
}

/* ---- View preferences (#view) ---- */
/** mode: 'list' | 'grid' | 'timeline' (older saves may hold 'book'/'calendar': treated as list); sort: 'newest' | 'oldest'; tag: tag id or '' (all). */
const VIEW_DEFAULT = { mode: 'list', sort: 'newest', tag: '' };
const VIEW_ROUTES = { list: '#pages', grid: '#pages', timeline: '#pages' };
async function viewSettings() { return { ...VIEW_DEFAULT, ...(await store.getSetting('view', {})) }; }
async function saveViewSettings(changes) { await store.setSetting('view', { ...(await viewSettings()), ...changes }); }

/* ---- Note backgrounds (entry.background: '' | preset | 'img:<imageId>') ---- */
const NOTE_BACKGROUNDS = ['rose', 'peach', 'lemon', 'mint', 'sky', 'lavender', 'lined', 'dots', 'sunset', 'night'];
/** CSS classes for a background ('' for none). */
const noteBgClass = bg => (!bg ? '' : bg.startsWith('img:') ? 'nb nb-image' : NOTE_BACKGROUNDS.includes(bg) ? 'nb nb-' + bg : '');
/** Extra attribute marking an image background, loaded afterwards by hydrateNoteBackgrounds. */
const noteBgAttr = bg => (bg && bg.startsWith('img:') ? ` data-bg-img="${esc(bg.slice(4))}"` : '');
/** Puts the stored images into the elements that use an image background. */
async function hydrateNoteBackgrounds(root) {
  for (const el of root.querySelectorAll('[data-bg-img]')) {
    const url = await store.getImage(el.dataset.bgImg);
    if (url) el.style.setProperty('--nb-img', `url("${url}")`);
  }
}

/* ---- Entry text size (entry.fontSize: 7–20 px, or null for the default chosen in Settings) ---- */
const FONT_SIZES = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const DEFAULT_FONT_SIZE = 14;   // until the user picks another one in Settings (see currentTextSize in app.js)
/** ` data-size="N"` for an entry with a chosen size, '' otherwise. */
const fontSizeAttr = e => (e && FONT_SIZES.includes(e.fontSize) ? ` data-size="${e.fontSize}"` : '');

/* ---- Photos ---- */
const MAX_PHOTOS = 10;
const PHOTO_MAX_SIDE = 1600;     // px of the longest side after resizing
const PHOTO_QUALITY = 0.85;      // JPEG

/** Shrinks a chosen photo (File) to at most PHOTO_MAX_SIDE and returns a JPEG data URL. */
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', PHOTO_QUALITY));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('invalid image')); };
    img.src = url;
  });
}

/** Thumbnail grid (images are loaded afterwards by hydratePhotos). */
function photoGrid(ids, { removable = false } = {}) {
  return ids.map(id => `<div class="photo">
    <button class="photo-open" type="button" data-photo="${esc(id)}" aria-label="${t('photo.open')}"><img alt="" data-img="${esc(id)}"></button>
    ${removable ? `<button class="photo-remove" type="button" data-remove="${esc(id)}" aria-label="${t('photo.remove')}">✕</button>` : ''}
  </div>`).join('');
}

/** Loads the photos from the store into the thumbnails and wires up tap-to-enlarge. */
async function hydratePhotos(root) {
  for (const img of root.querySelectorAll('img[data-img]')) {
    const url = await store.getImage(img.dataset.img);
    if (url) img.src = url; else img.closest('.photo')?.classList.add('photo-missing');
  }
  root.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => openLightbox(b.querySelector('img')?.src)));
}

/* ---- Book appearance (Diary → palette), store setting "bookLook" ---- */
const BOOK_PAPERS = ['classic', 'rose', 'cream', 'lavender', 'night'];
const BOOK_LOOK_DEFAULT = { paper: 'classic', font: 'serif', branch: true };
async function bookLook() {
  const v = { ...BOOK_LOOK_DEFAULT, ...(await store.getSetting('bookLook', {})) };
  return { paper: BOOK_PAPERS.includes(v.paper) ? v.paper : 'classic', font: v.font === 'sans' ? 'sans' : 'serif', branch: v.branch !== false };
}
/** data-* attributes for the .book element. */
const bookLookAttrs = l => ` data-paper="${l.paper}" data-font="${l.font}" data-branch="${l.branch ? 'on' : 'off'}"`;
const PAPER_NAME = { classic: 'book.paperClassic', rose: 'book.paperRose', cream: 'book.paperCream', lavender: 'book.paperLavender', night: 'book.paperNight' };

/** Panel to choose the paper, the font and the plant of the book. Each choice is saved at once and
    passed to onChange (live preview). Focus returns to the element that opened it. */
async function bookLookDialog(onChange) {
  let look = await bookLook();
  const opener = document.activeElement;
  const wrap = document.createElement('div');
  wrap.className = 'dialog-backdrop';
  const render = () => {
    const chip = (attr, value, label, on) => `<button class="chip${on ? ' selected' : ''}" type="button" data-${attr}="${value}" aria-pressed="${on}">${t(label)}</button>`;
    wrap.innerHTML = `<div class="dialog card" role="dialog" aria-modal="true" aria-labelledby="look-title">
      <h2 class="dialog-title" id="look-title">${t('book.look')}</h2>
      <span class="dialog-label" id="look-paper">${t('book.paper')}</span>
      <div class="look-row" role="radiogroup" aria-labelledby="look-paper">${BOOK_PAPERS.map(p => `<button class="bg-swatch paper-swatch" type="button" role="radio" data-paper="${p}" aria-checked="${look.paper === p}" aria-label="${t(PAPER_NAME[p])}" title="${t(PAPER_NAME[p])}"></button>`).join('')}</div>
      <span class="dialog-label" id="look-font">${t('book.font')}</span>
      <div class="look-row" role="group" aria-labelledby="look-font">${chip('font', 'serif', 'book.serif', look.font === 'serif')}${chip('font', 'sans', 'book.sans', look.font === 'sans')}</div>
      <span class="dialog-label" id="look-branch">${t('book.branch')}</span>
      <div class="look-row" role="group" aria-labelledby="look-branch">${chip('branch', 'on', 'lock.on', look.branch)}${chip('branch', 'off', 'lock.off', !look.branch)}</div>
      <div class="dialog-actions"><button class="btn-primary" type="button" data-answer="ok">${t('action.ok')}</button></div></div>`;
  };
  render();
  return new Promise(resolve => {
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); opener?.focus?.(); resolve(look); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    wrap.addEventListener('click', async e => {
      if (e.target === wrap || e.target.closest('[data-answer]')) return close();
      const b = e.target.closest('[data-paper],[data-font],[data-branch]');
      if (!b) return;
      if (b.dataset.paper) look = { ...look, paper: b.dataset.paper };
      if (b.dataset.font) look = { ...look, font: b.dataset.font };
      if (b.dataset.branch) look = { ...look, branch: b.dataset.branch === 'on' };
      onChange(look);                                   // live preview first, then save
      const sel = b.dataset.paper ? `[data-paper="${b.dataset.paper}"]` : b.dataset.font ? `[data-font="${b.dataset.font}"]` : `[data-branch="${b.dataset.branch}"]`;
      render();
      wrap.querySelector(sel)?.focus();
      await store.setSetting('bookLook', look);
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    wrap.querySelector('[aria-checked="true"]').focus();
  });
}

/** Shows a photo full screen; a tap or Escape closes it. */
function openLightbox(src) {
  if (!src) return;
  const view = document.createElement('div');
  view.className = 'lightbox';
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-label', t('photo.open'));
  view.innerHTML = `<img alt="" src="${src}"><button class="icon-btn lightbox-close" type="button" aria-label="${t('photo.close')}">✕</button>`;
  const close = () => { view.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = ev => { if (ev.key === 'Escape') close(); };
  view.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  document.body.appendChild(view);
}

/** Loads the photos placed in an entry's text (img[data-img] inside `root`) from the store.
    zoom: a tap opens the photo full screen (not in the editor). */
async function hydrateRichImages(root, { zoom = true } = {}) {
  for (const img of root.querySelectorAll('img[data-img]')) {
    if (!img.getAttribute('src')) {
      const url = await store.getImage(img.dataset.img);
      if (url) img.src = url; else img.classList.add('rich-img-missing');
    }
    if (zoom && !img.dataset.zoom) { img.dataset.zoom = '1'; img.addEventListener('click', () => openLightbox(img.src)); }
  }
}

/** Number of photos of an entry: attachments plus the ones in the text. */
const entryPhotoCount = e => (e.images ? e.images.length : 0) + (e.body ? (String(e.body).match(/data-img="/g) || []).length : 0);

/* ---- Entries ---- */
/** Displayed title: the one typed by the user or, for samples, the translated text. */
const entryTitle = e => e.title || (e.titleKey ? t(e.titleKey) : '') || t('entry.untitled');

/** Card for a store entry (Home list, Pages, Favorites…). `extra`: optional HTML line under the date (e.g. a search snippet). */
function entryCard(e, extra = '') {
  const d = fromIso(e.date);
  return `<a class="entry" href="#entry/${encodeURIComponent(e.id)}" data-id="${esc(e.id)}">
    <div class="date-box">${dayNum(d)}<small>${monShort(d)}</small></div>
    <div class="entry-info"><strong>${esc(entryTitle(e))}</strong><span>${wdShort(d)} · ${yearNum(d)}${entryPhotoCount(e) ? `<span class="entry-photos" aria-label="${tf('photo.count', { n: entryPhotoCount(e) })}">${I('image')}${entryPhotoCount(e)}</span>` : ''}</span>${extra}</div>
    <button class="star${e.favorite ? ' on' : ''}" type="button" aria-label="${t('action.favorite')}" aria-pressed="${!!e.favorite}">${e.favorite ? '★' : '☆'}</button>
  </a>`;
}

/** Entry list, or the empty state (text keys for the title and the hint). */
function entryList(list, empty = { title: 'list.empty', hint: 'list.emptyHint' }) {
  if (!list.length) {
    return `<div class="panel simple-empty"><div class="empty-icon">${I('book')}</div>
      <h2>${t(empty.title)}</h2><p>${t(empty.hint)}</p>
      <a class="btn-primary" href="#new">${I('plus')}${t('home.new')}</a></div>`;
  }
  return `<div class="entries">${list.map(e => entryCard(e)).join('')}</div>`;
}

/** Wires up the cards' star: toggles it and saves to the store. */
function bindEntryCards(root) {
  root.querySelectorAll('.entry .star').forEach(b => b.addEventListener('click', async ev => {
    ev.preventDefault();
    ev.stopPropagation();
    const on = !b.classList.contains('on');
    b.classList.toggle('on', on);
    b.textContent = on ? '★' : '☆';
    b.setAttribute('aria-pressed', on);
    const id = b.closest('.entry')?.dataset.id;
    if (id) await store.saveEntry({ id, favorite: on });
    if (currentRoute().key === 'favorites') render();   // an unstarred entry leaves the favorites list
  }));
}
