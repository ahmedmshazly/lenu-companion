import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Hero reconstruction (DESIGN.md §2.1, §4.1.1–§4.1.2, §5.2, §7 slice 4):
// one idea per first screen (giant Arabic tagline + mascot counterweight),
// gradient panel / orbit rings / sample card deleted, one primary CTA
// (WhatsApp) + secondary (demos) + quiet tertiary (enquiry) + one proof
// cue, breathing zone between hero and pain section. Static source checks.
// Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const hero = readFileSync(join(SRC, 'components/HeroSection.tsx'), 'utf8');
const pain = readFileSync(join(SRC, 'components/PainSection.tsx'), 'utf8');
const breathingZone = readFileSync(join(SRC, 'components/BreathingZone.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
// (App.tsx split step 8: the hero + pain sections live in their
// components now — expand the mounts so the order check below still
// sees the sections in page order.)
const home = app
  .replace('<HeroSection c={c} heroMascot={heroMascot} whatsapp={whatsapp} />', hero)
  .replace('<BreathingZone line={c.breathingZone} />', breathingZone)
  .replace('<PainSection c={c} />', pain);
const componentsCss = readFileSync(join(SRC, 'components.css'), 'utf8');
const motionCss = readFileSync(join(SRC, 'motion.css'), 'utf8');

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

test('the gradient panel, orbit rings and sample card are gone', () => {
  // HeroSection.tsx: no hero-art wrapper, no orbit divs, no sample card, no
  // demo-first copy keys (they only fed the deleted card). The check is
  // for class/markup usage, not the word in a comment ("orbit rings …
  // are deleted" is the deletion record, not a live ring).
  assert.ok(!hero.includes('className="hero-art"'), 'HeroSection.tsx still renders the hero-art panel');
  assert.ok(!hero.includes('className="orbit'), 'HeroSection.tsx still renders orbit rings');
  assert.ok(!hero.includes('className="sample"'), 'HeroSection.tsx still renders the sample card');
  assert.ok(!hero.includes('c.demoFirst'), 'HeroSection.tsx still uses the demo-first card copy');
  assert.ok(!hero.includes('{c.note}'), 'HeroSection.tsx still uses the old hero quiet line');
  // CSS: the panel (radial gradient), the rings, the card and the old
  // float wrapper are all deleted — not just unused.
  const css = stripComments(componentsCss);
  assert.ok(!/\.hero-art(?![\w-])/.test(css), 'components.css still defines .hero-art');
  assert.ok(!/\.orbit(?![\w-])/.test(css), 'components.css still defines .orbit');
  assert.ok(!/\.sample(?![\w-])/.test(css), 'components.css still defines .sample');
  assert.ok(!/\.mascot(?![\w-])/.test(css), 'components.css still defines the old .mascot float wrapper');
  assert.ok(!css.includes('radial-gradient'), 'components.css still has the hero gradient');
  assert.ok(!/@keyframes float/.test(stripComments(motionCss)), 'motion.css still defines the dead float keyframes');
});

test('the hero is one idea: tagline + mascot on warm white, 7/12 + 4/12', () => {
  const css = stripComments(componentsCss);
  const hero = css.match(/\.hero\{[^}]*\}/);
  assert.ok(hero, '.hero rule not found in components.css');
  assert.ok(hero[0].includes('grid-template-columns:7fr 4fr'), '.hero is not the 7/12 + 4/12 asymmetric grid');
  assert.ok(!hero[0].includes('gradient'), '.hero still has a gradient background');
  // The mascot is the single counterweight: offset down its column,
  // never centred, never boxed — no border, no background, no radius.
  const mascot = css.match(/\.hero-mascot\{[^}]*\}/);
  assert.ok(mascot, '.hero-mascot rule not found in components.css');
  assert.ok(mascot[0].includes('margin-top:calc(var(--rhythm)*2)'), '.hero-mascot is not offset down its column');
  assert.ok(!mascot[0].includes('background'), '.hero-mascot has a background — it must sit on the warm field');
  assert.ok(!mascot[0].includes('border'), '.hero-mascot is boxed');
  // Phone widths: the hero collapses to one column, mascot below the copy.
  assert.ok(css.includes('.hero{grid-template-columns:1fr'), 'no one-column hero at the 880px breakpoint');
  assert.ok(css.includes('.hero-mascot{max-width:260px'), 'no phone-size mascot rule at the 880px breakpoint');
});

test('the hero has one primary CTA (WhatsApp), one secondary, one quiet tertiary, one proof cue', () => {
  // Copy keys exist in both languages (checked in the numeral audit
  // below); here the wiring: primary is the WhatsApp link, secondary
  // goes to the demos, tertiary is a quiet text link to the enquiry.
  assert.ok(hero.includes('<a className="primary" href={whatsapp}>{c.cta}'), 'primary CTA is not the WhatsApp link');
  assert.ok(hero.includes('<a className="secondary" href="#demos">{c.second}'), 'secondary CTA does not go to the demos');
  assert.ok(hero.includes('<p className="hero-tertiary"><a href="#contact">{c.heroTertiary}</a></p>'), 'quiet tertiary CTA to the enquiry is missing');
  assert.ok(hero.includes('<p className="hero-proof">{c.heroProof}</p>'), 'proof cue is missing');
  // The old CTAs are gone: the primary no longer scrolls to #contact
  // ("Discuss your project") and the secondary no longer goes to services.
  assert.ok(!hero.includes('<a className="primary" href="#contact">'), 'old primary CTA to #contact still present');
  assert.ok(!hero.includes('href="#services">{c.second}'), 'old secondary CTA to #services still present');
  // The tertiary and proof cue are styled as quiet lines, not buttons.
  const css = stripComments(componentsCss);
  assert.ok(/\.hero-tertiary a\{[^}]*color:var\(--color-text-action\)/.test(css), '.hero-tertiary is not a quiet action-coloured text link');
  assert.ok(/\.hero-proof\{[^}]*border-top:1px solid var\(--color-line\)/.test(css), '.hero-proof has no hairline rule above it');
});

