/* Registro de telas (cada js/pages/<tela>.js adiciona a sua) e componentes compartilhados. */
const pages = {};

/* ---- Dados de exemplo (só o Livro ainda usa; sai na etapa 10) ---- */
const DEMO = [{ d: D(2026, 12, 1), k: 'demo.e1' }];

/** Texto do i18n com valores: tf('backup.summary', {entries: 3}) troca {entries} por 3. */
function tf(key, vars = {}) {
  return t(key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

/** Escapa texto digitado pela pessoa antes de colocar no HTML. */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Aviso rápido no rodapé ("Salvo", "Excluído"…). */
function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

/** Diálogo de confirmação próprio (o confirm() nativo não aparece no WebView do Android).
    Devolve uma Promise<boolean>. */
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

/* ---- Fotos ---- */
const MAX_PHOTOS = 10;
const PHOTO_MAX_SIDE = 1600;     // px do maior lado depois de reduzir
const PHOTO_QUALITY = 0.85;      // JPEG

/** Reduz uma foto escolhida (File) para no máximo PHOTO_MAX_SIDE e devolve um data URL JPEG. */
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
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagem inválida')); };
    img.src = url;
  });
}

/** Grade de miniaturas (as imagens são carregadas depois por hydratePhotos). */
function photoGrid(ids, { removable = false } = {}) {
  return ids.map(id => `<div class="photo">
    <button class="photo-open" type="button" data-photo="${esc(id)}" aria-label="${t('photo.open')}"><img alt="" data-img="${esc(id)}"></button>
    ${removable ? `<button class="photo-remove" type="button" data-remove="${esc(id)}" aria-label="${t('photo.remove')}">✕</button>` : ''}
  </div>`).join('');
}

/** Carrega as fotos do store nas miniaturas e liga o toque para ampliar. */
async function hydratePhotos(root) {
  for (const img of root.querySelectorAll('img[data-img]')) {
    const url = await store.getImage(img.dataset.img);
    if (url) img.src = url; else img.closest('.photo')?.classList.add('photo-missing');
  }
  root.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => {
    const src = b.querySelector('img')?.src;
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
  }));
}

/* ---- Registros ---- */
/** Título exibido: o escrito pela pessoa ou, nos exemplos, o texto traduzido. */
const entryTitle = e => e.title || (e.titleKey ? t(e.titleKey) : '') || t('entry.untitled');
const entryBody = e => e.body || (e.bodyKey ? t(e.bodyKey) : '');

/** Cartão de um registro do store (lista do Início, Notas, Favoritos…). */
function entryCard(e) {
  const d = fromIso(e.date);
  return `<a class="entry" href="#registro/${encodeURIComponent(e.id)}" data-id="${esc(e.id)}">
    <div class="date-box">${dayNum(d)}<small>${monShort(d)}</small></div>
    <div class="entry-info"><strong>${esc(entryTitle(e))}</strong><span>${wdShort(d)} · ${yearNum(d)}${e.images && e.images.length ? `<span class="entry-photos" aria-label="${tf('photo.count', { n: e.images.length })}">${I('image')}${e.images.length}</span>` : ''}</span></div>
    <button class="star${e.favorite ? ' on' : ''}" type="button" aria-label="${t('action.favorite')}" aria-pressed="${!!e.favorite}">${e.favorite ? '★' : '☆'}</button>
  </a>`;
}

/** Lista de registros, ou o estado vazio (chaves de texto do título e da dica). */
function entryList(list, empty = { title: 'list.empty', hint: 'list.emptyHint' }) {
  if (!list.length) {
    return `<div class="panel simple-empty"><div class="empty-icon">${I('book')}</div>
      <h2>${t(empty.title)}</h2><p>${t(empty.hint)}</p>
      <a class="btn-primary" href="#novo">${I('plus')}${t('home.new')}</a></div>`;
  }
  return `<div class="entries">${list.map(entryCard).join('')}</div>`;
}

/** Liga a estrela dos cartões: marca/desmarca e salva no store. */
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
    if (currentRoute().key === 'favoritos') render();   // desmarcado some da lista de favoritos
  }));
}
