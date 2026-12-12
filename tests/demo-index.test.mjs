import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Slice 6 — demo index as proof (DESIGN.md §7 slice 6). The demos section
// is a typographic index, not a card grid; the clinic demo is a featured
// framed preview that links INTO the real demo. The clinic demo is a static
// page that reads no hash or query (its view switching is click-only), so
// no deep link into its booking step exists — the featured entry must
// describe the real booking steps and link to the real demo, never rebuild
// the wizard on the marketing site.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const DEMOS_DIR = join(ROOT, 'apps/marketing/public/demos');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const demosSection = readFileSync(join(SRC, 'components/DemosSection.tsx'), 'utf8');
const demoFlip = readFileSync(join(SRC, 'lib/useDemoFlip.ts'), 'utf8');
const data = readFileSync(join(SRC, 'lib/data.ts'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');

// The sector-priority order (task brief, DESIGN.md §4.1.4): Sohag sectors
// first — clinics, labs, pharmacies, restaurants, hotels, wedding halls,
// travel, furniture, retail, gyms, cars, real estate, education, printing,
// car rental.
const EXPECTED_SLUGS = [
  'clinic-booking', 'lab-booking', 'pharmacy-inventory', 'restaurant-ordering',
  'hotel-direct-booking', 'wedding-hall-booking', 'travel-booking',
  'furniture-catalogue', 'retail-hyper-catalogue', 'gym-membership',
  'automotive-inventory', 'real-estate-lead-crm', 'education-enrolment',
  'printing-advertising', 'car-rental-booking',
];

function demosArraySource() {
  const m = data.match(/const demos[^=]*=\s*\[([\s\S]*?)\n\];/);
  assert.ok(m, 'demos array not found in lib/data.ts');
  return m[1];
}

test('all 15 demos are listed, in sector-priority order, and each target exists', () => {
  const slugs = [...demosArraySource().matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(slugs, EXPECTED_SLUGS);
  for (const s of EXPECTED_SLUGS) {
    assert.ok(readdirSync(DEMOS_DIR).includes(s), `demo directory missing: ${s}`);
    assert.ok(readFileSync(join(DEMOS_DIR, s, 'index.html'), 'utf8').length > 0, `demo is empty: ${s}`);
  }
});

// (App.tsx split step 9: the demos section lives in
// components/DemosSection.tsx now — the markup assertions below read it.)
test('every demo links at its existing /demos/<slug>/ URL', () => {
  assert.ok(demosSection.includes("'/demos/' + d.slug + '/'"), 'index rows must link /demos/<slug>/');
  assert.ok(demosSection.includes('"/demos/clinic-booking/"'), 'featured clinic entry must link the real clinic demo');
  // No fake deep link: the demo reads no hash/query, so an anchor or query
  // would promise a landing the demo cannot honour.
  assert.ok(!demosSection.includes('/demos/clinic-booking/#'), 'no anchor deep link into the clinic demo');
  assert.ok(!demosSection.includes('/demos/clinic-booking/?'), 'no query deep link into the clinic demo');
});

test('featured clinic entry is a framed preview, not a rebuilt wizard', () => {
  // The demo's own internals must not be duplicated into the marketing page.
  for (const s of ['patient-form', 'step-panel', 'svc-opts', 'in-name', 'slot-grid', 'doc-opts']) {
    assert.ok(!demosSection.includes(s), `DemosSection.tsx rebuilds demo internals: ${s}`);
  }
  // The featured entry says plainly that it opens the real demo.
  assert.ok(copySrc.includes('ده بيفتح الديمو الحقيقي في صفحته — مش نسخة منه هنا.'), 'Arabic featured honesty note missing');
  assert.ok(copySrc.includes('This opens the real demo on its own page — not a copy of it here.'), 'English featured honesty note missing');
});

test('the card-grid pattern is gone from source and CSS', () => {
  assert.ok(!demosSection.includes('demo-grid') && !demosSection.includes('demo-card'), 'card-grid markup remains in DemosSection.tsx');
  assert.ok(!css.includes('.demo-grid') && !css.includes('.demo-card'), 'card-grid rules remain in the marketing CSS');
});

test('every demo entry carries the honesty label', () => {
  assert.ok(copySrc.includes('تصور مستقل · بيانات تجريبية'), 'Arabic honesty label missing');
  assert.ok(copySrc.includes('Independent concept · sample data'), 'English honesty label missing');
  // Rendered twice: once on the featured entry, once on every index row.
  assert.equal(demosSection.split('{c.demoLabel}').length - 1, 2, 'honesty label must render on the featured entry and on the index rows');
});

test('FLIP row expansion is present, transform-only, interruptible, reduced-motion safe', () => {
  // The FLIP logic (measure + WAAPI + cancel) lives in lib/useDemoFlip;
  // the row markup (expanded state + detail region) lives in
  // DemosSection.tsx.
  assert.ok(app.includes('useDemoFlip(reducedMotion)'), 'FLIP must be gated on the reduced-motion hook');
  assert.ok(demoFlip.includes('.animate('), 'FLIP must play via WAAPI');
  assert.ok(demoFlip.includes('translateY('), 'FLIP must be transform-only');
  assert.ok(demoFlip.includes('getBoundingClientRect'), 'FLIP must measure first/last positions');
  assert.ok(demoFlip.includes('.cancel()'), 'FLIP must cancel a running animation before re-measuring (interruptible)');
  assert.ok(demosSection.includes('aria-expanded'), 'rows must expose their expanded state');
  assert.ok(demosSection.includes('aria-controls'), 'rows must point at their detail region');
});

test('demos section: mounted from its component (App.tsx split step 9)', () => {
  // Wiring pin (App.tsx split step 9): App.tsx mounts the extracted
  // demos section with copy + language + the open-row state, and the
  // section markup lives in the component now. The FLIP logic lives in
  // lib/useDemoFlip (toggleDemo + the layout effect).
  assert.ok(app.includes('<DemosSection c={c} lang={lang} openDemo={openDemo} onToggleDemo={toggleDemo} demoListRef={demoListRef} />'), 'App.tsx does not mount DemosSection with copy + language + open-row state');
  assert.ok(!app.includes('<section id="demos"'), 'the demos section markup remains in App.tsx');
  assert.ok(demosSection.includes('<section id="demos"'), 'the demos section must exist in DemosSection.tsx');
  assert.ok(demoFlip.includes('function toggleDemo(slug: string)'), 'the FLIP toggle must live in lib/useDemoFlip');
  assert.ok(demoFlip.includes('}, [openDemo, reducedMotion]);'), 'the FLIP layout effect must live in lib/useDemoFlip');
  assert.ok(!app.includes('function toggleDemo'), 'the FLIP toggle remains in App.tsx');
});

test('no invented numbers in the new demo copy', () => {
  // The only digit runs allowed in the demos data are the demos' own step
  // counts — 5 for the clinic booking wizard, 4 for education enrolment
  // and car rental. Cross-checked against the demos themselves below.
  const digits = [...demosArraySource().matchAll(/\d+/g)].map((m) => m[0]);
  assert.deepEqual([...new Set(digits)].sort(), ['4', '5']);
  const clinic = readFileSync(join(DEMOS_DIR, 'clinic-booking/index.html'), 'utf8');
  assert.equal((clinic.match(/data-dot="/g) || []).length, 5, 'clinic demo must have 5 booking steps');
  assert.ok(readFileSync(join(DEMOS_DIR, 'education-enrolment/index.html'), 'utf8').includes('٤ خطوات'), 'education demo must state 4 steps');
  assert.ok(readFileSync(join(DEMOS_DIR, 'car-rental-booking/index.html'), 'utf8').includes('٤ خطوات'), 'car rental demo must state 4 steps');
  // The featured line repeats the clinic's real 5 steps, in both languages.
  const featured = [...copySrc.matchAll(/featuredLine:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(featured.flatMap((s) => [...s.matchAll(/\d+/g)].map((m) => m[0])), ['5', '5']);
  // The intro's 15 is the real count of demos (Arabic uses Western digits
  // per the copy rules; English spells it out).
  const intros = [...copySrc.matchAll(/demosIntro:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(intros.flatMap((s) => [...s.matchAll(/\d+/g)].map((m) => m[0])), ['15']);
});
