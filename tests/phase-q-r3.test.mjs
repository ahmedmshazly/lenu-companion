import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { clampRevealDelay, staggerDelayMs, REVEAL_STAGGER_MS, REVEAL_STAGGER_MAX_MS } from '../apps/marketing/src/lib/reveal.ts';

// Phase Q Rebuild R3 — motion + mascot + OG (REVIEW_Q_CREATIVE_DIRECTOR
// §3, REVIEW_Q_PRINCIPAL_ENGINEER P1-5; DESIGN.md §2.3–§2.4, §3.2, §6;
// RESEARCH_MOTION_ENGINEERING §1.2, §2.2).
//   1. one canonical mascot drawing (Mascot.tsx is the source of truth;
//      the static SVGs match its geometry),
//   2. the Companion launcher dormant (still) until the guide opens,
//   3. the infinite signal pulse gated to state transitions,
//   4. the one site-wide scroll-reveal system, reduced-motion gated,
//   5. OG re-composed for thumbnail legibility,
//   6. lookup error strings in عامية (R2 follow-up),
//   7. font instancing/subsetting applied (Arabic + Latin, wght 400–800).
// Behavioural tests execute lib/reveal.ts; the React/DOM wiring is
// covered by the narrow static checks at the end, labelled as such.
// Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const PUBLIC = join(ROOT, 'apps/marketing/public');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const hero = readFileSync(join(SRC, 'components/HeroSection.tsx'), 'utf8');
const pain = readFileSync(join(SRC, 'components/PainSection.tsx'), 'utf8');
const demos = readFileSync(join(SRC, 'components/DemosSection.tsx'), 'utf8');
const services = readFileSync(join(SRC, 'components/ServicesSection.tsx'), 'utf8');
const faq = readFileSync(join(SRC, 'components/FaqSection.tsx'), 'utf8');
const founder = readFileSync(join(SRC, 'components/FounderSection.tsx'), 'utf8');
const workSection = readFileSync(join(SRC, 'components/WorkSection.tsx'), 'utf8');
const processSection = readFileSync(join(SRC, 'components/ProcessSection.tsx'), 'utf8');
const pricingSection = readFileSync(join(SRC, 'components/PricingSection.tsx'), 'utf8');
const notesSection = readFileSync(join(SRC, 'components/NotesSection.tsx'), 'utf8');
const legalView = readFileSync(join(SRC, 'components/LegalView.tsx'), 'utf8');
const postDetail = readFileSync(join(SRC, 'components/PostDetailView.tsx'), 'utf8');
const contactSection = readFileSync(join(SRC, 'components/ContactSection.tsx'), 'utf8');
const breathingZone = readFileSync(join(SRC, 'components/BreathingZone.tsx'), 'utf8');
const footer = readFileSync(join(SRC, 'components/SiteFooter.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const mascot = readFileSync(join(SRC, 'components/Mascot.tsx'), 'utf8');
const motion = readFileSync(join(SRC, 'motion.css'), 'utf8');
const guide = readFileSync(join(SRC, 'CompanionGuide.tsx'), 'utf8');
const hook = readFileSync(join(SRC, 'lib/useReveal.ts'), 'utf8');
const heroSvg = readFileSync(join(PUBLIC, 'brand/hero-mascot.svg'), 'utf8');
const ogSvg = readFileSync(join(PUBLIC, 'brand/og-mascot.svg'), 'utf8');

// --- 1. One canonical mascot drawing ---
// The canonical values, pinned from the source of truth (Mascot.tsx):
// coral antenna tip, signal arcs, visor highlight, r=5 eyes, 4.5 smile.

const CANONICAL = [
  ['antenna fold', 'M48 62V30Q48 20 58 20H91L75 38H67V62Z'],
  ['coral antenna tip', 'M55 27H76L68 35H55Z'],
  ['signal arc (inner)', 'M98 29Q111 15 125 29'],
  ['signal arc (outer)', 'M90 19Q111 -2 132 19'],
  ['coral body', 'x="20" y="59" width="160" height="115" rx="43"'],
  ['visor highlight', 'M43 80Q59 65 85 65H114'],
  ['ink visor', 'x="34" y="74" width="132" height="84" rx="30"'],
  ['smile', 'M87 129Q100 141 113 129'],
  ['ground shadow', 'cx="100" cy="181" rx="60" ry="7"'],
];

test('mascot: Mascot.tsx is the source of truth — it carries the canonical geometry', () => {
  for (const [name, value] of CANONICAL) {
    assert.ok(mascot.includes(value), `Mascot.tsx lost the canonical ${name}: ${value}`);
  }
  // Open eyes are r=5 (EYE_OPEN); the old r=8 drawing is gone.
  assert.ok(mascot.includes('r="5"'), 'Mascot.tsx open eyes are not r=5');
  assert.ok(!mascot.includes('r="8"'), 'Mascot.tsx still contains the old r=8 eyes');
  assert.ok(mascot.includes('fill="#E75A3D"'), 'Mascot.tsx has no coral antenna tip');
});

test('mascot: both static SVGs match the canonical geometry — one drawing, not two', () => {
  for (const [file, svg] of [['hero-mascot.svg', heroSvg], ['og-mascot.svg', ogSvg]]) {
    for (const [name, value] of CANONICAL) {
      assert.ok(svg.includes(value), `${file} does not match the canonical ${name}: ${value}`);
    }
    // Eye radius is the tell-tale of the old second drawing.
    assert.ok(svg.includes('r="5"'), `${file} eyes are not r=5`);
    assert.ok(!svg.includes('r="8"'), `${file} still has the old r=8 eyes`);
    // Coral tip + highlight + arcs: the three things the old static
    // drawing lacked.
    assert.ok(svg.includes('M55 27H76L68 35H55Z'), `${file} has no coral antenna tip`);
    assert.ok(svg.includes('M43 80Q59 65 85 65H114'), `${file} has no visor highlight`);
    assert.ok(svg.includes('M98 29Q111 15 125 29'), `${file} has no signal arcs`);
    assert.ok(svg.includes('stroke="#FBB8A2"'), `${file} highlight is not #FBB8A2`);
    assert.ok(svg.includes('stroke="#B43622"'), `${file} signal arcs are not #B43622`);
    // Smile stroke is 4.5, as in the component.
    assert.ok(svg.includes('stroke-width="4.5"'), `${file} smile stroke is not 4.5`);
  }
});

// --- 2. The launcher is dormant ---

test('guide launcher: dormant still until the guide opens; only the panel mascot is alive', () => {
  assert.ok(guide.includes('<span className="lg-avatar"><Mascot state="still" /></span>'), 'launcher avatar does not render the dormant still mascot');
  // The panel mini-mascot is the only derived-state render, and it only
  // exists while the panel is open (delight while open).
  assert.equal((guide.match(/<Mascot state=\{state\} \/>/g) || []).length, 1, 'the panel is not the only derived-state mascot render');
  assert.ok(guide.includes("still?'still':open?'delight'"), 'panel mascot is not delight while open');
  // No second living mascot: the launcher never takes follow/greet.
  const avatar = guide.slice(guide.indexOf('lg-avatar'), guide.indexOf('lg-avatar') + 120);
  assert.ok(!avatar.includes('follow') && !avatar.includes('greet'), 'launcher avatar still takes a living state');
});

// --- 3. The signal pulse is gated, never infinite ---

test('signal pulse: no infinite loop anywhere; it fires once on transitions only', () => {
  assert.ok(!/msc-signal[^}]*infinite/.test(motion), 'motion.css still runs the signal pulse infinitely');
  assert.ok(!motion.includes('msc-signal 2.7s ease-out infinite'), 'the 2.7s infinite signal pulse is still in motion.css');
  // One-shot (iteration count 1) on the transition states only.
  for (const s of ['greet', 'follow', 'focus', 'delight']) {
    assert.ok(motion.includes(`.msc-state-${s} .msc-signal`), `signal has no one-shot rule for ${s}`);
  }
  assert.ok(motion.includes('animation:msc-signal 2.7s ease-out 1'), 'signal one-shot is not 2.7s ease-out, 1 iteration');
  for (const s of ['oops', 'sleepy', 'still']) {
    assert.ok(!motion.includes(`.msc-state-${s} .msc-signal{animation`), `signal pulses in ${s}, which is not a transition state`);
  }
  // At rest the arcs are hidden (base opacity:0), so the pulse is a
  // transition flash, not a permanent fixture.
  const signalRule = motion.match(/\.msc-signal\{[^}]*\}/);
  assert.ok(signalRule && signalRule[0].includes('opacity:0'), 'msc-signal base opacity is not 0');
});

