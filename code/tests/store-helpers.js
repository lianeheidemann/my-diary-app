/* Shared by the data layer tests: loads js/store.js and its parts into a sandbox with a simulated localStorage
   (freshStore) and runs a list of tests (run). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = ['store/format.js', 'store/backends.js', 'store/core.js', 'store.js', 'store/backup.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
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

/** Runs `tests` ({ name: async fn }) one after the other and exits with an error when one fails. */
async function run(tests, what) {
  let fail = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); console.log('  ok  ', name); }
    catch (e) { fail++; console.error('  FAILED', name, '\n   ', e.message); }
  }
  if (fail) { console.error(`\n${fail} ${what} test(s) failed.`); process.exit(1); }
  console.log(`OK: ${Object.keys(tests).length} ${what} tests.`);
}

module.exports = { freshStore, run };
