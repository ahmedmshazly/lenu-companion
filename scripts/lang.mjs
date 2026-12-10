/**
 * The language check. Arabic is the source language, so English is a translation
 * keyed by the Arabic string. This asserts three things and fails loudly:
 *
 *   1. no duplicate keys in the dictionary (a duplicate silently overwrites);
 *   2. every Arabic string literal in the app has an English entry, whether it is
 *      passed to t() directly or reached through a lookup table;
 *   3. no Arabic text sits in JSX outside a t() call, where it would print as
 *      Arabic in the English interface.
 *
 *   node scripts/lang.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = join(root, 'apps/demos/src');
const AR = /[\u0600-\u06FF]/;

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|mjs)$/.test(name)) files.push(p);
  }
})(app);

const failures = [];
const dictPath = join(app, 'i18n.tsx');
const dictSrc = readFileSync(dictPath, 'utf8');
const body = dictSrc.slice(
  dictSrc.indexOf('const en: Record'),
  dictSrc.indexOf('\n};', dictSrc.indexOf('const en: Record'))
);

const keys = [];
for (const m of body.matchAll(/^  '((?:[^'\\]|\\.)*)':/gm)) keys.push(m[1].replace(/\\'/g, "'"));
const seen = new Map();
for (const k of keys) seen.set(k, (seen.get(k) ?? 0) + 1);
for (const [k, n] of seen) if (n > 1) failures.push(`duplicate dictionary key: ${k} (${n} times)`);
const dict = new Set(keys);

/** Blank out every t(...) call so check 3 only sees text that no call covers. */
function blankCalls(src) {
  const out = src.split('');
  for (let i = 0; i < src.length; i += 1) {
    if (!/^t(n)?\(/.test(src.slice(i, i + 3))) continue;
    if (i > 0 && /[\w.]/.test(src[i - 1])) continue;
    let depth = 0;
    let j = i + 1;
    for (; j < src.length; j += 1) {
      if (src[j] === '(') depth += 1;
      else if (src[j] === ')') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    for (let k = i; k <= j && k < src.length; k += 1) if (out[k] !== '\n') out[k] = ' ';
  }
  return out.join('');
}

/** Every quoted string in a file, with the line it sits on. */
function literals(src) {
  const found = [];
  const re = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`([^`]*)`/g;
  let m;
  while ((m = re.exec(src))) {
    const text = m[1] ?? m[2] ?? m[3] ?? '';
    if (!AR.test(text)) continue;
    const line = src.slice(0, m.index).split('\n').length;
    found.push({ text, line, template: m[3] !== undefined });
  }
  return found;
}

for (const f of files) {
  if (f === dictPath) continue;
  const src = readFileSync(f, 'utf8');
  const rel = f.slice(root.length + 1);
  const lines = src.split('\n');

  for (const lit of literals(src)) {
    const lineText = lines[lit.line - 1].trim();
    if (/^\/\/|^\*|^\/\*/.test(lineText)) continue; // prose in a comment
    if (lit.template) {
      failures.push(`${rel}:${lit.line}: Arabic in a template literal cannot be a dictionary key: ${lit.text}`);
      continue;
    }
    if (!dict.has(lit.text)) failures.push(`${rel}:${lit.line}: no English entry for: ${lit.text}`);
  }

  const blanked = blankCalls(src);
  blanked.split('\n').forEach((line, i) => {
    if (!AR.test(line)) return;
    const trimmed = line.trim();
    if (/^\/\/|^\*|^\/\*/.test(trimmed)) return;
    if (/['"`]/.test(trimmed)) return; // literals are covered by the check above
    if (trimmed.includes('lang-name')) return; // a language is named in its own language
    failures.push(`${rel}:${i + 1}: Arabic in JSX outside t(): ${trimmed}`);
  });
}

if (failures.length) {
  console.error(`lang: ${failures.length} problem(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`lang: ok — ${dict.size} entries, no duplicates, every Arabic string has an English entry`);
