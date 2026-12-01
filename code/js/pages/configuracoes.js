/* Tela #configuracoes — aparência, dados (backup), segurança, lembrete e sobre. */
pages.configuracoes = {
  title: 'settings.title',
  sub: 'settings.sub',
  nav: 'inicio',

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
      ${section('book', 'settings.data', `<div id="settings-data">${pages.configuracoes.dataSection()}</div>`)}
      ${section('lock', 'settings.security', `<p class="muted">${t('settings.securityHint')}</p>`, soon)}
      ${section('bell', 'settings.reminder', `<p class="muted">${t('settings.reminderHint')}</p>`, soon)}
      ${section('info', 'settings.about', row('settings.version', '', `<span class="muted">v${APP_VERSION}</span>`) +
        `<p class="muted settings-note">${t('settings.privacy')}</p>`)}
    </div>`;
  },

  /** Seção Dados: exportar e importar backup. */
  dataSection: () => `<p class="muted">${t('settings.dataHint')}</p>
    <div class="settings-row"><div><strong>${t('backup.export')}</strong><p class="muted">${t('backup.exportHint')}</p></div>
      <div class="settings-control"><button class="btn" id="backup-export" type="button">${I('download')}${t('backup.export')}</button></div></div>
    <div class="settings-row"><div><strong>${t('backup.import')}</strong><p class="muted">${t('backup.importHint')}</p></div>
      <div class="settings-control"><label class="btn" for="backup-file">${I('upload')}${t('backup.import')}</label>
      <input id="backup-file" class="visually-hidden" type="file" accept="application/json,.json"></div></div>`,

  /** Exporta: no Android usa a ponte nativa ("Salvar como"); no navegador, baixa o arquivo. */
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

  /** Importa: valida, mostra o resumo e pede confirmação antes de substituir. */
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
    document.getElementById('backup-export').addEventListener('click', () => pages.configuracoes.exportBackup());
    const input = document.getElementById('backup-file');
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      input.value = '';
      if (file) pages.configuracoes.importBackup(file);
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
    if (pages.configuracoes.mountData) pages.configuracoes.mountData();
  },
};
