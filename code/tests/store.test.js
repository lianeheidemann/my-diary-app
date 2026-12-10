#!/usr/bin/env node
/* Data layer tests (js/store.js) with a simulated localStorage.
   Usage (inside code/): node tests/store.test.js  (also runs in npm test) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert/strict');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'store.js'), 'utf8');
function freshStore(initial = {}) {
  const mem = { ...initial };
  const localStorage = {
    getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); },
    removeItem: k => { delete mem[k]; }, key: i => Object.keys(mem)[i] ?? null, get length() { return Object.keys(mem).length; },
  };
  const ctx = vm.createContext({ localStorage, Date, JSON, Math });
  vm.runInContext(SRC + '\nthis.store = store;', ctx);
  return { store: ctx.store, mem };
}

const tests = {
  async 'first launch saves the samples'() {
    const { store, mem } = freshStore();
    const list = await store.listPages();
    assert.equal(list.length, 5);
    assert.equal(list[0].date, '2026-12-01');                    // newest first
    assert.ok(JSON.parse(mem['diario.dados']).schemaVersion >= 1);
  },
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
  async 'sorting, tag filter and favorites'() {
    const { store } = freshStore();
    assert.equal((await store.listPages({ sort: 'oldest' }))[0].date, '2026-11-19');
    assert.equal((await store.listPages({ favorite: true })).length, 2);
    assert.deepEqual((await store.listPages({ tag: 'tag-ideas' })).map(e => e.id), ['demo-3']);
  },
  async 'create, edit and delete a page'() {
    const { store } = freshStore();
    const e = await store.savePage({ date: '2026-12-02', title: 'Today', body: 'Text' });
    assert.ok(e.id && e.createdAt);
    await store.savePage({ id: e.id, title: 'Today (edited)' });
    const got = await store.getPage(e.id);
    assert.equal(got.title, 'Today (edited)');
    assert.equal(got.body, 'Text');                               // a partial edit keeps the rest
    await store.deletePage(e.id);
    assert.equal(await store.getPage(e.id), null);
  },
  async 'data persists between launches'() {
    const a = freshStore();
    await a.store.savePage({ date: '2026-12-03', title: 'Persistent' });
    const b = freshStore(a.mem);
    assert.ok((await b.store.listPages()).some(e => e.title === 'Persistent'));
  },
  async 'tags with counts; deleting a tag removes it from pages'() {
    const { store } = freshStore();
    const tags = await store.listTags();
    assert.equal(tags.find(x => x.id === 'tag-personal').count, 2);
    await store.deleteTag('tag-personal');
    assert.ok(!(await store.listPages()).some(e => e.tags.includes('tag-personal')));
    const created = await store.saveTag({ name: 'Travel' });
    assert.ok((await store.listTags()).some(x => x.id === created.id && x.name === 'Travel'));
  },
  async 'settings'() {
    const { store } = freshStore();
    assert.equal(await store.getSetting('view', 'book'), 'book');
    await store.setSetting('view', 'grid');
    assert.equal(await store.getSetting('view'), 'grid');
  },
  async 'returns copies (changing the object does not change what is saved)'() {
    const { store } = freshStore();
    const [first] = await store.listPages();
    first.title = 'changed without saving';
    assert.notEqual((await store.getPage(first.id)).title, 'changed without saving');
  },
  async 'without IndexedDB (Node) it falls back to localStorage'() {
    const { store } = freshStore();
    assert.equal(await store.storageKind(), 'localStorage');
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
  async 'photos: save, read and delete together with the page'() {
    const { store, mem } = freshStore();
    const img = await store.saveImage('data:image/jpeg;base64,AAAA');
    const e = await store.savePage({ date: '2026-12-05', body: 'with photo', images: [img] });
    assert.equal(await store.getImage(img), 'data:image/jpeg;base64,AAAA');
    await store.savePage({ id: e.id, images: [] });                 // removing the photo from the page deletes the photo
    assert.equal(await store.getImage(img), null);
    const img2 = await store.saveImage('data:image/jpeg;base64,BBBB');
    await store.savePage({ id: e.id, images: [img2] });
    await store.deletePage(e.id);                                   // deleting the page deletes its photos
    assert.ok(!Object.keys(mem).some(k => k.includes(img2)));
  },
  async 'font size: 7 to 20, anything else is the default (null)'() {
    const { store } = freshStore();
    for (const [given, kept] of [[7, 7], [16, 16], [20, 20], [12, 12], [5, null], [21, null], ['12', null], [12.5, null], [undefined, null]]) {
      const e = await store.savePage({ date: '2026-12-12', body: 'x', fontSize: given });
      assert.equal((await store.getPage(e.id)).fontSize, kept, `fontSize ${given}`);
    }
  },
  async 'background: kept, replaced image is deleted, exported in backups'() {
    const { store } = freshStore();
    const img = await store.saveImage('data:image/jpeg;base64,DDDD');
    const e = await store.savePage({ date: '2026-12-10', body: 'x', background: 'img:' + img });
    assert.equal((await store.getPage(e.id)).background, 'img:' + img);
    assert.equal(Object.keys((await store.exportAll()).images).includes(img), true);
    await store.savePage({ id: e.id, background: 'mint' });            // switching to a preset deletes the old image
    assert.equal(await store.getImage(img), null);
    const plain = await store.savePage({ date: '2026-12-11', body: 'y' });
    assert.equal((await store.getPage(plain.id)).background, '');     // pages without one get ''
    assert.equal((await store.getPage('demo-1')).background, 'ocean'); // the newest sample is under the sea
  },
  async 'background colors: only #rrggbb is kept'() {
    const { store } = freshStore();
    const e = await store.savePage({ date: '2026-12-10', body: 'x', background: 'ocean', bgTone: '#AABBCC', bgPaper: 'red;x' });
    const got = await store.getPage(e.id);
    assert.equal(got.bgTone, '#aabbcc'); assert.equal(got.bgPaper, '');
    assert.equal((await store.exportAll()).data.pages.find(p => p.id === e.id).bgTone, '#aabbcc');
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

(async () => {
  let fail = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); console.log('  ok  ', name); }
    catch (e) { fail++; console.error('  FAILED', name, '\n   ', e.message); }
  }
  if (fail) { console.error(`\n${fail} data layer test(s) failed.`); process.exit(1); }
  console.log(`OK: ${Object.keys(tests).length} data layer tests.`);
})();
