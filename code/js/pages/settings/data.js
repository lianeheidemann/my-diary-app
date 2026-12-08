/* #settings → Your data: automatic backup (Android, js/backup.js), export and import. */
Object.assign(pages.settings, {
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
});
