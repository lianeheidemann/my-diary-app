/* Automatic backup (Android app only). The user chooses a file once in the system "Save as"
   (for example on Google Drive); after that, every time the app goes to the background with
   changed data, the whole backup (the same JSON as "Export backup") replaces that file.
   Bridge: AndroidApp.chooseAutoBackup(name) / writeAutoBackup(json) / getAutoBackup() / stopAutoBackup(),
   answers via window.onAndroidAutoBackup(result). Device preferences: autoBackupAt (last copy, ISO time)
   and autoBackupProblem ('' | 'failed' | 'lost'), kept out of the store so they don't count as data changes. */
const autoBackup = (() => {
  const LAST = 'autoBackupAt';
  const PROBLEM = 'autoBackupProblem';
  let busy = null;        // the copy in progress, if any
  let choosing = false;   // the "Save as" is open: going to the background is expected

  /** Calls the bridge and waits for its single answer. */
  const ask = call => new Promise(resolve => {
    window.onAndroidAutoBackup = result => { window.onAndroidAutoBackup = null; resolve(result); };
    call();
  });

  const api = {
    /** Fixed name, so the same file is replaced every time. */
    FILE_NAME: 'my-diary-backup.json',
    available: () => !!(window.AndroidApp && typeof AndroidApp.chooseAutoBackup === 'function'),
    /** { on, name } as the app knows it. */
    state() {
      try { return { on: false, name: '', ...JSON.parse(AndroidApp.getAutoBackup()) }; } catch (e) { return { on: false, name: '' }; }
    },
    lastAt: () => pref(LAST) || '',
    problem: () => pref(PROBLEM) || '',

    /** Opens the "Save as" and, once a file is chosen, writes the first copy. Resolves the result of that step. */
    async choose() {
      choosing = true;
      let result;
      try { result = await ask(() => AndroidApp.chooseAutoBackup(api.FILE_NAME)); } finally { choosing = false; }
      if (result !== 'chosen') return result;
      savePref(LAST, '');
      savePref(PROBLEM, '');
      return api.run({ force: true });
    },

    stop() {
      AndroidApp.stopAutoBackup();
      savePref(LAST, '');
      savePref(PROBLEM, '');
    },

    /** Copies the data to the chosen file if it changed since the last copy (or always, with force).
        Resolves 'off' | 'unchanged' | 'saved' | 'failed' | 'lost'.
        A copy already running is shared, except with force ("Back up now"): that one waits for it, then copies again. */
    async run({ force = false } = {}) {
      if (!api.available() || !api.state().on) return 'off';
      if (busy && !force) return busy;
      while (busy) await busy.catch(() => {});
      busy = (async () => {
        const started = new Date().toISOString();
        if (!force && (await store.changedAt()) <= api.lastAt()) return 'unchanged';
        const json = JSON.stringify(await store.exportAll());
        const result = await ask(() => AndroidApp.writeAutoBackup(json));
        if (result === 'saved') savePref(LAST, started);
        savePref(PROBLEM, result === 'saved' ? '' : result);
        return result;
      })().finally(() => { busy = null; });
      return busy;
    },
  };

  // MainActivity calls this in onPause (the PIN lock uses onAndroidPause, in js/lock.js).
  window.onAndroidBackground = async () => {
    if (choosing) return;
    if (window.flushEditor) await window.flushEditor();   // the page being written goes into this copy
    api.run();
  };
  return api;
})();
