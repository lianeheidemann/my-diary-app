/* Screen registry (each js/pages/<screen>.js adds its own) and shared components. */
const pages = {};


/** i18n text with values: tf('backup.summary', {pages: 3}) replaces {pages} with 3. */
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

/** Information dialog with a single OK button (e.g. the "?" help in Settings), with an optional list of points
    under the message. Focus returns to the element that opened it. Returns a Promise that resolves on close. */
function infoDialog(message, items = []) {
  return new Promise(resolve => {
    const opener = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'dialog-backdrop';
    wrap.innerHTML = `<div class="dialog card" role="alertdialog" aria-modal="true" aria-labelledby="dialog-msg">
      <p id="dialog-msg">${esc(message)}</p>${items.length ? `<ul class="dialog-list">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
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
function promptDialog({ label, value = '', confirmLabel, maxLength = 40, allowEmpty = false }) {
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
    wrap.querySelector('form').addEventListener('submit', e => { e.preventDefault(); close(input.value.trim() || (allowEmpty ? '' : null)); });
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
/** "1 page" / "3 pages". */
const pageCount = n => (n === 1 ? t('tags.countOne') : tf('tags.countMany', { n }));
/** Tag chips linking to each tag's list (ids not found among `tags` are skipped). */
function tagLinks(ids, tags) {
  const byId = Object.fromEntries(tags.map(x => [x.id, x]));
  const chips = ids.filter(id => byId[id]).map(id => `<a class="chip" href="#tags/${encodeURIComponent(id)}">${I('tag')}${esc(tagName(byId[id]))}</a>`);
  return chips.length ? `<div class="tag-row page-tags">${chips.join('')}</div>` : '';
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

/* ---- Note backgrounds (page.background: '' | preset | 'img:<imageId>') ---- */
const NOTE_BACKGROUNDS = ['rose', 'peach', 'lemon', 'mint', 'sky', 'lavender', 'lined', 'dots', 'sunset', 'night', 'ocean', 'petals', 'roses', 'garden', 'coffee'];
/** Name of a background, as shown to the user. */
const bgName = bg => t(!bg ? 'bg.none' : bg.startsWith('img:') ? 'bg.image' : NOTE_BACKGROUNDS.includes(bg) ? 'bg.' + bg : 'bg.none');
/** CSS classes for a background ('' for none). */
const noteBgClass = bg => (!bg ? '' : bg.startsWith('img:') ? 'nb nb-image' : NOTE_BACKGROUNDS.includes(bg) ? 'nb nb-' + bg : '');

/* ---- Sheet: a page that fills the screen (editor, page view and book with a background) ----
   .sheet-box takes the room left on the screen (fitSheets) and is a size container (backgrounds can be sized in
   cqw / cqh); .sheet inside it carries the background and scrolls its content: a scroll container's own background
   doesn't move, so the picture stays still while date, title and text scroll over it (styles/sheet.css). */
/** HTML of a sheet: `cls` and `attrs` go on .sheet (background classes, id…), `inner` is its content,
    `outside` sits in the box but doesn't scroll (e.g. the book's ribbon). */
const sheetHtml = ({ cls = '', attrs = '', inner, outside = '', boxCls = '' }) =>
  `<div class="sheet-box${boxCls ? ' ' + boxCls : ''}">${outside}<div class="sheet ${cls}"${attrs}>${inner}</div></div>`;
/** Gives each .sheet-box the height left on the screen under its top (above the bottom bar on phones, and above
    --sheet-room set on the box for what must stay visible after it). Runs after each render and on resize. */
function fitSheets() {
  const boxes = document.querySelectorAll('.sheet-box');
  if (!boxes.length) return;
  const root = getComputedStyle(document.documentElement);
  const zoom = parseFloat(root.getPropertyValue('--zoom')) || 1;
  const nav = document.querySelector('.mobile-nav');
  const navTop = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect().top : innerHeight;
  boxes.forEach(box => {
    const room = parseFloat(getComputedStyle(box).getPropertyValue('--sheet-room')) || 0;
    const top = box.getBoundingClientRect().top + scrollY;
    const h = (navTop - top) / zoom - room;
    box.style.setProperty('--sheet-h', Math.max(h, parseFloat(root.getPropertyValue('--sheet-min-h')) || 0) + 'px');
  });
}
addEventListener('resize', () => fitSheets());
/** Extra attribute marking an image background, loaded afterwards by hydrateNoteBackgrounds. */
const noteBgAttr = bg => (bg && bg.startsWith('img:') ? ` data-bg-img="${esc(bg.slice(4))}"` : '');
/** Attributes for the colors chosen for a page's background (bgTone: the drawing, bgPaper: the paper):
    data-tone / data-paper plus the CSS variables they use (styles/backgrounds.css). '' without a background. */
function noteColorAttr(e) {
  if (!e || !e.background) return '';
  const tone = HEX_COLOR.test(e.bgTone || '') ? e.bgTone : '', paper = HEX_COLOR.test(e.bgPaper || '') ? e.bgPaper : '';
  const vars = [tone && `--nb-tone:${tone}`, paper && `--nb-paper:${paper}`].filter(Boolean).join(';');
  return (tone ? ` data-tone="${tone}"` : '') + (paper ? ` data-paper="${paper}"` : '') + (vars ? ` style="${vars}"` : '');
}
/** The same on an element already on screen ('' removes a color). */
function setNoteColors(el, tone, paper) {
  [['tone', tone], ['paper', paper]].forEach(([k, v]) => {
    if (HEX_COLOR.test(v || '')) { el.dataset[k] = v; el.style.setProperty('--nb-' + k, v); }
    else { delete el.dataset[k]; el.style.removeProperty('--nb-' + k); }
  });
}
/** Puts the stored images into the elements that use an image background. */
async function hydrateNoteBackgrounds(root) {
  for (const el of root.querySelectorAll('[data-bg-img]')) {
    const url = await store.getImage(el.dataset.bgImg);
    if (url) el.style.setProperty('--nb-img', `url("${url}")`);
  }
}

/* ---- Page text size (page.fontSize: 7–20 px, or null for the default chosen in Settings) ---- */
const FONT_SIZES = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const DEFAULT_FONT_SIZE = 14;   // until the user picks another one in Settings (see currentTextSize in app.js)
/** ` data-size="N"` for a page with a chosen size, '' otherwise. */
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

/** Loads the photos placed in a page's text (img[data-img] inside `root`) from the store.
    zoom: a tap opens the photo full screen (not in the editor). */
async function hydrateRichImages(root, { zoom = true } = {}) {
  richBoxColors(root);
  for (const img of root.querySelectorAll('img[data-img]')) {
    if (!img.getAttribute('src')) {
      const url = await store.getImage(img.dataset.img);
      if (url) img.src = url; else img.classList.add('rich-img-missing');
    }
    richCaption(img);
    if (zoom && !img.dataset.zoom) { img.dataset.zoom = '1'; img.addEventListener('click', () => openLightbox(img.src)); }
  }
  for (const audio of root.querySelectorAll('audio[data-audio]')) {      // voice recordings: same store as the photos
    if (!audio.getAttribute('src')) {
      const url = await store.getImage(audio.dataset.audio);
      if (url) audio.src = url;
    }
    richVoice(audio);
  }
}

/** Number of photos of a page: attachments plus the ones in the text. */
const pagePhotoCount = e => (e.images ? e.images.length : 0) + (e.body ? (String(e.body).match(/data-img="/g) || []).length : 0);

/* ---- Pages ---- */
/** Displayed title: the one typed by the user or, for samples, the translated text. */
const pageTitle = e => e.title || (e.titleKey ? t(e.titleKey) : '') || t('page.untitled');

/** Card for a store page (Home list, Pages, Favorites…). `extra`: optional HTML line under the date (e.g. a search snippet). */
function pageCard(e, extra = '') {
  const d = fromIso(e.date);
  return `<a class="page" href="#page/${encodeURIComponent(e.id)}" data-id="${esc(e.id)}">
    <div class="date-box">${dayNum(d)}<small>${monShort(d)}</small></div>
    <div class="page-info"><strong>${esc(pageTitle(e))}</strong><span>${wdShort(d)} · ${yearNum(d)}${pagePhotoCount(e) ? `<span class="page-photos" aria-label="${tf('photo.count', { n: pagePhotoCount(e) })}">${I('image')}${pagePhotoCount(e)}</span>` : ''}</span>${extra}</div>
    <button class="star${e.favorite ? ' on' : ''}" type="button" aria-label="${t('action.favorite')}" aria-pressed="${!!e.favorite}">${e.favorite ? '★' : '☆'}</button>
  </a>`;
}

/** Page list, or the empty state (text keys for the title and the hint). */
function pageList(list, empty = { title: 'list.empty', hint: 'list.emptyHint' }) {
  if (!list.length) {
    return `<div class="panel simple-empty"><div class="empty-icon">${I('book')}</div>
      <h2>${t(empty.title)}</h2><p>${t(empty.hint)}</p>
      <a class="btn-primary" href="#new">${I('plus')}${t('home.new')}</a></div>`;
  }
  return `<div class="pages">${list.map(e => pageCard(e)).join('')}</div>`;
}

/** Wires up the cards' star: toggles it and saves to the store. */
function bindPageCards(root) {
  root.querySelectorAll('.page .star').forEach(b => b.addEventListener('click', async ev => {
    ev.preventDefault();
    ev.stopPropagation();
    const on = !b.classList.contains('on');
    b.classList.toggle('on', on);
    b.textContent = on ? '★' : '☆';
    b.setAttribute('aria-pressed', on);
    const id = b.closest('.page')?.dataset.id;
    if (id) await store.savePage({ id, favorite: on });
    if (currentRoute().key === 'favorites') render();   // an unstarred page leaves the favorites list
  }));
}
