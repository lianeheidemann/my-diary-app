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
  const localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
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
