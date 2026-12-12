import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Slice 12.5 — IA reorder (DESIGN.md §4.1): the homepage sections in the
// home view must appear in the design's order — hero, breathing zone, the
// loss named, demos (before services), services, work, second breathing
// zone (ownership), process (after work), pricing, notes, FAQ, founder,
// contact — and every nav anchor must resolve to a section that exists.
// Static source checks. Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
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
const contactSection = readFileSync(join(SRC, 'components/ContactSection.tsx'), 'utf8');
const breathingZone = readFileSync(join(SRC, 'components/BreathingZone.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const navSrc = readFileSync(join(SRC, 'lib/navigation.ts'), 'utf8');

// The home view starts at the bare <main id="main" tabIndex={-1}> (the
// legal and post views use <main className="wrap legal" id="main"> above
// it; tabIndex={-1} makes the main a focusable skip-link target, slice 14).
const homeMain = app.indexOf('<main id="main"');
assert.ok(homeMain > 0, 'home <main> not found');
// (App.tsx split step 7: the FAQ + founder sections live in their
// components now — expand the mounts so the order + anchor checks still
// see the sections in page order. App.tsx split step 8: same for the
// hero + pain sections. App.tsx split step 9: same for the demos section.
// App.tsx split step 10: same for the services section.
// App.tsx split step 11: same for the work + process sections.
// App.tsx split step 12: same for the pricing section.
  // App.tsx split step 13: same for the notes section.
  // App.tsx split step 14: same for the contact section.)
const home = app.slice(homeMain)
  .replace('<HeroSection c={c} heroMascot={heroMascot} whatsapp={whatsapp} />', hero)
  .replace('<PainSection c={c} />', pain)
  .replace('<DemosSection c={c} lang={lang} openDemo={openDemo} onToggleDemo={toggleDemo} demoListRef={demoListRef} />', demos)
  .replace('<ServicesSection c={c} lang={lang} dominantService={dominantService} clusterServices={clusterServices} whatsapp={whatsapp} />', services)
  .replace('<WorkSection c={c} lang={lang} openCase={openCase} onToggleCase={toggleCase} />', workSection)
  .replace('<ProcessSection c={c} />', processSection)
  .replace('<PricingSection c={c} lang={lang} />', pricingSection)
  .replace('<NotesSection c={c} lang={lang} posts={posts} postsFailed={postsFailed} postDetailLoading={postDetailLoading} postDetailFailed={postDetailFailed} vtSlug={vtSlug} whatsapp={whatsapp} whatsappNumber={whatsappNumber} onOpenPostDetail={openPostDetail} />', notesSection)
  .replace('<FaqSection c={c} whatsapp={whatsapp} />', faq)
  .replace('<FounderSection c={c} onOpenKigaliFaq={openKigaliFaq} />', founder)
  .replace('<BreathingZone line={c.breathingZone2} />', breathingZone)
  .replace('<ContactSection c={c} lang={lang} whatsapp={whatsapp} whatsappNumber={whatsappNumber} email={email} emailHref={emailHref} link={link} enquiry={enquiry} enquiryErrors={enquiryErrors} enquiryFocus={enquiryFocus} enquiryMascotState={enquiryMascotState} enquirySuccessRef={enquirySuccessRef} lookup={lookup} onEnquiryFocus={handleEnquiryFocus} onEnquiryBlur={handleEnquiryBlur} onBlurEnquiryField={blurEnquiryField} onClearEnquiryFieldError={clearEnquiryFieldError} onSubmitEnquiry={submitEnquiry} onSubmitLookup={submitLookup} />', contactSection);

const EXPECTED_ORDER = [
  'home', 'pain', 'demos', 'services', 'work', 'process',
  'pricing', 'notes', 'faq', 'founder', 'contact',
];

test('homepage sections are in the DESIGN §4.1 order', () => {
  const positions = EXPECTED_ORDER.map((id) => {
    const p = home.indexOf(`<section id="${id}"`);
    assert.ok(p > 0, `section #${id} not found in the home view`);
    return p;
  });
  assert.deepEqual(
    positions,
    [...positions].sort((a, b) => a - b),
    `sections out of order: ${EXPECTED_ORDER.join(' → ')}`,
  );
});

test('the second breathing zone sits between work and process', () => {
  const workEnd = home.indexOf('</section>', home.indexOf('<section id="work"'));
  const zone = home.indexOf('className="breathing-zone wrap"', workEnd);
  const process = home.indexOf('<section id="process"');
  assert.ok(workEnd > 0 && zone > 0 && process > 0, 'work, second breathing zone or process not found');
  assert.ok(workEnd < zone, 'second breathing zone is not after the work section');
  assert.ok(zone < process, 'second breathing zone is not before the process section');
  assert.ok(app.includes('<BreathingZone line={c.breathingZone2} />'), 'second breathing zone does not render the ownership line');
  assert.ok(breathingZone.includes('<p className="breathing-line">{line}</p>'), 'BreathingZone does not render its line');
  assert.ok(home.slice(zone, process).includes('<AntennaMark className="breathing-mark" />'), 'second breathing zone has no antenna divider mark');
});

test('every nav anchor resolves to a section that exists', () => {
  // The nav is built from the sectionIds array paired with c.nav labels;
  // each entry must have a matching <section id="..."> in the home view.
  const m = navSrc.match(/const sectionIds = \[([^\]]*)\]/);
  assert.ok(m, 'sectionIds array not found');
  const ids = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  assert.ok(ids.length > 0, 'sectionIds is empty');
  for (const id of ids) {
    assert.ok(home.includes(`<section id="${id}"`), `nav anchor #${id} has no matching section`);
  }
  // Every in-page #anchor link inside the home <main> must also resolve:
  // either a section id, a heading id, or a details id. (The footer's
  // #privacy / #terms links are view switches handled by the legal state,
  // not DOM ids, so they are out of scope for this check.)
  const homeMainText = home.slice(0, home.indexOf('</main>'));
  const anchors = [...homeMainText.matchAll(/href="#([^"'\s]+)"/g)].map((x) => x[1]);
  const known = new Set([...homeMainText.matchAll(/ id="([^"]+)"/g)].map((x) => x[1]));
  // The one id set by a conditional expression (faq-kigali) is collected
  // literally — a general id={...} regex over-matches across lines.
  if (homeMainText.includes("id={i === 2 ? 'faq-kigali' : undefined}")) known.add('faq-kigali');
  known.add('main');
  for (const a of new Set(anchors)) {
    assert.ok(known.has(a), `anchor #${a} has no matching id in the home view`);
  }
});

// --- Numeral / origin audit over the new ownership line (same rules as
// the hero audit: no invented numbers, no city-origin claim about Ahmed) ---
function copyValues(key) {
  const re = new RegExp(`^\\s*${key}:\\s*'((?:[^'\\\\]|\\\\.)*)',`, 'gm');
  const out = [...copySrc.matchAll(re)].map((m) => m[1].replace(/\\'/g, "'"));
  assert.ok(out.length === 2, `copy key '${key}' should appear once per language, found ${out.length}`);
  return out;
}

test('the ownership breathing-zone line has no numbers and no origin claim', () => {
  for (const v of copyValues('breathingZone2')) {
    assert.doesNotMatch(v, /[0-9٠-٩]/, `breathingZone2 contains a number: ${v}`);
    assert.ok(!v.includes('من سوهاج') && !v.includes('من أسيوط'), `breathingZone2 makes an origin claim: ${v}`);
    assert.ok(!/from Sohag/i.test(v) && !/from Asyut/i.test(v), `breathingZone2 makes an origin claim: ${v}`);
  }
});
