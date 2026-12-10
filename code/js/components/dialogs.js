/* Dialogs drawn by the app (the native confirm() and prompt() do not show in the Android WebView): confirm,
   information with an optional list, and text input. */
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
