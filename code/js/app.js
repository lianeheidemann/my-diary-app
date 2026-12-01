/* Roteador, cabeçalho, idioma e tema. Carregado por último: inicia a interface. */
/* ---- Idioma: inglês por padrão; escolha salva em localStorage ('idioma') ---- */
let LANG='en';
try{const l=localStorage.getItem('idioma');if(l&&I18N[l])LANG=l}catch(e){}
function t(k){return (I18N[LANG]&&I18N[LANG][k])??I18N.en[k]??k}
function toggleLang(){LANG=LANG==='en'?'pt':'en';try{localStorage.setItem('idioma',LANG)}catch(e){}render()}

const APP_VERSION=document.querySelector('meta[name=app-version]').content;
function render(){let key=location.hash.slice(1)||'inicio';if(key==='home')key='inicio';if(key==='livro')key='diario';if(!pages[key])key='inicio';let p=pages[key];
document.documentElement.lang=t('locale');
document.title=t(p.title)+' · '+t('app.name');
document.querySelectorAll('[data-i18n]').forEach(e=>e.textContent=t(e.dataset.i18n));
const brand='<span class="brand-inline"><img class="brand-mark logo-light" src="assets/icon/diary-icon-rosa-v3-2.png" alt=""><img class="brand-mark logo-dark" src="assets/icon/diary-icon-rosa-v3-2-dark.png" alt="">'+t('app.name')+'</span>';
const back=key==='inicio'?'':'<a class="icon-btn back" href="#inicio" aria-label="'+t('action.back')+'">'+I('backarrow')+'</a>';
const title=key==='inicio'?'<h1 class="page-title"><span class="desktop-title">'+t('home.title')+'</span><span class="mobile-brand">'+brand+'</span></h1>':'<h1 class="page-title">'+t(p.title)+'</h1>';
const lang='<button class="icon-btn lang-btn" id="lang" type="button" aria-label="'+t('lang.switch')+'" title="'+t('lang.switch')+'">'+t('lang.button')+'</button>';
const theme='<button class="icon-btn" id="theme" type="button" aria-label="'+t('action.theme')+'">'+I('moon')+'</button>';
const search='<button class="icon-btn" type="button" aria-label="'+t('action.search')+'">'+I('search')+'</button>';
let actions=key==='novo'?'<button class="primary" type="button">'+t('action.save')+'</button>':key==='diario'?theme+'<button class="icon-btn" type="button" aria-label="'+t('action.more')+'">'+I('dots')+'</button>':key==='inicio'?lang+theme+search+'<button class="icon-btn" type="button" aria-label="'+t('action.settings')+'">'+I('settings')+'</button>':theme+search;
document.getElementById('main').innerHTML='<header class="topbar"><div class="title-row">'+back+'<div class="title-text"><p class="eyebrow">'+(p.sub?t(p.sub):'')+'</p>'+title+'</div></div><div class="top-actions">'+actions+'</div></header>'+p.body();
document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===key||(key==='novo'&&a.dataset.nav==='diario')));
document.getElementById('theme')?.addEventListener('click',toggleTheme);
document.getElementById('lang')?.addEventListener('click',toggleLang);
document.querySelectorAll('.star').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const on=!b.classList.contains('on');b.classList.toggle('on',on);b.textContent=on?'★':'☆';b.setAttribute('aria-pressed',on)}));
document.querySelectorAll('[data-version]').forEach(e=>e.textContent=t('app.name')+' v'+APP_VERSION);
window.scrollTo(0,0)}
function applyTheme(t){document.documentElement.dataset.theme=t;document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();try{window.AndroidApp&&AndroidApp.setTheme(t)}catch(e){}}
function toggleTheme(){const t=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme(t);try{localStorage.setItem('tema',t)}catch(e){}}
/* Tema: escuro por padrão; a escolha do botão fica salva em localStorage ('tema') */
try{applyTheme(localStorage.getItem('tema')||'dark')}catch(e){applyTheme('dark')}
window.addEventListener('hashchange',render);render();