test('still is a static pose in CSS, not a paused loop', () => {
  assert.ok(motion.includes('.msc-state-still .msc-body,.msc-state-still .msc-shadow,.msc-state-still .msc-antenna-sway{animation:none}'), 'still mascots still run the idle loop in CSS');
});

// --- 4. Scroll reveals: the one site-wide system, reduced-motion gated ---

test('reveal helpers: stagger 60ms steps, capped at 800ms (executed)', () => {
  assert.equal(REVEAL_STAGGER_MS, 60, 'stagger step is not 60ms (research 40–80ms)');
  assert.equal(REVEAL_STAGGER_MAX_MS, 800, 'stagger cap is not 800ms');
  assert.equal(staggerDelayMs(0), 0, 'first peer item must have no delay');
  assert.equal(staggerDelayMs(1), 60, 'second peer item must be 60ms');
  assert.equal(staggerDelayMs(2), 120, 'third peer item must be 120ms');
  assert.equal(staggerDelayMs(13), 780, '14th peer item must be 780ms');
  assert.equal(staggerDelayMs(14), 800, '15th peer item must hit the 800ms cap');
  assert.equal(staggerDelayMs(100), 800, 'stagger must never exceed the 800ms cap');
  assert.equal(clampRevealDelay(-50), 0, 'negative delay must clamp to 0');
  assert.equal(clampRevealDelay(900), 800, 'delay above 800ms must clamp to 800');
  assert.equal(clampRevealDelay(Number.NaN), 0, 'non-numeric delay must become 0');
  assert.equal(clampRevealDelay(250.6), 251, 'delay must round to whole ms');
});

