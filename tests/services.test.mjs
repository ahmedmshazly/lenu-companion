import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Slice 7 — services as sector thinking (DESIGN.md §7 slice 7, §4.1.5,
// §5.3; RESEARCH_DESIGN synthesis principles 2 and 7). The 4-equal-card
// grid is deleted as a pattern; one dominant service (Operations, 7/12)
// + a supporting cluster of three, each job-named in عامية with a sector
// example and "what you get", an original SVG illustration drawn in code,
// and a real link to a demo and to the case note that proves it. No
// service is a dead end.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const DEMOS_DIR = join(ROOT, 'apps/marketing/public/demos');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const servicesSection = readFileSync(join(SRC, 'components/ServicesSection.tsx'), 'utf8');
const data = readFileSync(join(SRC, 'lib/data.ts'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const serviceArtSrc = readFileSync(join(SRC, 'components/ServiceArt.tsx'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');

function servicesArraySource() {
  const m = data.match(/const services:\s*Service\[\]\s*=\s*\[([\s\S]*?)\n\];/);
  assert.ok(m, 'services array not found in lib/data.ts');
  return m[1];
}

// Order is the composition: Operations first (dominant), then the cluster.
const EXPECTED = [
  { id: 'operations', demo: 'clinic-booking', caseNote: 'work-nasersalem' },
  { id: 'presence', demo: 'hotel-direct-booking', caseNote: 'work-hcjohn' },
  { id: 'data', demo: 'retail-hyper-catalogue', caseNote: 'work-niadelta' },
  { id: 'automation', demo: 'lab-booking', caseNote: 'work-dealeriq' },
];

test('four services, Operations dominant first, each with a demo and a case note', () => {
  const src = servicesArraySource();
  const ids = [...src.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, EXPECTED.map((s) => s.id));
  for (const s of EXPECTED) {
    assert.ok(src.includes(`demo: '${s.demo}'`), `${s.id} must name its demo slug`);
    assert.ok(src.includes(`caseNote: '${s.caseNote}'`), `${s.id} must name its case-note anchor`);
    assert.ok(readdirSync(DEMOS_DIR).includes(s.demo), `demo directory missing: ${s.demo}`);
    // The case-note anchor exists in the case-notes data (lib/data.ts):
    // the work section renders it from n.id.
    assert.ok(data.includes(`id: '${s.caseNote}'`), `case-note anchor missing from lib/data.ts: ${s.caseNote}`);
  }
  // Both languages present for every service: name, job, get, example.
  const langBlocks = [...src.matchAll(/\b(ar|en):\s*\{/g)].map((m) => m[1]);
  assert.deepEqual(langBlocks, ['ar', 'en', 'ar', 'en', 'ar', 'en', 'ar', 'en']);
  for (const field of ['name:', 'job:', 'get:', 'example:']) {
    assert.equal((src.match(new RegExp(`\\b${field}`, 'g')) || []).length, 8, `every service needs ${field} in both languages`);
  }
});

test('every service links to its demo and its case note; the dominant also links the demo gallery', () => {
  assert.ok(servicesSection.includes("'/demos/' + dominantService.demo + '/'"), 'dominant service must link its demo');
  assert.ok(servicesSection.includes("'/demos/' + s.demo + '/'"), 'cluster services must link their demo');
  assert.ok(servicesSection.includes("'#' + dominantService.caseNote"), 'dominant service must link its case note');
  assert.ok(servicesSection.includes("'#' + s.caseNote"), 'cluster services must link their case note');
  assert.ok(servicesSection.includes('href="#demos"'), 'dominant service must link the demo gallery');
  // The demo links are real: the slugs named in the services data are the
  // ones rendered, and each target demo exists (asserted above).
  assert.ok(servicesSection.includes('className="service-links"'), 'service links must render as real anchors');
});

test('services section lives in components/ServicesSection.tsx and App.tsx mounts it', () => {
  assert.ok(app.includes('<ServicesSection c={c} lang={lang} dominantService={dominantService} clusterServices={clusterServices} whatsapp={whatsapp} />'), 'App.tsx must mount ServicesSection with copy, language, both service lists and the WhatsApp URL');
  assert.ok(!app.includes('id="services"'), 'services section markup must not remain in App.tsx');
  assert.ok(!app.includes('service-dominant'), 'dominant service markup must not remain in App.tsx');
  assert.ok(!app.includes('services-close'), 'services closing line must not remain in App.tsx');
});

test('the 4-equal-card grid and its dead-end arrows are gone', () => {
  assert.ok(!app.includes('className="services"'), 'old .services grid markup remains in App.tsx');
  assert.ok(!app.includes('className="number"'), 'old service numbers remain in App.tsx');
  assert.ok(!app.includes('className="arrow"'), 'dead-end arrow remains in App.tsx');
  assert.ok(!app.includes('c.services.map'), 'old services tuple rendering remains in App.tsx');
  assert.ok(!app.includes('c.headline') && !app.includes('c.intro'), 'old services heading copy remains in App.tsx');
  // `.services` as a bare class selector (not followed by a word char or
  // hyphen, so .services-eyebrow etc. do not trip it) must be gone.
  assert.ok(!/\.services(?![\w-])/.test(css), 'old .services grid rules remain in the marketing CSS');
  assert.ok(!css.includes('.number{') && !css.includes('.arrow{'), 'old .number/.arrow rules remain in the marketing CSS');
  assert.ok(!css.includes('.section-head'), 'old .section-head rule remains in the marketing CSS');
});

test('asymmetric editorial composition: dominant 7/12, cluster 4/12, hairlines, one column on phone', () => {
  assert.ok(css.includes('.services-layout{display:grid;grid-template-columns:repeat(12,1fr)'), 'services layout must be a 12-column grid');
  assert.ok(css.includes('.service-dominant{grid-column:1/8'), 'dominant service must span 7/12');
  assert.ok(css.includes('.services-cluster{grid-column:9/13'), 'cluster must span 4/12, offset by one quiet column');
  assert.ok(!css.includes('.services-layout{display:grid;grid-template-columns:repeat(4,1fr)'), 'no 4-equal-column services grid');
  assert.ok(css.includes('.service-dominant{grid-column:1/8;border-top:1px solid var(--color-line)'), 'dominant must be separated by a hairline rule, not a card border');
  assert.ok(css.includes('.service-cluster-item{') && css.includes('border-top:1px solid var(--color-line)'), 'cluster items must be separated by hairline rules');
  assert.ok(css.includes('.services-layout{grid-template-columns:1fr}'), 'services layout must collapse to one column at 880px');
});

test('one original SVG illustration per service, drawn in code, one coral accent each', () => {
  const files = {
    operations: 'Operations.tsx',
    presence: 'Presence.tsx',
    data: 'Data.tsx',
    automation: 'Automation.tsx',
  };
  for (const [id, file] of Object.entries(files)) {
    const p = join(SRC, 'components/illustrations', file);
    assert.ok(existsSync(p), `illustration missing: ${file}`);
    const svg = readFileSync(p, 'utf8');
    assert.ok(svg.includes('<svg'), `${file} must contain an SVG`);
    assert.ok(!svg.includes('<img') && !svg.includes('.png'), `${file} must not reuse a PNG or an <img>`);
    assert.ok(svg.includes('aria-hidden'), `${file} must be decorative (aria-hidden)`);
    assert.equal((svg.match(/#e75a3d/gi) || []).length, 1, `${file} must have exactly one coral accent`);
  }
  assert.ok(serviceArtSrc.includes("illustrations/Operations") && serviceArtSrc.includes("illustrations/Presence") && serviceArtSrc.includes("illustrations/Data") && serviceArtSrc.includes("illustrations/Automation"), 'all four illustrations must be imported in ServiceArt');
  assert.ok(servicesSection.includes('<ServiceArt id={'), 'illustrations must render per service');
});

test('job-named عامية copy: real sector situations, no invented numbers, no origin claim', () => {
  const src = servicesArraySource();
  // The four real sector situations from the brief (DESIGN.md §5.3, §2.5).
  assert.ok(src.includes('أجندتها على ورق'), 'operations must name the clinic diary');
  assert.ok(src.includes('مخزونه في دفتر'), 'operations must name the shop stock in a paper register');
  assert.ok(src.includes('من غير مكالمة تليفون'), 'automation must name lab results by phone');
  assert.ok(src.includes('من غير وسيط'), 'presence must name hotel direct booking');
  // No digits anywhere in the services data — nothing here is counted,
  // measured or priced, so no number may appear.
  assert.deepEqual([...src.matchAll(/\d+/g)].map((m) => m[0]), [], 'no digits allowed in services copy');
  // No city-origin claim about Ahmed anywhere in the services block.
  for (const s of ['from Sohag', 'from Asyut', 'من سوهاج', 'من أسيوط']) {
    assert.ok(!src.includes(s), `origin claim in services copy: ${s}`);
  }
  // The section's hard line (DESIGN.md §5.3) is present in both languages.
  assert.ok(copySrc.includes('مش عارف تبدأ منين؟ ابعت لنا على واتساب وهنقولك.'), 'Arabic closing line missing');
  assert.ok(copySrc.includes('Not sure where to start? Message us on WhatsApp and we will tell you.'), 'English closing line missing');
  // The closing line links to WhatsApp (it is the escape hatch, not a dead end).
  assert.ok(servicesSection.includes('<p className="services-close"><a href={whatsapp}>'), 'closing line must link to WhatsApp');
});
