#!/usr/bin/env node
/* Testes da camada de dados (js/store.js) com um localStorage simulado.
   Uso (dentro de code/): node tests/store.test.js  (também roda em npm test) */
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
  async 'primeira abertura grava os exemplos'() {
    const { store, mem } = freshStore();
    const list = await store.listEntries();
    assert.equal(list.length, 5);
    assert.equal(list[0].date, '2026-12-01');                    // mais recente primeiro
    assert.ok(JSON.parse(mem['diario.dados']).schemaVersion >= 1);
  },
  async 'ordenação, filtro de tag e favoritos'() {
    const { store } = freshStore();
    assert.equal((await store.listEntries({ sort: 'oldest' }))[0].date, '2026-11-19');
    assert.equal((await store.listEntries({ favorite: true })).length, 2);
    assert.deepEqual((await store.listEntries({ tag: 'tag-ideas' })).map(e => e.id), ['demo-3']);
  },
  async 'criar, editar e excluir registro'() {
    const { store } = freshStore();
    const e = await store.saveEntry({ date: '2026-12-02', title: 'Hoje', body: 'Texto' });
    assert.ok(e.id && e.createdAt);
    await store.saveEntry({ id: e.id, title: 'Hoje (editado)' });
    const got = await store.getEntry(e.id);
    assert.equal(got.title, 'Hoje (editado)');
    assert.equal(got.body, 'Texto');                              // edição parcial mantém o resto
    await store.deleteEntry(e.id);
    assert.equal(await store.getEntry(e.id), null);
  },
  async 'dados persistem entre aberturas'() {
    const a = freshStore();
    await a.store.saveEntry({ date: '2026-12-03', title: 'Persistente' });
    const b = freshStore(a.mem);
    assert.ok((await b.store.listEntries()).some(e => e.title === 'Persistente'));
  },
  async 'tags com contagem; excluir tag remove dos registros'() {
    const { store } = freshStore();
    const tags = await store.listTags();
    assert.equal(tags.find(x => x.id === 'tag-personal').count, 2);
    await store.deleteTag('tag-personal');
    assert.ok(!(await store.listEntries()).some(e => e.tags.includes('tag-personal')));
    const novo = await store.saveTag({ name: 'Viagens' });
    assert.ok((await store.listTags()).some(x => x.id === novo.id && x.name === 'Viagens'));
  },
  async 'configurações'() {
    const { store } = freshStore();
    assert.equal(await store.getSetting('view', 'book'), 'book');
    await store.setSetting('view', 'grid');
    assert.equal(await store.getSetting('view'), 'grid');
  },
  async 'devolve cópias (alterar o objeto não muda o salvo)'() {
    const { store } = freshStore();
    const [first] = await store.listEntries();
    first.title = 'mudado sem salvar';
    assert.notEqual((await store.getEntry(first.id)).title, 'mudado sem salvar');
  },
  async 'sem IndexedDB (Node) usa o localStorage como reserva'() {
    const { store } = freshStore();
    assert.equal(await store.storageKind(), 'localStorage');
  },
  async 'formato antigo (versão 1, sem fotos) é migrado'() {
    const old = { schemaVersion: 1, entries: [{ id: 'x', date: '2026-01-02', title: 'Antigo', body: 'b', tags: [], favorite: false, createdAt: 'a', updatedAt: 'a' }], tags: [], settings: {} };
    const { store, mem } = freshStore({ 'diario.dados': JSON.stringify(old) });
    const e = await store.getEntry('x');
    assert.deepEqual(e.images, []);
    assert.equal(JSON.parse(mem['diario.dados']).schemaVersion, store.SCHEMA_VERSION);
  },
  async 'fotos: salvar, ler e apagar junto com o registro'() {
    const { store, mem } = freshStore();
    const img = await store.saveImage('data:image/jpeg;base64,AAAA');
    const e = await store.saveEntry({ date: '2026-12-05', body: 'com foto', images: [img] });
    assert.equal(await store.getImage(img), 'data:image/jpeg;base64,AAAA');
    await store.saveEntry({ id: e.id, images: [] });                 // remover a foto do registro apaga a foto
    assert.equal(await store.getImage(img), null);
    const img2 = await store.saveImage('data:image/jpeg;base64,BBBB');
    await store.saveEntry({ id: e.id, images: [img2] });
    await store.deleteEntry(e.id);                                   // excluir o registro apaga as fotos
    assert.ok(!Object.keys(mem).some(k => k.includes(img2)));
  },
  async 'backup: exportar e importar em outro aparelho'() {
    const a = freshStore();
    const img = await a.store.saveImage('data:image/jpeg;base64,CCCC');
    await a.store.saveEntry({ date: '2026-12-06', title: 'Viagem', body: 'texto', images: [img] });
    const backup = JSON.parse(JSON.stringify(await a.store.exportAll()));
    assert.equal(backup.app, 'my-diary');
    assert.deepEqual(JSON.parse(JSON.stringify(await a.store.summarize(backup))), { entries: 6, tags: 5, images: 1 });
    const b = freshStore();
    await b.store.saveEntry({ date: '2026-12-07', title: 'Será substituído', body: 'x' });
    await b.store.importAll(backup);
    const list = await b.store.listEntries();
    assert.ok(list.some(e => e.title === 'Viagem') && !list.some(e => e.title === 'Será substituído'));
    assert.equal(await b.store.getImage(img), 'data:image/jpeg;base64,CCCC');
  },
  async 'backup inválido ou de versão mais nova é recusado'() {
    const { store } = freshStore();
    await assert.rejects(store.importAll({ hello: 1 }), /invalid/);
    await assert.rejects(store.importAll({ app: 'my-diary', schemaVersion: 99, data: { entries: [], tags: [] } }), /newer/);
    assert.equal((await store.listEntries()).length, 5);             // nada mudou
  },
  async 'dados corrompidos voltam aos exemplos'() {
    const { store } = freshStore({ 'diario.dados': '{quebrado' });
    assert.equal((await store.listEntries()).length, 5);
  },
};

(async () => {
  let fail = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); console.log('  ok  ', name); }
    catch (e) { fail++; console.error('  FALHOU', name, '\n   ', e.message); }
  }
  if (fail) { console.error(`\n${fail} teste(s) da camada de dados falharam.`); process.exit(1); }
  console.log(`OK: ${Object.keys(tests).length} testes da camada de dados.`);
})();