test('reveal system: IntersectionObserver, once, unobserving after (wiring)', () => {
  assert.ok(hook.includes('IntersectionObserver'), 'useReveal does not use IntersectionObserver');
  assert.ok(hook.includes("classList.add('is-revealed')"), 'useReveal never marks elements revealed');
  assert.ok(hook.includes('io.unobserve(entry.target)'), 'useReveal never unobserves after revealing');
  assert.ok(hook.includes("classList.add('reveal-ready')"), 'useReveal never arms the reveal-ready class');
  assert.ok(hook.includes('MutationObserver'), 'useReveal does not re-scan after view switches');
  assert.ok(hook.includes("dataset.revealDelay"), 'useReveal does not honour data-reveal-delay');
  assert.ok(hook.includes('clampRevealDelay'), 'useReveal does not clamp author-set delays');
  // The hook is wired in: App imports it and calls it once.
  assert.ok(app.includes("import { useReveal } from './lib/useReveal'"), 'App.tsx does not import useReveal');
  assert.ok(app.includes('useReveal();'), 'App.tsx never calls useReveal()');
});

test('reveal CSS: one language — opacity + 8px, 300ms, enter easing', () => {
  const revealRule = motion.match(/\.reveal-ready \.reveal\{[^}]*\}/);
  assert.ok(revealRule, 'motion.css has no .reveal-ready .reveal rule');
  assert.ok(revealRule[0].includes('opacity:0'), 'reveal does not start at opacity 0');
  assert.ok(revealRule[0].includes('translateY(8px)'), 'reveal is not an 8px translate-up');
  assert.ok(revealRule[0].includes('300ms var(--ease-enter)'), 'reveal is not 300ms with the enter easing');
  assert.ok(revealRule[0].includes('transition-delay:var(--reveal-delay,0ms)'), 'reveal does not honour --reveal-delay');
  const revealedRule = motion.match(/\.reveal-ready \.reveal\.is-revealed\{[^}]*\}/);
  assert.ok(revealedRule && revealedRule[0].includes('opacity:1'), 'revealed state does not reach opacity 1');
  assert.ok(revealedRule[0].includes('translateY(0)'), 'revealed state does not settle at translateY(0)');
  // The hidden state lives under no-preference only: under reduced
  // motion the rule does not apply at all, so content simply appears.
  const noPrefBlocks = [...motion.matchAll(/@media\(prefers-reduced-motion:no-preference\)\{([\s\S]*?)\n\}/g)].map((m) => m[1]);
  assert.ok(noPrefBlocks.some((b) => b.includes('.reveal-ready .reveal')), 'reveal rules are not gated under no-preference');
  // The hook itself does nothing under reduced motion.
  assert.ok(hook.includes('useReducedMotion()'), 'useReveal does not read the reduced-motion preference');
  assert.ok(hook.includes('if (reduced) return;'), 'useReveal does not bail out under reduced motion');
});

