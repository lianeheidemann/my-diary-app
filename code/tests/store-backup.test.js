#!/usr/bin/env node
/* Data layer tests (js/store/backup.js, js/store/format.js): backups, import and export, migrations of old formats.
   Usage (inside code/): node tests/store-backup.test.js (also in npm test) */
const assert = require('assert/strict');
const { freshStore, run } = require('./store-helpers');

const tests = {
  async 'changedAt moves forward on every change and on import'() {
    const { store } = freshStore();
    const t0 = await store.changedAt();
    assert.ok(t0, 'first launch saves, so it has a time');
    await new Promise(r => setTimeout(r, 5));
    await store.savePage({ date: '2026-12-02', title: 'x', body: '' });
    const t1 = await store.changedAt();
    assert.ok(t1 > t0);
    const backup = await store.exportAll();
    await new Promise(r => setTimeout(r, 5));
    await store.importAll(backup);
    assert.ok((await store.changedAt()) > t1);
  },
  async 'sample illustrations come from the app files and stay out of backups'() {
    const { store } = freshStore();
    assert.equal(await store.getImage('img-sample-coffee'), 'assets/samples/coffee.svg');
    assert.equal(await store.getImage('img-sample-pasta'), 'assets/samples/pasta.svg');
    assert.equal(await store.getImage('img-other-x'), null);
    const backup = await store.exportAll();
    assert.deepEqual(Object.keys(backup.images), []);
  },
  async 'old format (version 1, no photos) is migrated'() {
    const old = { schemaVersion: 1, entries: [{ id: 'x', date: '2026-01-02', title: 'Old', body: 'b', tags: [], favorite: false, createdAt: 'a', updatedAt: 'a' }], tags: [], settings: {} };
    const { store, mem } = freshStore({ 'diario.dados': JSON.stringify(old) });
    const e = await store.getPage('x');
    assert.deepEqual(e.images, []);
    assert.equal(JSON.parse(mem['diario.dados']).schemaVersion, store.SCHEMA_VERSION);
  },
  async 'plain-text bodies (version 2) become HTML, escaped'() {
    const old = { schemaVersion: 2, entries: [{ id: 'p', date: '2026-01-03', title: '', body: 'a < b\n\nc', tags: [], images: [], favorite: false, createdAt: 'a', updatedAt: 'a' }], tags: [], settings: {} };
    const { store } = freshStore({ 'diario.dados': JSON.stringify(old) });
    assert.equal((await store.getPage('p')).body, '<div>a &lt; b</div><div><br></div><div>c</div>');
  },
  async 'samples are formatted; old untouched samples (version 3) get the new look, edited ones are kept'() {
    const fresh = freshStore().store;
    const d4 = await fresh.getPage('demo-4');
    assert.equal(d4.bodyKey, 'demo.b4'); assert.equal(d4.background, 'lavender'); assert.equal(d4.fontSize, 16);
    const old = { schemaVersion: 3, entries: [
      { id: 'demo-2', date: '2026-11-30', titleKey: 'demo.e2', title: '', body: '', tags: [], images: [], favorite: false, createdAt: 'a', updatedAt: 'a' },
      { id: 'demo-3', date: '2026-11-28', titleKey: 'demo.e3', title: '', body: '<p>mine</p>', tags: [], images: [], background: 'sky', favorite: true, createdAt: 'a', updatedAt: 'a' },
    ], tags: [], settings: {} };
    const { store } = freshStore({ 'diario.dados': JSON.stringify(old) });
    const d2 = await store.getPage('demo-2');
    assert.equal(d2.bodyKey, 'demo.b2'); assert.equal(d2.background, 'lined');
    const d3 = await store.getPage('demo-3');
    assert.equal(d3.body, '<p>mine</p>'); assert.equal(d3.background, 'sky'); assert.ok(!d3.bodyKey);
  },
  async 'a backup from before 2.4.0 ("entries") is accepted and imported as pages'() {
    const { store } = freshStore();
    const old = { app: 'my-diary', format: 1, schemaVersion: 4, data: { schemaVersion: 4, entries: [{ id: 'o1', date: '2026-01-05', title: 'From an old backup', body: '<p>x</p>', tags: [], images: [], favorite: false, createdAt: 'a', updatedAt: 'a' }], tags: [], settings: {} }, images: {} };
    assert.equal(store.validateBackup(old), true);
    assert.equal((await store.summarize(old)).pages, 1);
    await store.importAll(old);
    assert.deepEqual((await store.listPages()).map(e => e.title), ['From an old backup']);
  },
  async 'backup: export and import on another device'() {
    const a = freshStore();
    const img = await a.store.saveImage('data:image/jpeg;base64,CCCC');
    await a.store.savePage({ date: '2026-12-06', title: 'Trip', body: 'text', images: [img] });
    const backup = JSON.parse(JSON.stringify(await a.store.exportAll()));
    assert.equal(backup.app, 'my-diary');
    assert.deepEqual(JSON.parse(JSON.stringify(await a.store.summarize(backup))), { pages: 6, tags: 5, images: 1 });
    const b = freshStore();
    await b.store.savePage({ date: '2026-12-07', title: 'Will be replaced', body: 'x' });
    await b.store.importAll(backup);
    const list = await b.store.listPages();
    assert.ok(list.some(e => e.title === 'Trip') && !list.some(e => e.title === 'Will be replaced'));
    assert.equal(await b.store.getImage(img), 'data:image/jpeg;base64,CCCC');
  },
  async 'an invalid or newer backup is rejected'() {
    const { store } = freshStore();
    await assert.rejects(store.importAll({ hello: 1 }), /invalid/);
    await assert.rejects(store.importAll({ app: 'my-diary', schemaVersion: 99, data: { pages: [], tags: [] } }), /newer/);
    assert.equal((await store.listPages()).length, 5);             // nothing changed
  },
  async 'corrupted data goes back to the samples'() {
    const { store } = freshStore({ 'diario.dados': '{broken' });
    assert.equal((await store.listPages()).length, 5);
  },
};

run(tests, 'backup and migration');
