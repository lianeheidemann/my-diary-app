/* Screen #settings — profile, appearance, data (backup), security, reminder and about.
   Each section lives in its own file of pages/settings/ (appearance, data, security, reminder), loaded after this one. */
pages.settings = {
  title: 'settings.title',
  sub: 'settings.sub',
  nav: 'home',
  actions: () => '',   // no header buttons: theme and language are on the home screen

  body: async () => {
    const name = await store.getSetting('name', '');
    const choice = (name, value, current, label) =>
      `<button class="chip${value === current ? ' selected' : ''}" type="button" data-${name}="${value}" aria-pressed="${value === current}">${label}</button>`;
    const section = (icon, title, content, extra = '') =>
      `<section class="panel card-pad settings-section"><h2 class="settings-title">${I(icon)}${t(title)}${extra}</h2>${content}</section>`;
    const row = (label, hint, control) =>
      `<div class="settings-row"><div><strong>${t(label)}</strong>${hint ? `<p class="muted">${t(hint)}</p>` : ''}</div><div class="settings-control">${control}</div></div>`;
    return `<div class="settings">
      ${section('user', 'settings.profile', `<div class="settings-row"><div><label for="set-name"><strong>${t('settings.name')}</strong></label></div>
        <div class="settings-control name-control"><input class="input settings-name" id="set-name" maxlength="40" autocomplete="given-name" placeholder="${t('settings.name')}" value="${esc(name)}"><button class="btn" id="set-name-ok" type="button">${t('action.ok')}</button></div></div>`)}
      ${section('moon', 'settings.appearance',
        pages.settings.zoomRow() + pages.settings.textRows(choice))}
      ${section('book', 'settings.data', `<div id="settings-data">${pages.settings.dataSection()}</div>`)}
      ${section('lock', 'settings.security', `<div id="settings-security">${pages.settings.securitySection(row)}</div>`,
        `<button class="settings-help" id="security-help" type="button" aria-label="${t('lock.help')}" title="${t('lock.help')}">${I('help')}</button>`)}
      ${section('bell', 'settings.reminder', `<div id="settings-reminder">${pages.settings.reminderSection(row)}</div>`)}
      ${section('info', 'settings.about', row('settings.version', '', `<span class="muted">v${APP_VERSION}</span>`))}
    </div>`;
  },

  mount() {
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
