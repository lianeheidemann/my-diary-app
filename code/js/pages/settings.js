/* Screen #settings — appearance, data (backup), security, reminder and about. */
pages.settings = {
  title: 'settings.title',
  sub: 'settings.sub',
  nav: 'home',

  body: () => {
    const theme = document.documentElement.dataset.theme;
    const choice = (name, value, current, label) =>
      `<button class="chip${value === current ? ' selected' : ''}" type="button" data-${name}="${value}" aria-pressed="${value === current}">${label}</button>`;
    const section = (icon, title, content, extra = '') =>
      `<section class="panel card-pad settings-section"><h2 class="settings-title">${I(icon)}${t(title)}${extra}</h2>${content}</section>`;
    const soon = `<span class="chip settings-soon">${t('settings.soon')}</span>`;
    const row = (label, hint, control) =>
      `<div class="settings-row"><div><strong>${t(label)}</strong>${hint ? `<p class="muted">${t(hint)}</p>` : ''}</div><div class="settings-control">${control}</div></div>`;
    return `<div class="settings">
      ${section('moon', 'settings.appearance',
        row('settings.theme', '', choice('set-theme', 'dark', theme, t('settings.dark')) + choice('set-theme', 'light', theme, t('settings.light'))) +
        row('settings.language', '', choice('set-lang', 'en', LANG, t('lang.en')) + choice('set-lang', 'pt', LANG, t('lang.pt'))))}
      ${section('book', 'settings.data', `<div id="settings-data">${pages.settings.dataSection()}</div>`)}
      ${section('lock', 'settings.security', `<div id="settings-security">${pages.settings.securitySection(row)}</div>`)}
      ${section('bell', 'settings.reminder', `<p class="muted">${t('settings.reminderHint')}</p>`, soon)}
      ${section('info', 'settings.about', row('settings.version', '', `<span class="muted">v${APP_VERSION}</span>`) +
        `<p class="muted settings-note">${t('settings.privacy')}</p>`)}
    </div>`;
  },

  /** Security section: set, change or remove the PIN, lock now, fingerprint/face. */
  securitySection(row) {
    if (!lock.enabled()) {
      return row('lock.pin', 'lock.pinOffHint', `<button class="btn" id="pin-set" type="button">${I('lock')}${t('lock.set')}</button>`)
        + `<p class="muted settings-note">${t('lock.note')}</p>`;
    }
    const bio = lock.biometricAvailable()
      ? row('lock.bio', 'lock.bioHint', `<button class="chip${lock.biometricEnabled() ? ' selected' : ''}" id="bio-toggle" type="button" aria-pressed="${lock.biometricEnabled()}">${t(lock.biometricEnabled() ? 'lock.on' : 'lock.off')}</button>`)
      : '';
    return row('lock.pin', 'lock.pinOnHint', `<button class="btn" id="pin-change" type="button">${t('lock.change')}</button><button class="btn" id="pin-remove" type="button">${t('lock.remove')}</button>`)
      + bio
      + row('lock.lockNow', 'lock.lockNowHint', `<button class="btn" id="pin-lock-now" type="button">${I('lock')}${t('lock.lockNow')}</button>`)
      + `<p class="muted settings-note">${t('lock.note')}</p>`;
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

  /** Data section: export and import a backup. */
  dataSection: () => `<p class="muted">${t('settings.dataHint')}</p>
    <div class="settings-row"><div><strong>${t('backup.export')}</strong><p class="muted">${t('backup.exportHint')}</p></div>
      <div class="settings-control"><button class="btn" id="backup-export" type="button">${I('download')}${t('backup.export')}</button></div></div>
    <div class="settings-row"><div><strong>${t('backup.import')}</strong><p class="muted">${t('backup.importHint')}</p></div>
      <div class="settings-control"><label class="btn" for="backup-file">${I('upload')}${t('backup.import')}</label>
      <input id="backup-file" class="visually-hidden" type="file" accept="application/json,.json"></div></div>`,

  /** Export: on Android uses the native bridge ("Save as"); in the browser, downloads the file. */
  async exportBackup() {
    const json = JSON.stringify(await store.exportAll());
    const name = `my-diary-backup-${isoDate(today())}.json`;
    if (window.AndroidApp && typeof AndroidApp.saveFile === 'function') {
      window.onAndroidFileSaved = ok => toast(t(ok ? 'backup.exported' : 'backup.exportFailed'));
      AndroidApp.saveFile(name, 'application/json', json);
      return;
    }
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t('backup.exported'));
  },

  /** Import: validates, shows the summary and asks for confirmation before replacing. */
  async importBackup(file) {
    let backup;
    try {
      backup = JSON.parse(await file.text());
      store.validateBackup(backup);
    } catch (e) {
      toast(t(e.message === 'newer' ? 'backup.newer' : 'backup.invalid'));
      return;
    }
    const describe = s => tf('backup.summary', s);
    const ok = await confirmDialog({
      message: tf('backup.confirm', { current: describe(await store.summarize()), incoming: describe(await store.summarize(backup)) }),
      confirmLabel: t('backup.confirmLabel'),
      danger: true,
    });
    if (!ok) return;
    await store.importAll(backup);
    toast(t('backup.imported'));
    render();
  },

  mountData() {
    document.getElementById('backup-export').addEventListener('click', () => pages.settings.exportBackup());
    const input = document.getElementById('backup-file');
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      input.value = '';
      if (file) pages.settings.importBackup(file);
    });
  },

  mount() {
    document.querySelectorAll('[data-set-theme]').forEach(b => b.addEventListener('click', () => {
      if (document.documentElement.dataset.theme !== b.dataset.setTheme) toggleTheme();
      render();
    }));
    document.querySelectorAll('[data-set-lang]').forEach(b => b.addEventListener('click', () => {
      if (LANG !== b.dataset.setLang) toggleLang();
    }));
    if (pages.settings.mountData) pages.settings.mountData();
    pages.settings.mountSecurity();
  },
};
