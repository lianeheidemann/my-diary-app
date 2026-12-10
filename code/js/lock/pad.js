/* The PIN pad of the lock (used by js/lock.js): dots, keys 0–9, delete, OK, the fingerprint/face key and
   "Forgot PIN?"; typing on a keyboard works too. One pad on screen at a time. */
const lockPad = (() => {
  let overlay = null;        // the pad on display

  /** Shows a PIN pad. `onPin(pin)` returns true to close, or an error text to show and clear.
      `min` / `max`: PIN length; `bio`: offer the fingerprint/face (`biometric()` resolves 'ok' when it worked);
      `onForgot(close)`: "Forgot PIN?" on the unlock screen. Resolves true when closed by a PIN, false when cancelled. */
  function open({ title, hint = '', cancelable = false, onPin, unlock = false, okLabel = t('lock.ok'), min, max, bio = false, biometric, onForgot }) {
    return new Promise(resolve => {
      overlay?.remove();
      let pin = '';
      let busy = false;
      const el = document.createElement('div');
      el.className = 'lock-screen';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-labelledby', 'lock-title');
      const key = (k, label, content = k) => `<button class="lock-key" type="button" data-key="${k}" aria-label="${label}">${content}</button>`;
      el.innerHTML = `<div class="lock-box">
        ${cancelable ? `<button class="icon-btn lock-cancel" type="button" data-cancel aria-label="${t('action.cancel')}">${I('close')}</button>` : ''}
        <img class="lock-logo logo-light" src="assets/icon/diary-icon-pink-v3-2.png" alt=""><img class="lock-logo logo-dark" src="assets/icon/diary-icon-pink-v3-2-dark.png" alt="">
        <h2 class="lock-title" id="lock-title">${title}</h2>
        <p class="lock-hint" id="lock-hint">${hint}</p>
        <div class="lock-dots" aria-hidden="true"></div>
        <p class="lock-error" role="alert"></p>
        <div class="lock-keys">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => key(n, n)).join('')}
          ${bio ? key('bio', t('lock.useBio'), I('fingerprint')) : '<span></span>'}
          ${key(0, 0)}
          ${key('del', t('lock.delete'), I('backarrow'))}
        </div>
        <button class="btn-primary lock-ok" type="button" data-key="ok" disabled>${okLabel}</button>
        ${unlock ? `<button class="text-link lock-forgot" type="button" data-forgot>${t('lock.forgot')}</button>` : ''}
      </div>`;
      const dots = el.querySelector('.lock-dots');
      const error = el.querySelector('.lock-error');
      const ok = el.querySelector('.lock-ok');
      const draw = () => {
        dots.innerHTML = Array.from({ length: Math.max(min, pin.length) }, (_, i) => `<span class="${i < pin.length ? 'on' : ''}"></span>`).join('');
        ok.disabled = busy || pin.length < min;
        dots.setAttribute('aria-label', tf('lock.digits', { n: pin.length }));
      };
      const close = result => {
        document.removeEventListener('keydown', onKey, true);
        el.remove();
        if (overlay === el) overlay = null;
        if (unlock) document.body.classList.remove('is-locked');
        resolve(result);
      };
      const submit = async () => {
        if (busy || pin.length < min) return;
        busy = true; draw();
        const result = await onPin(pin);
        busy = false;
        if (result === true) return close(true);
        pin = '';
        error.textContent = result || '';
        el.querySelector('.lock-box').classList.remove('shake');
        void el.offsetWidth;                                  // restart the animation
        el.querySelector('.lock-box').classList.add('shake');
        draw();
      };
      const press = async k => {
        if (busy) return;
        if (k === 'del') pin = pin.slice(0, -1);
        else if (k === 'ok') return submit();
        else if (k === 'bio') { if ((await biometric()) === 'ok') close(true); return; }
        else if (/^\d$/.test(k) && pin.length < max) { pin += k; error.textContent = ''; }
        draw();
      };
      const onKey = ev => {
        if (overlay !== el) return;
        if (/^\d$/.test(ev.key)) press(ev.key);
        else if (ev.key === 'Backspace') press('del');
        else if (ev.key === 'Enter') press('ok');
        else if (ev.key === 'Escape' && cancelable) close(false);
        else return;
        ev.preventDefault();
        ev.stopPropagation();
      };
      el.addEventListener('click', ev => {
        const b = ev.target.closest('[data-key]');
        if (b) press(String(b.dataset.key));
        if (ev.target.closest('[data-cancel]')) close(false);
        if (ev.target.closest('[data-forgot]')) onForgot(close);
      });
      document.addEventListener('keydown', onKey, true);
      if (unlock) document.body.classList.add('is-locked');
      document.body.appendChild(el);
      overlay = el;
      draw();
      el.querySelector('[data-key="1"]').focus();
      if (bio) press('bio');                                   // offer the fingerprint/face right away
    });
  }

  return { open, isOpen: () => !!overlay };
})();
