#!/usr/bin/env node
/* Data layer tests (js/store.js): pages, tags, settings and photos, with a simulated localStorage.
   Backups and format migrations: tests/store-backup.test.js. Usage (inside code/): node tests/store.test.js (also in npm test) */
const assert = require('assert/strict');
const { freshStore, run } = require('./store-helpers');

const tests = {
  async 'first launch saves the samples'() {
    const { store, mem } = freshStore();
    const list = await store.listPages();
    assert.equal(list.length, 5);
    assert.equal(list[0].date, '2026-12-01');                    // newest first
    assert.ok(JSON.parse(mem['diario.dados']).schemaVersion >= 1);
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
};

run(tests, 'data layer');
