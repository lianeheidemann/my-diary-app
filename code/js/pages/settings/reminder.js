/* #settings → Daily reminder (Android only). */
Object.assign(pages.settings, {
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
});
