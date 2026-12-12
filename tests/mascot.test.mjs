import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Mascot state machine (DESIGN.md §2.3, §7 slice 5) + AntennaMark section
// marker (DESIGN.md §2.4). Static source checks: the seven states must be
// reachable in code, each with a CSS rule; the reduced-motion path must
// render the still pose; the pain section must use the real marker, not
// the slice-3 coral-rule placeholder. Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const mascot = readFileSync(join(SRC, 'components/Mascot.tsx'), 'utf8');
const motion = readFileSync(join(SRC, 'motion.css'), 'utf8');
const componentsCss = readFileSync(join(SRC, 'components.css'), 'utf8');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const hero = readFileSync(join(SRC, 'components/HeroSection.tsx'), 'utf8');
const pain = readFileSync(join(SRC, 'components/PainSection.tsx'), 'utf8');
const hook = readFileSync(join(SRC, 'lib/useReducedMotion.ts'), 'utf8');
const heroHook = readFileSync(join(SRC, 'lib/useHeroMascot.ts'), 'utf8');
const enquiryHook = readFileSync(join(SRC, 'lib/useEnquiry.ts'), 'utf8');

const STATES = ['greet', 'follow', 'focus', 'delight', 'oops', 'sleepy', 'still'];

test('the state machine has all 7 states in the MascotState type', () => {
  const typeDecl = mascot.match(/export type MascotState = ([^;]+);/);
  assert.ok(typeDecl, 'MascotState type not found in Mascot.tsx');
  for (const s of STATES) {
    assert.ok(typeDecl[1].includes(`'${s}'`), `MascotState is missing '${s}'`);
  }
});

test('every state renders distinct eyes and mouth', () => {
  // eyesFor switches on focus / delight / oops / sleepy and defaults to
  // the open eyes for greet / follow / still.
  for (const s of ['focus', 'delight', 'oops', 'sleepy']) {
    assert.ok(mascot.includes(`case '${s}':`), `eyesFor has no case for '${s}'`);
  }
  const mouth = mascot.match(/const MOUTH[^;]+;/s);
  assert.ok(mouth, 'MOUTH record not found in Mascot.tsx');
  for (const s of STATES) {
    assert.ok(new RegExp(`\\b${s}:`).test(mouth[0]), `MOUTH has no entry for '${s}'`);
  }
});

test('every state has a CSS rule in motion.css', () => {
  for (const s of STATES) {
    assert.ok(
      new RegExp(`\\.msc-state-${s}(?![\\w-])`).test(motion),
      `motion.css has no rule for .msc-state-${s}`,
    );
  }
  // The tracking hook's class (added/removed by JS) must also be styled.
  assert.ok(/\.msc-tracking/.test(motion), 'motion.css has no rule for .msc-tracking');
});

