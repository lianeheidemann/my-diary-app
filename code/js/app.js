/* Roteador, cabeçalho, idioma e tema. Carregado por último: inicia a interface.

   Cada tela (js/pages/<tela>.js) registra em `pages.<tela>`:
     title, sub      chaves de texto (i18n) do título e da linha acima dele (title pode ser função do param)
     body(param)     HTML da tela; pode ser async (ex.: ler o store)
     actions(param)  opcional: HTML dos botões do cabeçalho (padrão: tema + busca)
     back            opcional: destino do botão voltar, ou função do param (padrão '#inicio'; false = sem botão)
     mount(param)    opcional: liga eventos depois que o HTML está na tela
   Rotas: #tela ou #tela/<param>  (ex.: #registro/demo-1). */

/* ---- Idioma: inglês por padrão; escolha salva em localStorage ('idioma') ---- */
let LANG = 'en';
try { const l = localStorage.getItem('idioma'); if (l && I18N[l]) LANG = l; } catch (e) {}
function t(k) { return (I18N[LANG] && I18N[LANG][k]) ?? I18N.en[k] ?? k; }
function toggleLang() { LANG = LANG === 'en' ? 'pt' : 'en'; try { localStorage.setItem('idioma', LANG); } catch (e) {} render(); }

const APP_VERSION = document.querySelector('meta[name=app-version]').content;
const ALIASES = { home: 'inicio', livro: 'diario' };

/** Rota atual: { key, param }. */
function currentRoute() {
  const [raw, ...rest] = location.hash.slice(1).split('/');
  let key = ALIASES[raw] || raw || 'inicio';
  if (!pages[key]) key = 'inicio';
  return { key, param: rest.length ? decodeURIComponent(rest.join('/')) : null };
}

/* Botões padrão do cabeçalho (as telas podem usar em `actions`). */
const headerButtons = {
  lang: () => `<button class="icon-btn lang-btn" id="lang" type="button" aria-label="${t('lang.switch')}" title="${t('lang.switch')}">${t('lang.button')}</button>`,
  theme: () => `<button class="icon-btn" id="theme" type="button" aria-label="${t('action.theme')}">${I('moon')}</button>`,
  search: () => `<button class="icon-btn" type="button" aria-label="${t('action.search')}">${I('search')}</button>`,
  settings: () => `<a class="icon-btn" href="#configuracoes" aria-label="${t('action.settings')}" title="${t('action.settings')}">${I('settings')}</a>`,
};

let renderId = 0;
async function render() {
  const id = ++renderId;                       // ignora resultados de navegações antigas
  const { key, param } = currentRoute();
  const p = pages[key];
  const body = await p.body(param);
  if (id !== renderId) return;

  document.documentElement.lang = t('locale');
  const titleKey = typeof p.title === 'function' ? p.title(param) : p.title;
  document.title = t(titleKey) + ' · ' + t('app.name');
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });

  const brand = `<span class="brand-inline"><img class="brand-mark logo-light" src="assets/icon/diary-icon-rosa-v3-2.png" alt=""><img class="brand-mark logo-dark" src="assets/icon/diary-icon-rosa-v3-2-dark.png" alt="">${t('app.name')}</span>`;
  const backTo = key === 'inicio' ? false : (typeof p.back === 'function' ? p.back(param) : (p.back ?? '#inicio'));
  const back = backTo ? `<a class="icon-btn back" href="${backTo}" aria-label="${t('action.back')}">${I('backarrow')}</a>` : '';
  const title = key === 'inicio'
    ? `<h1 class="page-title"><span class="desktop-title">${t('home.title')}</span><span class="mobile-brand">${brand}</span></h1>`
    : `<h1 class="page-title">${t(titleKey)}</h1>`;
  const actions = p.actions ? p.actions(param) : headerButtons.theme() + headerButtons.search();

  document.getElementById('main').innerHTML =
    `<header class="topbar"><div class="title-row">${back}<div class="title-text"><p class="eyebrow">${p.sub ? t(p.sub) : ''}</p>${title}</div></div><div class="top-actions">${actions}</div></header>${body}`;

  const navKey = p.nav || key;
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === navKey));
  document.getElementById('theme')?.addEventListener('click', toggleTheme);
  document.getElementById('lang')?.addEventListener('click', toggleLang);
  document.querySelectorAll('[data-version]').forEach(e => { e.textContent = t('app.name') + ' v' + APP_VERSION; });
  bindEntryCards(document.getElementById('main'));
  if (p.mount) p.mount(param);
  window.scrollTo(0, 0);
}

function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  try { window.AndroidApp && AndroidApp.setTheme(t); } catch (e) {}
}
function toggleTheme() {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(t);
  try { localStorage.setItem('tema', t); } catch (e) {}
}
/* Tema: escuro por padrão; a escolha do botão fica salva em localStorage ('tema') */
try { applyTheme(localStorage.getItem('tema') || 'dark'); } catch (e) { applyTheme('dark'); }
window.addEventListener('hashchange', render);
render();
