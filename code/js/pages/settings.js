/* Screen #settings — appearance, data (backup), security, reminder and about. */
pages.settings = {
  title: 'settings.title',
  sub: 'settings.sub',
  nav: 'home',
  actions: () => '',   // no theme/search buttons: the theme is chosen in Appearance below

  body: async () => {
    const name = await store.getSetting('name', '');
    const theme = document.documentElement.dataset.theme;
    const choice = (name, value, current, label) =>
      `<button class="chip${value === current ? ' selected' : ''}" type="button" data-${name}="${value}" aria-pressed="${value === current}">${label}</button>`;
    const section = (icon, title, content, extra = '') =>
      `<section class="panel card-pad settings-section"><h2 class="settings-title">${I(icon)}${t(title)}${extra}</h2>${content}</section>`;
    const row = (label, hint, control) =>
      `<div class="settings-row"><div><strong>${t(label)}</strong>${hint ? `<p class="muted">${t(hint)}</p>` : ''}</div><div class="settings-control">${control}</div></div>`;
    return `<div class="settings">
      ${section('user', 'settings.profile', `<div class="settings-row"><div><label for="set-name"><strong>${t('settings.name')}</strong></label><p class="muted">${t('settings.nameHint')}</p></div>
        <div class="settings-control name-control"><input class="input settings-name" id="set-name" maxlength="40" autocomplete="given-name" placeholder="${t('settings.name')}" value="${esc(name)}"><button class="btn" id="set-name-ok" type="button">${t('action.ok')}</button></div></div>`)}
      ${section('moon', 'settings.appearance',
        row('settings.theme', '', choice('set-theme', 'dark', theme, t('settings.dark')) + choice('set-theme', 'light', theme, t('settings.light'))) +
        row('settings.language', '', choice('set-lang', 'en', LANG, t('lang.en')) + choice('set-lang', 'pt', LANG, t('lang.pt'))) +
        pages.settings.zoomRow() + pages.settings.textRows(choice))}
      ${section('book', 'settings.data', `<div id="settings-data">${pages.settings.dataSection()}</div>`)}
      ${section('lock', 'settings.security', `<div id="settings-security">${pages.settings.securitySection(row)}</div>`,
        `<button class="settings-help" id="security-help" type="button" aria-label="${t('lock.help')}" title="${t('lock.help')}">${I('help')}</button>`)}
      ${section('bell', 'settings.reminder', `<div id="settings-reminder">${pages.settings.reminderSection(row)}</div>`)}
      ${section('info', 'settings.about', row('settings.version', '', `<span class="muted">v${APP_VERSION}</span>`))}
    </div>`;
  },

  /** Zoom of the whole app: a slider from 80% to 150%. */
  zoomRow() {
    const z = currentZoom();
    return `<div class="settings-row zoom-row"><div><label for="set-zoom"><strong>${t('settings.zoom')}</strong></label><p class="muted">${t('settings.zoomHint')}</p></div>
      <div class="settings-control zoom-control">
        <input class="zoom-range" id="set-zoom" type="range" min="${ZOOM_MIN}" max="${ZOOM_MAX}" step="${ZOOM_STEP}" value="${z}" aria-valuetext="${pages.settings.zoomText(z)}">
        <output class="zoom-value" id="zoom-value" for="set-zoom">${pages.settings.zoomText(z)}</output>
        <button class="btn zoom-reset" id="zoom-reset" type="button"${z === ZOOM_DEFAULT ? ' hidden' : ''}>${t('settings.zoomReset')}</button>
      </div></div>`;
  },
  zoomText: pct => fmtNum(pct / 100, { style: 'percent' }),

  /** Font and default size of the pages' text (pages can still choose their own size). */
  textRows(choice) {
    const f = currentTextFont(), n = currentTextSize();
    const names = { default: 'settings.fontDefault', sans: 'settings.fontSans', serif: 'settings.fontSerif', mono: 'settings.fontMono' };
    return `<div class="settings-row"><div><label for="set-font"><strong>${t('settings.textFont')}</strong></label><p class="muted">${t('settings.textFontHint')}</p></div>
      <div class="settings-control"><select class="input size-select" id="set-font">${TEXT_FONTS.map(v => `<option value="${v}"${v === f ? ' selected' : ''}>${t(names[v])}</option>`).join('')}</select></div></div>
      <div class="settings-row"><div><label for="set-text-size"><strong>${t('settings.textSize')}</strong></label><p class="muted">${t('settings.textSizeHint')}</p></div>
      <div class="settings-control"><select class="input size-select" id="set-text-size">${FONT_SIZES.map(v => `<option value="${v}"${v === n ? ' selected' : ''}>${v}</option>`).join('')}</select></div></div>`;
  },

  mountZoom() {
    const range = document.getElementById('set-zoom');
    const label = document.getElementById('zoom-value');
    const reset = document.getElementById('zoom-reset');
    const show = pct => {
      label.textContent = pages.settings.zoomText(pct);
      range.setAttribute('aria-valuetext', label.textContent);
      reset.hidden = pct === ZOOM_DEFAULT;
    };
    range.addEventListener('input', () => { applyZoom(Number(range.value)); show(Number(range.value)); });
    range.addEventListener('change', () => saveZoom(Number(range.value)));
    reset.addEventListener('click', () => { range.value = ZOOM_DEFAULT; applyZoom(ZOOM_DEFAULT); saveZoom(ZOOM_DEFAULT); show(ZOOM_DEFAULT); });
  },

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

  /* ---- Daily reminder (Android only: AndroidApp.setReminder / cancelReminder / getReminder) ---- */
  reminderAvailable: () => !!(window.AndroidApp && typeof AndroidApp.setReminder === 'function'),
  reminderState() {
    try { return { enabled: false, hour: 20, minute: 0, ...JSON.parse(AndroidApp.getReminder()) }; } catch (e) { return { enabled: false, hour: 20, minute: 0 }; }
  },
  /** "20:00" → "8:00 PM" / "20:00", in the app's language. */
  reminderTime: (h, m) => fmt(new Date(2026, 0, 1, h, m), { hour: 'numeric', minute: '2-digit' }),

  reminderSection(row) {
    if (!pages.settings.reminderAvailable()) {
      return row('reminder.toggle', '', `<button class="chip" type="button" disabled aria-pressed="false">${t('lock.off')}</button>`)
        + `<p class="muted settings-note">${t('reminder.appOnly')}</p>`;
    }
    const s = pages.settings.reminderState();
    const pad2 = n => String(n).padStart(2, '0');
    const hint = s.enabled ? tf('reminder.onHint', { time: pages.settings.reminderTime(s.hour, s.minute) }) : t('reminder.offHint');
    return `<div class="settings-row"><div><strong>${t('reminder.toggle')}</strong><p class="muted">${esc(hint)}</p></div>
        <div class="settings-control"><button class="chip${s.enabled ? ' selected' : ''}" id="rem-toggle" type="button" aria-pressed="${s.enabled}">${t(s.enabled ? 'lock.on' : 'lock.off')}</button></div></div>
      <div class="settings-row"><div><label for="rem-time"><strong>${t('reminder.time')}</strong></label></div>
        <div class="settings-control"><input class="input reminder-time" id="rem-time" type="time" value="${pad2(s.hour)}:${pad2(s.minute)}"></div></div>`;
  },

  /** Turns the reminder on at hour:minute (texts in the current language). Resolves 'ok' | 'denied'. */
  reminderOn(hour, minute) {
    return new Promise(resolve => {
      window.onAndroidReminder = result => { window.onAndroidReminder = null; resolve(result); };
      AndroidApp.setReminder(hour, minute, t('reminder.title'), t('reminder.text'), t('settings.reminder'));
    });
  },

  /** After a language change, saves the notification texts again in the new language. */
  reminderSync() {
    if (!pages.settings.reminderAvailable()) return;
    const s = pages.settings.reminderState();
    if (s.enabled) pages.settings.reminderOn(s.hour, s.minute);
  },

  mountReminder() {
    const toggle = document.getElementById('rem-toggle');
    const time = document.getElementById('rem-time');
    if (!toggle) return;
    const chosen = () => { const [h, m] = (time.value || '20:00').split(':').map(Number); return { h, m }; };
    const turnOn = async () => {
      const { h, m } = chosen();
      const result = await pages.settings.reminderOn(h, m);
      toast(result === 'ok' ? tf('reminder.saved', { time: pages.settings.reminderTime(h, m) }) : t('reminder.denied'));
      render();
    };
    toggle.addEventListener('click', () => {
      if (pages.settings.reminderState().enabled) { AndroidApp.cancelReminder(); toast(t('reminder.off')); render(); }
      else turnOn();
    });
    time.addEventListener('change', () => { if (pages.settings.reminderState().enabled) turnOn(); });
  },

  /** Data section: automatic backup, export and import. */
  dataSection: () => pages.settings.autoBackupRow() + `<div class="settings-row"><div><strong>${t('backup.export')}</strong></div>
      <div class="settings-control"><button class="btn" id="backup-export" type="button">${I('download')}${t('backup.export')}</button></div></div>
    <div class="settings-row"><div><strong>${t('backup.import')}</strong></div>
      <div class="settings-control"><label class="btn" for="backup-file">${I('upload')}${t('backup.import')}</label>
      <input id="backup-file" class="visually-hidden" type="file" accept="application/json,.json"></div></div>`,

  /** Automatic backup to a file chosen once (e.g. on Google Drive); see js/backup.js. */
  autoBackupRow() {
    const head = (hint, control, stacked = false) => `<div class="settings-row${stacked ? ' stacked' : ''}"><div><strong>${t('autoBackup.title')}</strong>${hint}</div><div class="settings-control">${control}</div></div>`;
    if (!autoBackup.available()) {
      return head(`<p class="muted">${t('autoBackup.hint')}</p>`, `<button class="chip" type="button" disabled aria-pressed="false">${t('lock.off')}</button>`)
        + `<p class="muted settings-note">${t('autoBackup.appOnly')}</p>`;
    }
    const s = autoBackup.state();
    const problem = autoBackup.problem();
    const warn = problem ? `<p class="muted" role="status">${t(problem === 'lost' ? 'autoBackup.lost' : 'autoBackup.failed')}</p>` : '';
    if (!s.on) {
      return head(`<p class="muted">${t('autoBackup.hint')}</p>${warn}`,
        `<button class="btn" id="auto-backup-choose" type="button">${I('download')}${t('autoBackup.choose')}</button>`);
    }
    const last = autoBackup.lastAt();
    const when = last ? `${dateMed(new Date(last))} ${fmt(new Date(last), { hour: 'numeric', minute: '2-digit' })}` : t('autoBackup.never');
    const where = s.name ? tf('autoBackup.savingTo', { name: s.name }) : t('autoBackup.on');
    return head(`<p class="muted">${esc(where)}</p><p class="muted">${esc(tf('autoBackup.last', { when }))}</p>${warn}`,
      `<button class="btn" id="auto-backup-now" type="button">${t('autoBackup.now')}</button>`
      + `<button class="btn" id="auto-backup-change" type="button">${t('autoBackup.change')}</button>`
      + `<button class="btn" id="auto-backup-off" type="button">${t('autoBackup.off')}</button>`, true);
  },

  /** Toast for the result of a copy made from Settings. */
  autoBackupResult(result) {
    const key = { saved: 'autoBackup.saved', unchanged: 'autoBackup.saved', lost: 'autoBackup.lost', failed: 'autoBackup.failed' }[result];
    if (key) toast(t(key));
    render();
  },

  mountAutoBackup() {
    const on = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);
    const choose = async () => pages.settings.autoBackupResult(await autoBackup.choose());
    on('auto-backup-choose', choose);
    on('auto-backup-change', choose);
    on('auto-backup-now', async () => pages.settings.autoBackupResult(await autoBackup.run({ force: true })));
    on('auto-backup-off', () => { autoBackup.stop(); toast(t('autoBackup.stopped')); render(); });
  },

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
    pages.settings.mountAutoBackup();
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
    document.getElementById('security-help').addEventListener('click', () => infoDialog(t('lock.note')));   // the note about the PIN lives behind the "?"
    pages.settings.mountZoom();
    const fontSel = document.getElementById('set-font');
    fontSel.addEventListener('change', () => { applyTextFont(fontSel.value); savePref('textFont', fontSel.value); toast(t('settings.textSaved')); });
    const sizeSel = document.getElementById('set-text-size');
    sizeSel.addEventListener('change', () => { const n = Number(sizeSel.value); applyTextSize(n); savePref('textSize', n); toast(t('settings.textSaved')); });
    const nameInput = document.getElementById('set-name');
    const saveName = async () => {
      const value = nameInput.value.trim();
      if (value !== await store.getSetting('name', '')) { await store.setSetting('name', value); render(); }
      toast(t('settings.nameSaved'));   // OK always confirms, even when nothing changed
    };
    nameInput.addEventListener('change', saveName);
    nameInput.addEventListener('keydown', ev => { if (ev.key === 'Enter') nameInput.blur(); });
    // Tapping OK blurs the field first ("change" saves and re-renders); the click only runs if nothing changed.
    document.getElementById('set-name-ok').addEventListener('click', () => { if (document.contains(nameInput)) saveName(); });
    pages.settings.mountReminder();
  },
};
