/* Router, header, language and theme. Loaded last: starts the interface.

   Each screen (js/pages/<screen>.js) registers in `pages.<screen>`:
     title, sub      text keys (i18n) for the title and the line above it (title may be a function of param)
     body(param)     the screen's HTML; may be async (e.g. reading the store)
     actions(param)  optional: HTML of the header buttons (default: theme + search)
     back            optional: back button target, or a function of param (default '#home'; false = no button)
     mount(param)    optional: wires up events once the HTML is on screen
   Routes: #screen or #screen/<param>  (e.g. #page/demo-1). */

/** Reads a saved preference, falling back to the key used up to 1.6.0 (Portuguese names). */
function pref(key, oldKey) { try { return localStorage.getItem(key) ?? localStorage.getItem(oldKey); } catch (e) { return null; } }

/* ---- Language: English by default; choice saved in localStorage ('lang') ---- */
let LANG = 'en';
{ const l = pref('lang', 'idioma'); if (l && I18N[l]) LANG = l; }
function t(k) { return (I18N[LANG] && I18N[LANG][k]) ?? I18N.en[k] ?? k; }
function toggleLang() {
  LANG = LANG === 'en' ? 'pt' : 'en';
  try { localStorage.setItem('lang', LANG); } catch (e) {}
  pages.settings.reminderSync();   // the reminder notification follows the language
  render();
}

const APP_VERSION = document.querySelector('meta[name=app-version]').content;
/* Old routes, kept so old links still work: Portuguese names (up to 1.6.0), #notes (renamed #pages in 2.3.0)
   and #entry/<id> (renamed #page/<id> in 2.4.0). */
const ALIASES = {
  inicio: 'home', livro: 'diary', diario: 'diary', novo: 'new', notas: 'pages', notes: 'pages', calendario: 'calendar',
  favoritos: 'favorites', visualizacao: 'view', registro: 'page', entry: 'page', configuracoes: 'settings',
};

/** Current route: { key, param }. */
function currentRoute() {
  const [raw, ...rest] = location.hash.slice(1).split('/');
  let key = ALIASES[raw] || raw || 'home';
  if (!pages[key]) key = 'home';
  return { key, param: rest.length ? decodeURIComponent(rest.join('/')) : null };
}

/* Default header buttons (screens can use them in `actions`). */
const headerButtons = {
  lang: () => `<button class="icon-btn lang-btn" id="lang" type="button" aria-label="${t('lang.switch')}" title="${t('lang.switch')}">${t('lang.button')}</button>`,
  theme: () => `<button class="icon-btn" id="theme" type="button" aria-label="${t('action.theme')}">${I('moon')}</button>`,
  search: () => `<a class="icon-btn" href="#search" aria-label="${t('action.search')}" title="${t('action.search')}">${I('search')}</a>`,
  edit: id => `<a class="icon-btn" href="#new/${encodeURIComponent(id)}" aria-label="${t('page.edit')}" title="${t('page.edit')}">${I('pencil')}</a>`,
  settings: () => `<a class="icon-btn" href="#settings" aria-label="${t('action.settings')}" title="${t('action.settings')}">${I('settings')}</a>`,
};

