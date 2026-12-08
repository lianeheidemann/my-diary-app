/* #settings → Security: PIN lock, lock now, fingerprint/face (js/lock.js does the locking). */
Object.assign(pages.settings, {
  /** Security section: set, change or remove the PIN, lock now, fingerprint/face. */
  securitySection(row) {
    if (!lock.enabled()) {
      return row('lock.pin', 'lock.pinOffHint', `<button class="btn" id="pin-set" type="button">${I('lock')}${t('lock.set')}</button>`);
    }
    const bio = lock.biometricAvailable()
      ? row('lock.bio', 'lock.bioHint', `<button class="chip${lock.biometricEnabled() ? ' selected' : ''}" id="bio-toggle" type="button" aria-pressed="${lock.biometricEnabled()}">${t(lock.biometricEnabled() ? 'lock.on' : 'lock.off')}</button>`)
      : '';
    return row('lock.pin', 'lock.pinOnHint', `<button class="btn" id="pin-change" type="button">${t('lock.change')}</button><button class="btn" id="pin-remove" type="button">${t('lock.remove')}</button>`)
      + bio
      + row('lock.lockNow', 'lock.lockNowHint', `<button class="btn" id="pin-lock-now" type="button">${I('lock')}${t('lock.lockNow')}</button>`);
  },

  mountSecurity() {
    const on = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);
    on('pin-set', async () => { if (await lock.choose()) { toast(t('lock.saved')); render(); } });
    on('pin-change', async () => { if (await lock.confirmCurrent() && await lock.choose()) { toast(t('lock.saved')); render(); } });
    on('pin-remove', async () => { if (await lock.confirmCurrent()) { lock.remove(); toast(t('lock.removed')); render(); } });
    on('pin-lock-now', () => lock.lockNow());
    on('bio-toggle', async () => {
      const turnOn = !lock.biometricEnabled();
      if (turnOn && (await lock.biometricTry()) !== 'ok') return;   // confirm it works before turning it on
      lock.setBiometric(turnOn);
      render();
    });
  },
});
