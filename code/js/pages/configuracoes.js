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

  /** Seção Dados (backup) — preenchida na etapa 16. */
  dataSection: () => `<p class="muted">${t('settings.dataHint')}</p>`,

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
