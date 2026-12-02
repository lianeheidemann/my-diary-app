/* PIN lock (Settings → Security).

   The PIN itself is never stored: only a PBKDF2-SHA-256 hash with a random salt, in localStorage
   under 'lock' (device-only, so it is not part of backups). The lock screen appears on launch and
   when the app comes back after more than LOCK_GRACE_MS in the background (not when it was only
   showing the camera or the file picker). It protects the interface; the stored entries are not
   encrypted. Forgetting the PIN means erasing the diary on this device ("Forgot PIN?").

   With the lock active, the Android app also hides its content from the recents list and blocks
   screenshots (AndroidApp.setSecure), and can unlock with the fingerprint/face (AndroidApp.biometric). */
const lock = (() => {
  const KEY = 'lock';                  // { v: 1, salt, hash, iterations, biometric }
  const FAIL_KEY = 'lock.fail';        // { count, until } — wrong attempts survive a reload
  const ITERATIONS = 150000;
  const PIN_MIN = 4, PIN_MAX = 8;
  const LOCK_GRACE_MS = 10000;
  const MAX_TRIES = 5, WAIT_MS = 30000;

  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const fromHex = s => new Uint8Array(s.match(/../g).map(h => parseInt(h, 16)));
  const android = name => window.AndroidApp && typeof AndroidApp[name] === 'function';

  let cfg = read(KEY);
  let overlay = null;        // the lock screen on display
  let hiddenAt = 0;
  let picking = false;       // a file picker or the camera is open: coming back must not lock

  const supported = () => !!(window.crypto && crypto.subtle && crypto.getRandomValues);
  const enabled = () => !!(cfg && cfg.hash);

  async function derive(pin, saltHex, iterations) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256));
  }
  async function verify(pin) {
    if (!enabled()) return true;
    const got = await derive(pin, cfg.salt, cfg.iterations);
    let diff = got.length ^ cfg.hash.length;                       // constant-time comparison
    for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ cfg.hash.charCodeAt(i);
    return diff === 0;
  }
  async function setPin(pin) {
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    cfg = { v: 1, salt, iterations: ITERATIONS, hash: await derive(pin, salt, ITERATIONS), biometric: !!(cfg && cfg.biometric) };
    write(KEY, cfg);
    write(FAIL_KEY, null);
    syncSecure();
  }
  function remove() { cfg = null; write(KEY, null); write(FAIL_KEY, null); syncSecure(); }

  /* ---- Android: content protection (step 23) and biometrics (step 22) ---- */
  function syncSecure() { try { if (android('setSecure')) AndroidApp.setSecure(enabled()); } catch (e) {} }
  const biometricAvailable = () => { try { return android('canUseBiometric') && AndroidApp.canUseBiometric(); } catch (e) { return false; } };
  const biometricEnabled = () => enabled() && !!cfg.biometric && biometricAvailable();
  function setBiometric(on) { if (!enabled()) return; cfg.biometric = !!on; write(KEY, cfg); }
  /** Shows the system fingerprint/face prompt. Resolves 'ok' | 'cancel' | 'error'. */
  function biometric() {
    return new Promise(resolve => {
      if (!biometricAvailable()) return resolve('error');
      window.onAndroidBiometric = result => { window.onAndroidBiometric = null; resolve(result); };
      try { AndroidApp.biometric(t('lock.bioTitle'), t('lock.bioSubtitle'), t('lock.usePin')); } catch (e) { resolve('error'); }
    });
  }

  /* ---- The PIN pad ---- */
  /** Shows a PIN pad. `onPin(pin)` returns true to close, or an error text to show and clear.
      Resolves true when closed by a PIN, false when cancelled. */
  function pad({ title, hint = '', cancelable = false, onPin, unlock = false, okLabel = t('lock.ok') }) {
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
      const bio = unlock && biometricEnabled();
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
        dots.innerHTML = Array.from({ length: Math.max(PIN_MIN, pin.length) }, (_, i) => `<span class="${i < pin.length ? 'on' : ''}"></span>`).join('');
        ok.disabled = busy || pin.length < PIN_MIN;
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
        if (busy || pin.length < PIN_MIN) return;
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
        else if (/^\d$/.test(k) && pin.length < PIN_MAX) { pin += k; error.textContent = ''; }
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
        if (ev.target.closest('[data-forgot]')) forgot(close);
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

  /** "Forgot PIN?": the only way out is erasing the diary on this device. */
  async function forgot(close) {
    const ok = await confirmDialog({ message: t('lock.forgotConfirm'), confirmLabel: t('lock.forgotErase'), danger: true });
    if (!ok) return;
    await store.reset();
    remove();
    close(true);
    location.hash = '#home';
    render();
    toast(t('lock.erased'));
  }

  /** The unlock screen. */
  function show() {
    if (!enabled() || (overlay && document.body.classList.contains('is-locked'))) return Promise.resolve(true);
    return pad({
      title: t('lock.enter'), unlock: true,
      onPin: async pin => {
        const f = read(FAIL_KEY) || { count: 0, until: 0 };
        if (Date.now() < f.until) return tf('lock.wait', { s: Math.ceil((f.until - Date.now()) / 1000) });
        if (await verify(pin)) { write(FAIL_KEY, null); return true; }
        f.count++;
        if (f.count % MAX_TRIES === 0) f.until = Date.now() + WAIT_MS;
        write(FAIL_KEY, f);
        return f.until > Date.now() ? tf('lock.wait', { s: WAIT_MS / 1000 }) : t('lock.wrong');
      },
    });
  }

  /** Asks for the current PIN (to change or remove it). Resolves true when it was right. */
  function confirmCurrent() {
    return pad({ title: t('lock.current'), cancelable: true, okLabel: t('lock.next'), onPin: async pin => ((await verify(pin)) ? true : t('lock.wrong')) });
  }

  /** Asks for a new PIN twice and saves it. Resolves true when saved. */
  async function choose() {
    if (!supported()) { toast(t('lock.unsupported')); return false; }
    let first = '';
    const ok1 = await pad({ title: t('lock.new'), hint: tf('lock.newHint', { min: PIN_MIN, max: PIN_MAX }), cancelable: true, okLabel: t('lock.next'), onPin: pin => { first = pin; return true; } });
    if (!ok1) return false;
    const ok2 = await pad({ title: t('lock.repeat'), cancelable: true, okLabel: t('lock.confirm'), onPin: pin => (pin === first ? true : t('lock.mismatch')) });
    if (!ok2) return false;
    await setPin(first);
    return true;
  }

  /* ---- When to lock ---- */
  function init() {
    syncSecure();
    // a click that opens the file picker or the camera: the next return must not lock
    document.addEventListener('click', ev => {
      const el = ev.target.closest && ev.target.closest('input[type=file], label[for]');
      if (!el) return;
      const input = el.matches('input') ? el : document.getElementById(el.htmlFor);
      if (input && input.type === 'file') picking = true;
    }, true);
    const hide = () => { hiddenAt = Date.now(); };
    const back = () => {
      const away = hiddenAt ? Date.now() - hiddenAt : 0;
      hiddenAt = 0;
      if (picking) { picking = false; return; }
      if (enabled() && away >= LOCK_GRACE_MS) show();
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? hide() : back()));
    window.onAndroidPause = hide;     // also called by MainActivity (onPause/onResume)
    window.onAndroidResume = back;
    return show();
  }

  return {
    PIN_MIN, PIN_MAX, LOCK_GRACE_MS,
    supported, enabled, init, show, choose, confirmCurrent, remove, setPin, verify,
    biometricAvailable, biometricEnabled, setBiometric,
    lockNow: show,
    biometricTry: biometric,
  };
})();