test('reveal coverage: every home section + breathing zones + footer reveal; hero does not', () => {
  // (App.tsx split step 7: the FAQ + founder sections live in their
  // components now, so the section-tag scan covers App.tsx + both.
  // App.tsx split step 8: same for the hero + pain sections.
  // App.tsx split step 9: same for the demos section.
  // App.tsx split step 10: same for the services section.
  // App.tsx split step 11: same for the work + process sections.)
  const sections = app + hero + pain + demos + services + faq + founder + workSection + processSection + pricingSection + notesSection + contactSection;
  const sectionTag = (id) => {
    const m = sections.match(new RegExp(`<section[^>]*id="${id}"[^>]*>`));
    assert.ok(m, `section #${id} not found`);
    return m[0];
  };
  for (const id of ['pain', 'demos', 'services', 'work', 'process', 'pricing', 'notes', 'faq', 'founder', 'contact']) {
    assert.ok(sectionTag(id).includes('data-reveal="true"'), `section #${id} has no data-reveal`);
  }
  assert.equal((app.match(/<BreathingZone line=\{c\.breathingZone2?\} \/>/g) || []).length, 2, 'both breathing zones must mount');
  assert.ok(breathingZone.includes('<div className="breathing-zone wrap" data-reveal="true">'), 'both breathing zones must reveal');
  // (App.tsx split step 5: the footer lives in SiteFooter.tsx now.)
  assert.ok(footer.includes('<footer className="wrap footer" data-reveal="true">'), 'footer has no data-reveal');
  // The hero owns its own entrance (greet rise-in) and must not also reveal.
  assert.ok(!sectionTag('home').includes('data-reveal'), 'hero must not carry data-reveal (greet owns its entrance)');
  // The one genuine peer group — the three pricing engagements — staggers.
  // (App.tsx split step 12: the pricing section lives in PricingSection.tsx now.)
  assert.ok(pricingSection.includes('data-reveal-delay={i * 60}'), 'pricing engagements do not stagger at 60ms steps');
  assert.ok(pricingSection.includes('{c.engagements.map((e, i) => ('), 'pricing map does not expose the stagger index');
});

test('reveal coverage: legal + note-detail views reveal their content (refinement)', () => {
  // Legal view (privacy/terms): every paragraph reveals as you scroll
  // the document — the view chrome (back link, h1) stays instant, and
  // the h1 keeps its focus target visible on view switch.
  // (App.tsx split step 15: the legal view lives in LegalView.tsx now.)
  assert.ok(legalView.includes('.map((p) => <p key={p.slice(0, 24)} data-reveal="true">{p}</p>)'), 'legal paragraphs carry no data-reveal');
  // Note detail: the body and the comments block reveal; the h1 (the
  // view-transition target) and back link stay instant.
  // (App.tsx split step 15: the note-detail view lives in
  // PostDetailView.tsx now.)
  assert.ok(postDetail.includes('<p className="pre" data-reveal="true">{openPost.post.body}</p>'), 'note-detail body carries no data-reveal');
  assert.ok(postDetail.includes('<section data-reveal="true">'), 'note-detail comments section carries no data-reveal');
  // Exactly one bare comments section carries it (the note-detail view).
  assert.equal((postDetail.match(/<section data-reveal="true">/g) || []).length, 1, 'more than one bare section reveals');
});

// --- 5. OG re-composition ---

test('OG: PNG is really 1200x630, SVG re-composed for thumbnail legibility', () => {
  const pngPath = join(PUBLIC, 'brand/og-mascot.png');
  assert.ok(existsSync(pngPath), 'public/brand/og-mascot.png missing');
  const png = readFileSync(pngPath);
  assert.ok(png.length > 10000 && png.length < 150000, `og-mascot.png size ${png.length} is outside 10–150 KB`);
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'og-mascot.png is not a PNG');
  assert.equal(png.readUInt32BE(16), 1200, 'og-mascot.png width is not 1200');
  assert.equal(png.readUInt32BE(20), 630, 'og-mascot.png height is not 630');
  // Re-composition: tagline 120px (was 96px), mascot 260px (was 410px),
  // eyebrow dropped (less clutter).
  assert.ok(ogSvg.includes('font-size="120"'), 'OG tagline is not 120px');
  assert.ok(!ogSvg.includes('font-size="96"'), 'OG tagline is still the old 96px');
  assert.ok(ogSvg.includes('scale(1.3)'), 'OG mascot is not scaled to 260px (1.3×200)');
  assert.ok(!ogSvg.includes('scale(2.05)'), 'OG mascot is still the old 410px (2.05×200)');
  assert.ok(!ogSvg.includes('استوديو تقني مستقل'), 'OG still carries the dropped eyebrow line');
  assert.ok(ogSvg.includes('التقنية'), 'OG must carry the tagline');
  assert.ok(ogSvg.includes('Lenu · lenu.me'), 'OG must carry Lenu · lenu.me');
  assert.ok(ogSvg.includes('viewBox="0 0 1200 630"'), 'og-mascot.svg must be a 1200x630 canvas');
});