let renderId = 0;
async function render() {
  const id = ++renderId;                       // ignores results from earlier navigations
  if (window.leaveEditor) await window.leaveEditor();   // the editor saves what was written before the next screen reads it
  const { key, param } = currentRoute();
  const p = pages[key];
  const body = await p.body(param);
  if (id !== renderId) return;

  document.documentElement.lang = t('locale');
  RICH_BOXES.forEach(b => document.documentElement.style.setProperty('--box-label-' + b, JSON.stringify(t('box.' + b))));   // titles of the highlight boxes (CSS content)
  const titleKey = typeof p.title === 'function' ? p.title(param) : p.title;
  document.title = t(titleKey) + ' · ' + t('app.name');
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });

  const brand = `<span class="brand-inline"><img class="brand-mark logo-light" src="assets/icon/diary-icon-pink-v3-2.png" alt=""><img class="brand-mark logo-dark" src="assets/icon/diary-icon-pink-v3-2-dark.png" alt="">${t('app.name')}</span>`;
  const backTo = key === 'home' ? false : (typeof p.back === 'function' ? p.back(param) : (p.back ?? '#home'));
  const back = backTo ? `<a class="icon-btn back" href="${backTo}" aria-label="${t('action.back')}">${I('backarrow')}</a>` : '';
  const title = key === 'home'
    ? `<h1 class="page-title"><span class="desktop-title">${t('home.title')}</span><span class="mobile-brand">${brand}</span></h1>`
    : `<h1 class="page-title">${t(titleKey)}</h1>`;
  const actions = p.actions ? p.actions(param) : headerButtons.theme() + headerButtons.search();

  document.getElementById('main').innerHTML =
    `<header class="topbar"><div class="title-row">${back}<div class="title-text"><p class="eyebrow">${p.sub ? t(p.sub) : ''}</p>${title}</div></div><div class="top-actions">${actions}</div></header>${body}`;

  const navKey = (typeof p.nav === 'function' ? p.nav(param) : p.nav) || key;   // the bottom-bar item lit for this screen
  document.querySelectorAll('[data-nav]').forEach(a => {
    const on = a.dataset.nav === navKey;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');   // screen readers announce the current screen
  });
  document.getElementById('theme')?.addEventListener('click', toggleTheme);
  document.getElementById('lang')?.addEventListener('click', toggleLang);
  const name = await store.getSetting('name', '');
  document.querySelectorAll('[data-avatar]').forEach(e => { e.innerHTML = name ? esc(name.trim().charAt(0).toLocaleUpperCase()) : I('user'); });
  document.querySelectorAll('[data-version]').forEach(e => { e.textContent = t('app.name') + ' v' + APP_VERSION; });
  bindPageCards(document.getElementById('main'));
  hydrateNoteBackgrounds(document.getElementById('main'));
  if (p.mount) p.mount(param);
  window.scrollTo(0, 0);
  fitSheets();                                        // pages shown as a sheet fill the room left on screen
}

function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  try { window.AndroidApp && AndroidApp.setTheme(t); } catch (e) {}
}
function toggleTheme() {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(t);
  try { localStorage.setItem('theme', t); } catch (e) {}
}
/* Theme: dark by default; the button's choice is saved in localStorage ('theme') */
applyTheme(pref('theme', 'tema') === 'light' ? 'light' : 'dark');

/* ---- Zoom of the whole app (Settings → Appearance), saved in localStorage ('zoom') ---- */
const ZOOM_MIN = 50, ZOOM_MAX = 150, ZOOM_STEP = 10, ZOOM_DEFAULT = 80;
function currentZoom() { const z = Number(pref('zoom')); return z >= ZOOM_MIN && z <= ZOOM_MAX ? z : ZOOM_DEFAULT; }
function applyZoom(pct) {
  const f = pct / 100;
  document.documentElement.style.zoom = f === 1 ? '' : String(f);
  document.documentElement.style.setProperty('--zoom', String(f));   // screen heights divide by it (styles/layout.css)
}
function saveZoom(pct) { try { localStorage.setItem('zoom', String(pct)); } catch (e) {} }
applyZoom(currentZoom());

/* ---- Text of the pages (Settings → Appearance), saved in localStorage: 'textSize' and 'textFont' ---- */
const TEXT_FONTS = ['default', 'sans', 'serif', 'mono'];
function currentTextSize() { const n = Number(pref('textSize')); return FONT_SIZES.includes(n) ? n : DEFAULT_FONT_SIZE; }
function applyTextSize(n) { document.documentElement.style.setProperty('--page-text-default', `var(--page-text-${n})`); }
function currentTextFont() { const f = pref('textFont'); return TEXT_FONTS.includes(f) ? f : 'default'; }
function applyTextFont(f) { if (f === 'default') delete document.documentElement.dataset.pageFont; else document.documentElement.dataset.pageFont = f; }
function savePref(key, value) { try { localStorage.setItem(key, String(value)); } catch (e) {} }
applyTextSize(currentTextSize());
applyTextFont(currentTextFont());
window.addEventListener('hashchange', render);
lock.init();      // shows the lock screen first when a PIN is set
render();
