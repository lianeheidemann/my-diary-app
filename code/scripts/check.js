#!/usr/bin/env node
// Verifica o padrão do projeto:
//  1. Nenhum valor visual solto (px, #cor) em index.html, styles/app.css e js/:
//     tudo deve vir de styles/tokens.css (veja DESIGN.md).
//  2. Inglês e português com as mesmas chaves em js/i18n.js.
//  3. A versão em <meta name="app-version"> é igual ao arquivo VERSION.
// Uso: node code/scripts/check.js
const fs = require('fs');
const path = require('path');
const codeDir = path.join(__dirname, '..');        // pasta code/
const root = path.join(__dirname, '..', '..');     // raiz do repositório
const html = fs.readFileSync(path.join(codeDir, 'index.html'), 'utf8');
const errors = [];

// Arquivos verificados: index.html, styles/app.css e todos os js/**/*.js (menos i18n.js).
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const files = [
  { file: 'index.html', css: false },
  { file: 'styles/app.css', css: true },
  ...walk(path.join(codeDir, 'js')).filter(f => f.endsWith('.js') && !f.endsWith('i18n.js'))
    .map(f => ({ file: path.relative(codeDir, f).split(path.sep).join('/'), css: false })),
];

for (const { file, css } of files) {
  const text = fs.readFileSync(path.join(codeDir, file), 'utf8');
  const lineOf = i => text.slice(0, i).split('\n').length;
  // CSS inteiro (arquivo .css ou <style>) e atributos style="" escritos no HTML/JS.
  const chunks = [];
  if (css) chunks.push({ text, at: 0 });
  for (const m of text.matchAll(/<style>([\s\S]*?)<\/style>/g)) chunks.push({ text: m[1], at: m.index + 7 });
  for (const m of text.matchAll(/style="([^"]*)"/g)) chunks.push({ text: m[1], at: m.index + 7 });
  for (const { text: chunk, at } of chunks) {
    // ignora comentários e as condições de @media (CSS não aceita variáveis nelas)
    const clean = chunk.replace(/\/\*[\s\S]*?\*\//g, c => ' '.repeat(c.length))
                       .replace(/@media\s*\([^)]*\)/g, c => ' '.repeat(c.length));
    for (const m of clean.matchAll(/(?<![\w-])\d*\.?\d+px\b|#[0-9a-fA-F]{3,8}\b/g)) {
      const snippet = clean.slice(Math.max(0, m.index - 30), m.index + 15).replace(/\s+/g, ' ');
      errors.push(`${file}:${lineOf(at + m.index)}  valor solto "${m[0]}" → use um token  (…${snippet}…)`);
    }
  }
  // Cores fixas em atributos SVG fill/stroke (use currentColor + token)
  for (const m of text.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{3,8})"/g)) {
    errors.push(`${file}:${lineOf(m.index)}  cor fixa em SVG "${m[1]}" → use currentColor`);
  }
}

// Textos: as chaves de inglês (padrão) e português precisam ser as mesmas.
const vm = require('vm');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(codeDir, 'js', 'i18n.js'), 'utf8'), sandbox);
const dict = sandbox.window.I18N || {};
const langs = Object.keys(dict);
if (!dict.en) errors.push('js/i18n.js sem o idioma "en"');
for (const lang of langs) for (const other of langs) {
  for (const k of Object.keys(dict[lang])) if (!(k in dict[other])) errors.push(`js/i18n.js: chave "${k}" existe em "${lang}" mas falta em "${other}"`);
}

const version = fs.readFileSync(path.join(root, 'VERSION'), 'utf8').trim();
if (!/^\d+\.\d+\.\d+$/.test(version)) errors.push(`VERSION inválido: "${version}" (use X.Y.Z)`);
const meta = html.match(/<meta name="app-version" content="([^"]+)">/);
if (!meta) errors.push('index.html sem <meta name="app-version">');
else if (meta[1] !== version) errors.push(`versão divergente: VERSION=${version}, index.html=${meta[1]}`);
const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
if (!changelog.includes(`## [${version}]`)) errors.push(`CHANGELOG.md sem a seção "## [${version}]". Ao mudar VERSION, mova o conteúdo de "## [Não lançado]" para "## [${version}] - AAAA-MM-DD".`);

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problema(s) encontrado(s).`);
  process.exit(1);
}
console.log(`OK: nenhum valor solto; versão ${version} consistente.`);