// --- 6. Lookup errors in عامية ---

test('lookup errors are عامية, same meaning, same facts', () => {
  const ar = copySrc.slice(copySrc.indexOf('lookupTitle: \'تابع طلبك\''), copySrc.indexOf('statusNew: \'وصلنا طلبك\''));
  const get = (key) => {
    const m = ar.match(new RegExp(`${key}: '((?:[^'\\\\]|\\\\.)*)'`));
    assert.ok(m, `Arabic copy key ${key} not found`);
    return m[1];
  };
  // The فصحى residue is gone.
  for (const fossil of ['لا يوجد طلب', 'تعذّر', 'حاول مرة أخرى', 'راجع صيغة', 'راجع البيانات', 'راسلنا']) {
    assert.ok(!ar.includes(fossil), `lookup Arabic still contains فصحى: ${fossil}`);
  }
  // The عامية replacements, with the same facts.
  assert.equal(get('lookupNotFound'), 'مفيش طلب مطابق للمرجع ورقم الموبايل دول — اتأكد من البيانات، أو كلّمنا على واتساب.');
  assert.equal(get('lookupFailed'), 'مقدرناش نجيب الحالة دلوقتي — حاول تاني، أو كلّمنا على واتساب.');
  assert.equal(get('lookupTimeout'), 'التحقق خد وقت أطول من اللازم — النت عندك ممكن يكون ضعيف. حاول تاني، أو كلّمنا على واتساب.');
  assert.equal(get('lookupFormat'), 'رقم الموبايل مش مظبوط — لازم يبقى رقم مصري 11 رقم، زي 01xxxxxxxxx.');
  // Facts preserved: the format string still names 11 digits + the example.
  assert.ok(get('lookupFormat').includes('11 رقم') && get('lookupFormat').includes('01xxxxxxxxx'), 'lookup format lost the 11-digit fact');
  // The three failure strings carry the WhatsApp escape hatch in the
  // words themselves; the format string does not name WhatsApp — the
  // link rendered beside it does (see the lookup form JSX), as before.
  for (const key of ['lookupNotFound', 'lookupFailed', 'lookupTimeout']) {
    assert.ok(get(key).includes('واتساب'), `${key} lost the WhatsApp escape hatch`);
  }
  // The English strings are untouched (same meaning, same facts).
  assert.ok(copySrc.includes("lookupNotFound: 'No enquiry matches that reference and phone number. Check the details, or message us on WhatsApp.'"), 'English lookupNotFound changed');
  assert.ok(copySrc.includes("lookupFailed: 'Could not check right now. Try again, or message us on WhatsApp.'"), 'English lookupFailed changed');
});

// --- 7. Fonts: instanced + subset, not the full-axis files ---
// R3 measured (fontTools 4.46.0): Arabic 165,960 → 120,120 B
// (instance wght 400–800, then pyftsubset to the CSS unicode ranges);
// Latin 35,820 → 26,800 B (instance wght 400–800). The bounds below are
// tripwires: restoring the full-axis files (100–900) breaks them, and
// the exact sizes are recorded in LOG_Q_R3_MOTION_MASCOT_OG.md.

test('fonts: shipped woff2 files are the instanced ones (size tripwire)', () => {
  const arSize = statSync(join(PUBLIC, 'fonts/noto-sans-arabic.woff2')).size;
  const latSize = statSync(join(PUBLIC, 'fonts/noto-sans.woff2')).size;
  assert.ok(arSize >= 100000 && arSize <= 140000, `Arabic woff2 is ${arSize} B — expected the instanced 400–800 file (~120 KB), not the full-axis 165,960 B file`);
  assert.ok(latSize >= 20000 && latSize <= 32000, `Latin woff2 is ${latSize} B — expected the instanced 400–800 file (~27 KB), not the full-axis 35,820 B file`);
  assert.ok(arSize + latSize < 160000, `combined fonts ${arSize + latSize} B exceed the instanced budget (was 201,780 B full-axis)`);
});