test('the breathing zone sits between the hero and the pain section', () => {
  const heroEnd = home.indexOf('</section>', home.indexOf('id="home"'));
  const zone = home.indexOf('className="breathing-zone wrap"');
  const pain = home.indexOf('id="pain"');
  assert.ok(heroEnd > 0 && zone > 0 && pain > 0, 'hero, breathing zone or pain section not found');
  assert.ok(heroEnd < zone, 'breathing zone is not after the hero');
  assert.ok(zone < pain, 'breathing zone is not before the pain section');
  assert.ok(app.includes('<BreathingZone line={c.breathingZone} />'), 'breathing zone does not render the demo-first promise line');
  assert.ok(breathingZone.includes('<p className="breathing-line">{line}</p>'), 'BreathingZone does not render its line');
  assert.ok(home.includes('<AntennaMark className="breathing-mark" />'), 'breathing zone has no antenna divider mark');
  const css = stripComments(componentsCss);
  // The base rule (not the 880px override, which comes first in the
  // file) uses 3× the 30px rhythm unit.
  assert.ok(css.includes('.breathing-zone{padding-block:calc(var(--rhythm)*3)'), '.breathing-zone padding is not a multiple of the 30px rhythm unit');
  assert.ok(/\.breathing-mark\{[^}]*margin:0 auto/.test(css), '.breathing-mark is not centred');
});

// --- Numeral audit over the new hero copy (DESIGN.md §5.2; no invented
// numbers anywhere) ---
// Extracts every single-quoted copy value for a key from lib/copy.ts (one per
// language — handling escaped quotes, e.g. "customers\' enquiries") and
// returns them unescaped.
function copyValues(key) {
  const re = new RegExp(`^\\s*${key}:\\s*'((?:[^'\\\\]|\\\\.)*)',`, 'gm');
  const out = [...copySrc.matchAll(re)].map((m) => m[1].replace(/\\'/g, "'"));
  assert.ok(out.length === 2, `copy key '${key}' should appear once per language, found ${out.length}`);
  return out;
}

test('numeral audit: no invented numbers in the new hero copy', () => {
  // Lede, tertiary and breathing-zone lines must contain no digits at all.
  for (const key of ['sub', 'heroTertiary', 'breathingZone']) {
    for (const v of copyValues(key)) {
      assert.doesNotMatch(v, /[0-9٠-٩]/, `hero copy '${key}' contains a number: ${v}`);
    }
  }
  // The proof cue may only contain the two checkable dates already on
  // the page in the work section: NaserSalem Motors in daily use since
  // 2022, hcjohn.com live since July 2026. No other digit run is allowed.
  for (const proof of copyValues('heroProof')) {
    const digits = proof.match(/[0-9]+/g) || [];
    assert.deepEqual(
      digits.sort(),
      ['2022', '2026'],
      `heroProof contains numbers other than the checkable dates 2022/2026: ${digits.join(', ')}`,
    );
  }
});

test('no city-origin claim about Ahmed in the hero', () => {
  // The eyebrow names the studio's market ("سوهاج، مصر") — that is
  // identity, not origin. A "from Sohag / from Asyut" claim about Ahmed
  // himself must never appear (DESIGN.md hard constraint). Scoped to the
  // hero copy this slice writes: the pre-existing FAQ line "نبدأ من سوهاج
  // وصعيد مصر" is about where the studio works, not where Ahmed is from,
  // and is out of this slice's scope.
  for (const key of ['eyebrow', 'title', 'sub', 'cta', 'second', 'heroTertiary', 'heroProof', 'breathingZone']) {
    for (const v of copyValues(key)) {
      assert.ok(!v.includes('من سوهاج'), `hero copy '${key}' claims Ahmed is from Sohag`);
      assert.ok(!v.includes('من أسيوط'), `hero copy '${key}' claims Ahmed is from Asyut`);
      assert.ok(!/from Sohag/i.test(v), `hero copy '${key}' claims Ahmed is from Sohag (English)`);
      assert.ok(!/from Asyut/i.test(v), `hero copy '${key}' claims Ahmed is from Asyut (English)`);
    }
  }
});

test('the hero copy is the §5.2 copy plan (Arabic first, genuine English)', () => {
  // Tagline is the brand line, unchanged, in both languages.
  assert.ok(copySrc.includes("title: 'Technology on your side.'"), 'English H1 is not the tagline');
  assert.ok(copySrc.includes("title: 'التقنية في صفّك.'"), 'Arabic H1 is not the tagline');
  // Lede names the pain and the demo-first promise in both languages.
  const ledes = copyValues('sub');
  assert.ok(ledes.some((v) => v.includes('طلبات عملائك بتضيع')), 'Arabic lede does not name the enquiry loss');
  assert.ok(ledes.some((v) => v.includes('before you pay a pound')), 'English lede does not carry the demo-first promise');
  // CTAs are verbs first (RESEARCH_CONTENT_COMMERCIAL §2.2).
  const ctas = copyValues('cta');
  assert.ok(ctas.some((v) => v.startsWith('كلّمنا')), 'Arabic primary CTA is not verb-first');
  const seconds = copyValues('second');
  assert.ok(seconds.some((v) => v.startsWith('شوف')), 'Arabic secondary CTA is not verb-first');
});
