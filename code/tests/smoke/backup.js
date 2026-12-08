/* Backup (export, import, invalid file) and the migration of old localStorage data. */
const { ctx, INDEX, path } = require('./helpers');

module.exports = async browser => {
  // Backup: export (download), import with confirmation, invalid file.
  {
    const context = await browser.newContext({ acceptDownloads: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', e => ctx.failures.push(`backup: JS error: ${e.message}`));
    const expect = (ok, msg) => { ctx.checked++; if (!ok) ctx.failures.push('backup: ' + msg); };
    await page.goto(`${INDEX}#settings`);
    await page.waitForSelector('#backup-export');
    await page.evaluate(() => store.savePage({ date: '2026-12-09', title: 'No backup', body: 'text' }));
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#backup-export')]);
    const backup = JSON.parse(require('fs').readFileSync(await download.path(), 'utf8'));
    expect(/^my-diary-backup-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()), 'backup file name');
    expect(backup.app === 'my-diary' && backup.data.pages.some(e => e.title === 'No backup'), 'backup should contain the pages');
    // delete everything and import it back
    await page.evaluate(async () => { for (const e of await store.listPages()) await store.deletePage(e.id); });
    await page.setInputFiles('#backup-file', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
    await page.waitForSelector('.dialog');
    expect((await page.textContent('.dialog')).includes('6'), 'confirmation should show the backup summary');
    await page.click('[data-answer="yes"]');
    await page.waitForFunction(async () => (await store.listPages()).some(e => e.title === 'No backup'));
    ctx.checked++;
    // invalid file: warns and changes nothing
    await page.setInputFiles('#backup-file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
    await page.waitForSelector('.toast');
    expect(!(await page.isVisible('.dialog')), 'an invalid file should not ask for confirmation');
    expect((await page.evaluate(async () => (await store.listPages()).length)) === 6, 'an invalid file should not change the data');
    expect((await page.evaluate(() => store.storageKind())) === 'indexedDB', 'in the browser the store should use IndexedDB');
    await context.close();
  }

  // Migration: old localStorage data moves to IndexedDB.
  {
    const context = await browser.newContext();
    // the old data must be there before any page script opens the store (every screen reads it)
    await context.addInitScript(() => {
      if (location.protocol !== 'file:' || sessionStorage.getItem('test.seeded')) return;
      sessionStorage.setItem('test.seeded', '1');
      localStorage.setItem('diario.dados', JSON.stringify({ schemaVersion: 1, entries: [{ id: 'old', date: '2025-01-01', title: 'Old', body: 'x', tags: [] }], tags: [], settings: {} }));
    });
    const page = await context.newPage();
    await page.goto(`${INDEX}#pages`);
    await page.waitForSelector('.page');
    const r = await page.evaluate(async () => ({ titles: [...document.querySelectorAll('.page-info strong')].map(e => e.textContent), kind: await store.storageKind(), old: localStorage.getItem('diario.dados') }));
    ctx.checked++;
    if (r.titles.join() !== 'Old' || r.kind !== 'indexedDB' || r.old !== null) ctx.failures.push('localStorage → IndexedDB migration: ' + JSON.stringify(r));
    await context.close();
  }
};
