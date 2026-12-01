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

/* ---- Registros ---- */
/** Título exibido: o escrito pela pessoa ou, nos exemplos, o texto traduzido. */
const entryTitle = e => e.title || (e.titleKey ? t(e.titleKey) : '') || t('entry.untitled');
const entryBody = e => e.body || (e.bodyKey ? t(e.bodyKey) : '');

/** Cartão de um registro do store (lista do Início, Notas, Favoritos…). */
function entryCard(e) {
  const d = fromIso(e.date);
  return `<a class="entry" href="#registro/${encodeURIComponent(e.id)}" data-id="${esc(e.id)}">
    <div class="date-box">${dayNum(d)}<small>${monShort(d)}</small></div>
    <div class="entry-info"><strong>${esc(entryTitle(e))}</strong><span>${wdShort(d)} · ${yearNum(d)}</span></div>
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
