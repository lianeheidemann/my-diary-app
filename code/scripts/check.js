#!/usr/bin/env node
// Checks the project's standards:
//  1. No loose visual values (px, #color) in index.html, styles/ (except tokens.css) and js/:
//     everything must come from styles/tokens.css (see DESIGN.md).
//  2. English and Portuguese have the same keys in js/i18n/en.js and pt.js.
//  3. The version in <meta name="app-version"> matches the VERSION file.
// Usage: node code/scripts/check.js
const fs = require('fs');
const path = require('path');
const codeDir = path.join(__dirname, '..');        // code/ folder
const root = path.join(__dirname, '..', '..');     // repository root
const html = fs.readFileSync(path.join(codeDir, 'index.html'), 'utf8');
const errors = [];

// Checked files: index.html, styles/*.css (except tokens.css) and every js/**/*.js (except the i18n texts).
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const files = [
  { file: 'index.html', css: false },
  ...walk(path.join(codeDir, 'styles')).filter(f => f.endsWith('.css') && !f.endsWith('tokens.css'))
    .map(f => ({ file: path.relative(codeDir, f).split(path.sep).join('/'), css: true })),
  ...walk(path.join(codeDir, 'js')).filter(f => f.endsWith('.js') && !f.endsWith('i18n.js') && !f.includes(path.sep + 'i18n' + path.sep))
    .map(f => ({ file: path.relative(codeDir, f).split(path.sep).join('/'), css: false })),
];

for (const { file, css } of files) {
  const text = fs.readFileSync(path.join(codeDir, file), 'utf8');
  const lineOf = i => text.slice(0, i).split('\n').length;
  // Whole CSS (.css file or <style>) and style="" attributes written in HTML/JS.
  const chunks = [];
  if (css) chunks.push({ text, at: 0 });
  for (const m of text.matchAll(/<style>([\s\S]*?)<\/style>/g)) chunks.push({ text: m[1], at: m.index + 7 });
  for (const m of text.matchAll(/style="([^"]*)"/g)) chunks.push({ text: m[1], at: m.index + 7 });
  for (const { text: chunk, at } of chunks) {
    // ignores comments and @media conditions (CSS does not accept variables there)
    const clean = chunk.replace(/\/\*[\s\S]*?\*\//g, c => ' '.repeat(c.length))
                       .replace(/@media\s*\([^)]*\)/g, c => ' '.repeat(c.length));
    for (const m of clean.matchAll(/(?<![\w-])\d*\.?\d+px\b|#[0-9a-fA-F]{3,8}\b/g)) {
      const snippet = clean.slice(Math.max(0, m.index - 30), m.index + 15).replace(/\s+/g, ' ');
      errors.push(`${file}:${lineOf(at + m.index)}  loose value "${m[0]}" → use a token  (…${snippet}…)`);
    }
  }
  // Hard-coded colors in SVG fill/stroke attributes (use currentColor + token)
  for (const m of text.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]{3,8})"/g)) {
    errors.push(`${file}:${lineOf(m.index)}  hard-coded SVG color "${m[1]}" → use currentColor`);
  }
}

// Text: English (default) and Portuguese keys must be the same.
const vm = require('vm');
const sandbox = {};
sandbox.window = sandbox;   // like a browser: window.I18N and I18N are the same
vm.createContext(sandbox);
for (const f of ['i18n.js', 'i18n/en.js', 'i18n/pt.js']) vm.runInContext(fs.readFileSync(path.join(codeDir, 'js', f), 'utf8'), sandbox);
const dict = sandbox.window.I18N || {};
const langs = Object.keys(dict);
if (!dict.en) errors.push('js/i18n/en.js is missing the "en" language');
for (const lang of langs) for (const other of langs) {
  for (const k of Object.keys(dict[lang])) if (!(k in dict[other])) errors.push(`js/i18n/: key "${k}" exists in "${lang}" but is missing in "${other}"`);
}

const version = fs.readFileSync(path.join(root, 'VERSION'), 'utf8').trim();
if (!/^\d+\.\d+\.\d+$/.test(version)) errors.push(`invalid VERSION: "${version}" (use X.Y.Z)`);
const meta = html.match(/<meta name="app-version" content="([^"]+)">/);
if (!meta) errors.push('index.html is missing <meta name="app-version">');
else if (meta[1] !== version) errors.push(`version mismatch: VERSION=${version}, index.html=${meta[1]}`);
const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
if (!changelog.includes(`## [${version}]`)) errors.push(`CHANGELOG.md is missing the "## [${version}]" section. When changing VERSION, move the content of "## [Unreleased]" to "## [${version}] - YYYY-MM-DD".`);

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log(`OK: no loose values; version ${version} consistent.`);