test('reduced motion renders the still pose and never starts motion', () => {
  // The hook gates on the media query and listens for mid-session flips.
  assert.ok(
    hook.includes("matchMedia('(prefers-reduced-motion: reduce)')"),
    'useReducedMotion does not gate on prefers-reduced-motion: reduce',
  );
  assert.ok(hook.includes("addEventListener('change'"), 'useReducedMotion does not listen for changes');
  // The component forces still under reduced motion and gates both loops.
  assert.ok(mascot.includes('useReducedMotion()'), 'Mascot does not use useReducedMotion');
  assert.ok(mascot.includes("reduced ? 'still' : state"), 'Mascot does not force still under reduced motion');
  assert.ok(mascot.includes('const blinkActive =\n    !reduced'), 'blink loop is not gated on reduced motion');
  assert.ok(mascot.includes('const trackingActive = !reduced'), 'pupil-tracking loop is not gated on reduced motion');
  // The opt-in pattern: idle/one-shot mascot animation lives under
  // no-preference, and the existing kill-switch still stands.
  assert.ok(
    motion.includes('@media(prefers-reduced-motion:no-preference)'),
    'motion.css does not opt mascot motion in under no-preference',
  );
  assert.ok(
    /@media\(prefers-reduced-motion:reduce\)\{\s*\*,\*::before,\*::after\{animation:none!important;transition:none!important/.test(motion),
    'the reduced-motion kill-switch in motion.css is missing or changed',
  );
});

test('idle behaviour: randomised blink, eased + clamped pupil tracking', () => {
  // Blink loop randomised 2–6s (never metronomic), via WAAPI.
  assert.ok(mascot.includes('2000 + Math.random() * 4000'), 'blink loop is not randomised 2–6s');
  assert.ok(mascot.includes('.animate('), 'blink is not driven by the Web Animations API');
  // Pupil easing p += (t−p)*0.18, travel clamped ~10 SVG units.
  assert.ok(mascot.includes('* 0.18'), 'pupil easing factor 0.18 not found');
  assert.ok(mascot.includes('clamp((target.x - eyeX) / scale, -10, 10)'), 'pupil travel is not clamped to ±10 SVG units');
  // Antenna as lagging secondary motion: delayed sway in the CSS.
  assert.ok(motion.includes('animation:msc-sway 5.2s var(--ease-calm) .3s infinite'), 'antenna sway has no lag delay');
});

test('the pain section uses the real AntennaMark, not the coral-rule placeholder', () => {
  // (App.tsx split step 8: the pain section lives in
  // components/PainSection.tsx now — the marker assertions read that
  // file; App.tsx still imports AntennaMark for the breathing zones,
  // demos and services sections.)
  assert.ok(pain.includes("import AntennaMark from './illustrations/AntennaMark'"), 'PainSection.tsx does not import AntennaMark');
  assert.ok(pain.includes('<AntennaMark className="pain-mark" />'), 'pain section does not render <AntennaMark>');
  assert.ok(!pain.includes('<span className="pain-mark"'), 'slice-3 coral-rule placeholder still in PainSection.tsx');
  const painMark = componentsCss.match(/\.pain-mark\{[^}]*\}/);
  assert.ok(painMark, '.pain-mark rule not found in components.css');
  assert.ok(!painMark[0].includes('background'), '.pain-mark is still a coral background rule');
  assert.ok(!/#e75a3d/i.test(painMark[0]), '.pain-mark still references coral');
  const mark = componentsCss.match(/\.antenna-mark\{[^}]*\}/);
  assert.ok(mark, '.antenna-mark rule not found in components.css');
  assert.ok(mark[0].includes('width:24px'), '.antenna-mark is not ~24px');
  // The marker is the mascot's own antenna, translated to the origin.
  const antennaMark = readFileSync(join(SRC, 'components/illustrations/AntennaMark.tsx'), 'utf8');
  assert.ok(antennaMark.includes('translate(-48 -20)'), 'AntennaMark does not reuse the mascot antenna path');
  assert.ok(antennaMark.includes('M48 62V30Q48 20 58 20H91L75 38H67V62Z'), 'AntennaMark antenna path differs from the mascot');
});

test('the hero choreographs the mascot: greet → follow → sleepy (useHeroMascot hook)', () => {
  // Slice 4: the parent owns every transition and the idle timer; Mascot
  // only renders the state it is given. The old static
  // <Mascot state="greet" /> is gone — a static greet can never reach
  // follow or sleepy.
  // (App.tsx split step 14: App.tsx no longer renders Mascot itself —
  // the hero renders it in HeroSection.tsx and the enquiry in
  // ContactSection.tsx; App.tsx keeps the MascotState type for the
  // parent-owned hero + enquiry mascot states.)
  assert.ok(enquiryHook.includes("import { type MascotState } from '../components/Mascot'"), 'lib/useEnquiry does not import the MascotState type');
  assert.ok(app.includes('const heroMascot = useHeroMascot();'), 'App.tsx does not use the hero mascot hook');
  assert.ok(heroHook.includes("useState<MascotState>('greet')"), 'hero does not start the mascot in greet');
  // (App.tsx split step 8: the hero JSX lives in
  // components/HeroSection.tsx; the choreography moved to
  // lib/useHeroMascot.ts in the hook extraction — assertions read it.)
  assert.ok(hero.includes('<Mascot state={heroMascot} />'), 'hero does not pass the parent-owned state to Mascot');
  assert.ok(!hero.includes('<Mascot state="greet" />'), 'hero still renders a static greet mascot');
  // Entrance: follow takes over once the 420ms rise-in lands.
  assert.ok(heroHook.includes("setHeroMascot('follow')"), 'hero never switches the mascot to follow after the entrance');
  // Idle: ~25–30s without input → sleepy (DESIGN.md §2.3); any input
  // wakes it back to follow and re-arms the timer.
  assert.ok(heroHook.includes("setHeroMascot('sleepy')"), 'hero never switches the mascot to sleepy after idle');
  assert.ok(heroHook.includes('28000'), 'hero idle timer is not ~25–30s (28000ms)');
  assert.ok(heroHook.includes("s === 'sleepy' ? 'follow' : s"), 'hero does not wake the mascot back to follow on input');
});

test('no coral text colour is introduced by the mascot CSS', () => {
  // Strip comments first, like the guard test does: the slice-3 comment
  // block mentions "`color:` use of coral" in prose, which is not a rule.
  const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
  const css = stripComments(motion) + '\n' + stripComments(componentsCss);
  assert.doesNotMatch(css, /(?<![-\w])color\s*:\s*[^;{}]*?(#e75a3d|coral)/i, 'mascot CSS uses coral as a text colour');
});
