import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Coral-text guard + TSX/CSS class coverage for the marketing site.
// Run by `npm test` (node --test tests/*.test.mjs). No dependencies.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const CSS_FILES = readdirSync(SRC).filter((f) => f.endsWith('.css')).map((f) => join(SRC, f));

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function readCss() {
  return CSS_FILES.map((f) => ({file: f, css: stripComments(readFileSync(f, 'utf8'))}));
}

// --- The coral rule (DESIGN.md §2.2; RESEARCH_MOTION_ENGINEERING §4.2) ---
// Coral #E75A3D on warm white is 3.37:1 — it FAILS WCAG AA for normal text.
// Coral is decoration / large display only and must NEVER be a text colour.
// This check fails if any `color:` declaration in the marketing CSS
// references coral in any form: the hex value, the decor token, or the
// removed legacy --coral token. It deliberately does NOT flag coral used
// as a fill/stroke/background (background, border-color, fill, SVG
// attributes in .tsx): those are coral's sanctioned jobs. It also does
// not scan .tsx: the mascot SVG uses coral fills (fill="#E75A3D"), which
// is the identity use, not text.

const CORAL_HEX = /#e75a3d/i;
const CORAL_VAR = /var\(\s*--[^)]*coral[^)]*\)/i;
// Match only the `color` property itself — not background-color,
// border-color or text-decoration-color. The (?<![-\w]) guard keeps
// `background-color:` / `border-color:` out of the match.
const CORAL_AS_TEXT_COLOR = /(?<![-\w])color\s*:\s*[^;{}]*?(#e75a3d|coral)/i;

export function coralTextViolations(css) {
  return CORAL_AS_TEXT_COLOR.test(css);
}

test('coral is never used as a text colour in the marketing CSS', () => {
  for (const {file, css} of readCss()) {
    assert.equal(
      coralTextViolations(css),
      false,
      `${file}: coral used as a text colour — see the coral rule at the top of tokens.css`
    );
  }
});

test('no legacy --coral token remains (only --color-decor-coral exists)', () => {
  for (const {file, css} of readCss()) {
    assert.doesNotMatch(css, /var\(\s*--coral\s*\)/, `${file}: legacy var(--coral) must not be used`);
  }
});

test('the decor coral token is defined, so the guard above is not vacuous', () => {
  const tokens = stripComments(readFileSync(join(SRC, 'tokens.css'), 'utf8'));
  assert.match(tokens, /--color-decor-coral\s*:\s*#e75a3d/i, 'tokens.css must define --color-decor-coral: #e75a3d');
  assert.match(tokens, /--color-text-action\s*:\s*#b43622/i, 'tokens.css must define the AA text-action token');
  assert.match(tokens, /--color-text-ink\s*:\s*#29282d/i, 'tokens.css must define the AAA text-ink token');
});

test('the guard catches a coral-text violation (positive control)', () => {
  // If this ever stops failing, the guard is broken — not the CSS.
  assert.equal(coralTextViolations('.eyebrow{color:#E75A3D}'), true);
  assert.equal(coralTextViolations('.x{color:var(--color-decor-coral)}'), true);
  assert.equal(coralTextViolations('.x{color:var(--coral)}'), true);
  // And these sanctioned uses must NOT trip it:
  assert.equal(coralTextViolations('.mascot{background:var(--color-decor-coral)}'), false);
  assert.equal(coralTextViolations('.mark{border-color:#E75A3D}'), false);
  assert.equal(coralTextViolations('.mark{fill:#E75A3D}'), false);
  assert.equal(coralTextViolations('.a{color:var(--color-text-action)}'), false);
});

// --- Class coverage: every static class used in the TSX must be styled ---
// Extracts className="..." literals from App.tsx / CompanionGuide.tsx /
// components/**/*.tsx and checks each token has a selector in the marketing
// CSS (tokens/base/components/motion + companion.css, which CompanionGuide
// imports itself). Also handles className={'...'} (single-quoted JS string,
// incl. a static prefix before a concatenation) and className={`...`}
// (template literal — only its static segments). Dynamic classes (mood-*,
// still, lenu-character in the concatenated Character className) are not
// literals and are covered by companion.css by construction; they are listed
// in KNOWN_DYNAMIC below so a future rename is a conscious edit here, not a
// silent pass. The mascot's state classes (msc-state-*) are built by
// concatenation in Mascot.tsx; their static prefix ends in '-' and is
// dropped by the token filter below — the seven states are asserted
// individually in tests/mascot.test.mjs instead.
const KNOWN_DYNAMIC = new Set(['lenu-character', 'still']);
// orbit1 is the default orbit variant: .orbit carries the style, .orbit2
// overrides it. It intentionally has no rule of its own.
// lc-antenna is a static SVG part of the mascot (CompanionGuide Character):
// it has no animation or style of its own; slice 5 built the new state
// machine in Mascot.tsx instead of restyling it. It intentionally has no
// rule of its own.
const KNOWN_MODIFIER_WITHOUT_OWN_RULE = new Set(['orbit1', 'lc-antenna']);

function tsxFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...tsxFiles(p));
    else if (entry.isFile() && entry.name.endsWith('.tsx')) out.push(p);
  }
  return out;
}

// One className form per alternative: double-quoted literal, single-quoted
// JS string, template literal, or the first quoted string inside a
// className={...} expression (a static prefix before a concatenation).
const CLASSNAME_RE =
  /className\s*=\s*(?:"([^"]+)"|'([^']+)'|\{`([^`]+)`\}|\{[^}]*?['"]([^'"]+)['"])/g;

function tsxClasses() {
  const found = new Set();
  const files = [join(SRC, 'App.tsx'), join(SRC, 'CompanionGuide.tsx'), ...tsxFiles(join(SRC, 'components'))];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(CLASSNAME_RE)) {
      const literal = m.slice(1).find((g) => g !== undefined);
      if (!literal) continue;
      for (const c of literal.split(/\s+/)) {
        // Real class names only: drop template fragments (${...}) and
        // concatenation prefixes that end in '-' (e.g. 'msc-state-').
        if (/^[A-Za-z][\w-]*[A-Za-z0-9]$/.test(c)) found.add(c);
      }
    }
  }
  return [...found].sort();
}

test('every class used in App.tsx / CompanionGuide.tsx / components is styled', () => {
  const css = readCss().map((r) => r.css).join('\n');
  const missing = [];
  for (const cls of tsxClasses()) {
    if (KNOWN_DYNAMIC.has(cls) || KNOWN_MODIFIER_WITHOUT_OWN_RULE.has(cls)) continue;
    if (!new RegExp(`\\.${cls}(?![\\w-])`).test(css)) missing.push(cls);
  }
  assert.deepEqual(missing, [], `classes used in TSX but with no CSS rule: ${missing.join(', ')}`);
});
