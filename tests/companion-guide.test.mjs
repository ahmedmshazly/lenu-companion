import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Companion guide, rewritten (DESIGN.md §7 slice 15, §2.3, §4.2): the
// guide must say something the page does not already say, in every
// section — no nav restatement, no stale process/enquiry copy, no
// restated prices — and it must use the shared mascot state machine
// (slice 5) instead of its own Character. Static source checks.
// Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const guide = readFileSync(join(SRC, 'CompanionGuide.tsx'), 'utf8');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const companionCss = readFileSync(join(SRC, 'companion.css'), 'utf8');

const CONTEXTS = ['home', 'demos', 'services', 'work', 'process', 'pricing', 'notes', 'faq', 'founder', 'contact', 'legal'];
const SCROLL_CONTEXTS = ['home', 'demos', 'services', 'work', 'process', 'pricing', 'notes', 'faq', 'founder', 'contact'];

// Single-quoted copy values, with \' escapes unescaped. Bodies may
// also be template literals (Phase Q R2: the process + contact bodies
// interpolate the reply-promise token) — those are resolved against the
// token file so the content assertions below see the rendered wording.
const tokenSrc = readFileSync(join(SRC, 'lib/replyPromise.ts'), 'utf8');
const tokenAr = /ar: '([^']+)'/.exec(tokenSrc)?.[1];
const tokenEn = /en: '([^']+)'/.exec(tokenSrc)?.[1];
assert.ok(tokenAr && tokenEn, 'reply-promise token not found in lib/replyPromise.ts');
function resolveToken(s) {
  return s.replaceAll('${REPLY_PROMISE.ar}', tokenAr).replaceAll('${REPLY_PROMISE.en}', tokenEn);
}
function quoted(re, src) {
  return [...src.matchAll(re)].map((m) => resolveToken(m[1].replace(/\\'/g, "'")));
}
function bodiesOf(src) {
  return [...src.matchAll(/body:(?:'((?:[^'\\]|\\.)*)'|`([\s\S]*?)`)/g)]
    .map((m) => resolveToken((m[1] ?? m[2]).replace(/\\'/g, "'")));
}
const titles = quoted(/title:'((?:[^'\\]|\\.)*)'/g, guide);
const bodies = bodiesOf(guide);
const optionLabels = quoted(/label:'((?:[^'\\]|\\.)*)'/g, guide);
const waTexts = quoted(/text:'((?:[^'\\]|\\.)*)'/g, guide);
const guideStrings = [...titles, ...bodies, ...optionLabels, ...waTexts];

test('the stale guide copy is gone', () => {
  // The old 4-step process and "Discuss your project" (slices 8/9 made
  // both wrong), the nav restated as options, and the portal copy for an
  // app this guide is never rendered in. Checked against the copy
  // strings (titles/bodies/labels/drafts), not the file text — the header
  // comment quotes the deleted phrases as a deletion record, and the
  // build strips comments.
  for (const stale of [
    'Discuss your project', 'Discuss a project', 'ناقش مشروعك',
    'We understand your needs, show a practical concept',
    'نفهم احتياجك، نعرض تصوراً عملياً',
    'Find the right service', 'Understand pricing',
    'اختار الخدمة المناسبة', 'اعرف الأسعار',
    'How we work', 'طريقة العمل',
    'See price ranges', 'تقديرات الأسعار',
    'Request a scoped quote', 'اطلب عرض سعر',
    'Common questions', 'الأسئلة الشائعة',
    'Open client workspace', 'افتح مساحة العملاء',
    'View projects', 'Open support',
  ]) {
    for (const s of guideStrings) {
      assert.ok(!s.includes(stale), `stale guide copy still present: ${stale}`);
    }
  }
  assert.ok(!guide.includes("target:'portal'"), 'guide still has portal options');
  assert.ok(!guide.includes('portalUrl'), 'guide still takes portalUrl');
  assert.ok(!app.includes('portalUrl={link}'), 'App.tsx still passes portalUrl to the guide');
  for (const dead of ['workspace', 'auth', 'leads', 'projects', 'quotes', 'invoices', 'tasks', 'messages']) {
    assert.ok(!guide.includes(`${dead}:{title:`), `dead portal context still in the guide: ${dead}`);
  }
});

test('every marketing section has a guide entry, in both languages', () => {
  assert.equal(titles.length, CONTEXTS.length * 2, `expected ${CONTEXTS.length * 2} guide titles, found ${titles.length}`);
  assert.equal(bodies.length, CONTEXTS.length * 2, `expected ${CONTEXTS.length * 2} guide bodies, found ${bodies.length}`);
  for (const ctx of CONTEXTS) {
    const hits = [...guide.matchAll(new RegExp(`${ctx}:\\{title:`, 'g'))];
    assert.equal(hits.length, 2, `context '${ctx}' should have one entry per language, found ${hits.length}`);
  }
  // The scroll observer tracks the sections in page order (DESIGN.md
  // §4.1): home, demos, services, work, process, pricing, notes, faq,
  // founder, contact. Pain falls back to home; legal is set by context.
  const ids = guide.match(/const ids:Context\[\]=\[([^\]]+)\]/);
  assert.ok(ids, 'observe scan list not found');
  for (const ctx of SCROLL_CONTEXTS) {
    assert.ok(ids[1].includes(`'${ctx}'`), `observe scan does not track '${ctx}'`);
  }
  assert.ok(ids[1].indexOf("'demos'") < ids[1].indexOf("'services'"), 'observe scan is not in page order (demos before services)');
  assert.ok(ids[1].indexOf("'faq'") < ids[1].indexOf("'founder'"), 'observe scan is not in page order (faq before founder)');
});

test('the guide says something the page does not already say', () => {
  // No guide title or body appears verbatim anywhere in the page copy —
  // the acceptance test for slice 15 (DESIGN.md §7, §8 risk 10). The page
  // copy lives in lib/copy.ts now, so the check runs against App.tsx plus
  // the copy source. Option labels are actions, not content, and may reuse
  // the page's verb-first CTA wording; they are checked against the nav
  // instead, below.
  const page = app + copySrc;
  for (const s of [...titles, ...bodies]) {
    assert.ok(!page.includes(s), `guide content duplicates page copy verbatim: ${s.slice(0, 60)}…`);
  }
  // No option is a nav item restated: the five nav labels (both
  // languages) must not appear as option labels.
  const navs = [...copySrc.matchAll(/nav: \[([^\]]+)\]/g)].flatMap((m) =>
    [...m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((x) => x[1]),
  );
  assert.ok(navs.length >= 10, 'nav labels not found in App.tsx');
  for (const label of optionLabels) {
    assert.ok(!navs.includes(label), `guide option restates a nav item: ${label}`);
  }
  // The guide's distinctive lines are the ones the design asked for:
  // a checklist to take to any studio, how to read a demo, what to have
  // ready, how to read a case note, the next steps after sending, how to
  // compare prices, mentioning a note, the founder as one person.
  const all = [...titles, ...bodies].join(' ');
  for (const distinctive of [
    'three questions', '3 أسئلة', // home: checklist for any studio
    'first call is about', 'أول مكالمة', // demos: how to read a demo
    'Have three things ready', 'جهّز 3 حاجات', // services: what to have ready
    'Read the boundary', 'اقرأ الحد', // work: how to read a case note
    'What happens after you send', 'إيه اللي بيحصل', // process: the next steps
    'Compare the prices', 'قارن الأسعار', // pricing: how to compare
    'mention it on WhatsApp', 'قولنا عليها على واتساب', // notes
    'The person who replies is the person who builds', 'اللي بيرد هو اللي بيبني', // founder
    'What does "indicative" mean', '«استرشادية» يعني إيه', // legal: plain words
  ]) {
    assert.ok(all.includes(distinctive), `guide is missing its distinctive line: ${distinctive}`);
  }
});

test('guide copy matches the current process, enquiry and pricing', () => {
  // Contact: the real 4-field enquiry, the real reply promise, the
  // reference number, the WhatsApp escape hatch — as the page has them
  // today (slice 9). The reply promise must agree with App.tsx, not
  // with the design's unshipped same-day wording (see the slice log).
  for (const body of bodies) {
    if (body.includes('four things only') || body.includes('4 حاجات بس')) {
      assert.ok(body.includes('within 2 working days') || body.includes('خلال يومي عمل'), 'contact body does not state the real reply promise');
      assert.ok(body.includes('reference number') || body.includes('رقم طلبك'), 'contact body does not mention the reference number');
      assert.ok(body.includes('WhatsApp') || body.includes('واتساب'), 'contact body has no WhatsApp escape hatch');
    }
  }
  // Phase Q R2 — the reply promise is the one shared token: the guide
  // imports it and interpolates it in the process + contact bodies, and
  // the literal wording lives in the token file, not in the guide.
  assert.ok(guide.includes("import {REPLY_PROMISE} from './lib/replyPromise'"), 'guide does not import the reply-promise token');
  assert.ok(guide.includes('${REPLY_PROMISE.en}'), 'guide does not interpolate the English promise');
  assert.ok(guide.includes('${REPLY_PROMISE.ar}'), 'guide does not interpolate the Arabic promise');
  assert.ok(!guide.includes('within 2 working days'), 'the English promise is restated outside the token (guide)');
  assert.ok(!guide.includes('خلال يومي عمل'), 'the Arabic promise is restated outside the token (guide)');
  assert.ok(copySrc.includes('import { REPLY_PROMISE }'), 'lib/copy.ts does not import the reply-promise token — the guide may be stale');
  // Process: the next steps in order — reply, first call, demo, written
  // quote before any payment. No 4-step diagram, no step numbers.
  const processBodies = bodies.filter((b) => b.includes('agree a first call') || b.includes('ونتفق على مكالمة'));
  assert.equal(processBodies.length, 2, 'expected one process body per language');
  for (const b of processBodies) {
    assert.ok(b.includes('written quote') || b.includes('عرض سعر مكتوب'), 'process body does not name the written quote');
    assert.ok(b.includes('demo') || b.includes('ديمو'), 'process body does not name the demo step');
    assert.ok(!/step [0-9]|خطوة [0-9]/.test(b), 'process body numbers steps like the deleted diagram');
  }
  // Pricing: the comparison checklist (tax? exclusions? care optional?)
  // and the indicative label — and no figures at all, so nothing can
  // drift from the pricing section.
  const pricingBodies = bodies.filter((b) => b.includes('indicative') || b.includes('استرشادية'));
  assert.ok(pricingBodies.length >= 2, 'no pricing body states the indicative label');
  for (const b of pricingBodies) {
    assert.ok(b.includes('tax') || b.includes('الضريبة'), 'pricing body does not ask about tax');
    assert.ok(b.includes('care') || b.includes('الرعاية'), 'pricing body does not ask about monthly care');
  }
  for (const s of guideStrings) {
    assert.doesNotMatch(s, /[0-9]{1,3},[0-9]{3}/, `guide copy restates a price figure: ${s.slice(0, 60)}…`);
    assert.ok(!s.includes('6,000') && !s.includes('12,000') && !s.includes('15,000') && !s.includes('40,000'), `guide copy restates a price: ${s.slice(0, 60)}…`);
  }
});

test('no invented numbers and no city-origin claim in the guide', () => {
  // The only digits in the guide are facts the visitor can verify on
  // the spot: 2 (the reply promise, matching the page), 3 (the three
  // questions the guide itself lists), 4 (the four fields of the form).
  // No years, no prices, no counts of anything else.
  for (const s of guideStrings) {
    for (const digits of s.match(/[0-9]+/g) || []) {
      assert.ok(digits === '2' || digits === '3' || digits === '4', `guide copy contains a number that is not a verified fact: ${digits} in ${s.slice(0, 60)}…`);
    }
    if (s.includes('2')) assert.ok(s.includes('within 2 working days'), `the digit 2 appears outside the reply promise: ${s.slice(0, 60)}…`);
  }
  for (const s of guideStrings) {
    assert.ok(!s.includes('من سوهاج') && !s.includes('من أسيوط'), `guide claims Ahmed is from a city: ${s.slice(0, 60)}…`);
    assert.ok(!/from Sohag/i.test(s) && !/from Asyut/i.test(s), `guide claims Ahmed is from a city (English): ${s.slice(0, 60)}…`);
  }
});

test('the guide uses the shared mascot state machine, with no duplicate mascot', () => {
  assert.ok(guide.includes("import Mascot, {type MascotState} from './components/Mascot'"), 'guide does not import the shared Mascot');
  assert.ok(!guide.includes('export function Character'), 'the guide still exports its own Character');
  assert.ok(!guide.includes('lenu-character'), 'the guide still references the old Character classes');
  assert.ok(!guide.includes('lc-'), 'the guide still references the old Character CSS hooks');
  assert.ok(!guide.includes('<svg'), 'the guide still draws its own mascot SVG');
  assert.ok(!guide.includes('type Mood'), 'the guide still has its own mood type');
  // The parent owns the state (slice 5 pattern): greet once on mount,
  // section state after; delight while the panel is open; still when
  // paused. Focus for the detail-reading sections, follow elsewhere.
  assert.ok(guide.includes("still?'still':open?'delight':greeted?sectionState(current):'greet'"), 'guide does not derive the mascot state from open/pause/section');
  assert.ok(guide.includes("FOCUS_SECTIONS.includes(c)?'focus':'follow'"), 'guide does not map sections to focus/follow');
  assert.ok(guide.includes("const FOCUS_SECTIONS:Context[]=['pricing','contact','legal']"), 'focus sections are not pricing/contact/legal');
  assert.ok(guide.includes('setTimeout(()=>setGreeted(true),500)'), 'guide does not greet once on mount');
  // Phase Q R3 — the launcher is DORMANT: the fixed corner avatar
  // renders still (no blink loop, no tracking, no bob) so the hero
  // mascot stays the one living character on the page. Only the panel
  // mini-mascot uses the derived state, and it only exists while the
  // panel is open (delight while open) — the guide's mascot becomes
  // alive when the guide is opened, never before.
  const mascots = [...guide.matchAll(/<Mascot state=\{state\} \/>/g)];
  assert.equal(mascots.length, 1, `expected 1 derived-state Mascot render (panel mini only), found ${mascots.length}`);
  assert.ok(guide.includes('<span className="lg-avatar"><Mascot state="still" /></span>'), 'launcher avatar does not render the dormant still mascot');
  // App.tsx passes the WhatsApp base URL; the guide builds prefilled
  // drafts from it (the visitor sends them themself).
  assert.ok(app.includes('whatsappUrl={whatsapp}'), 'App.tsx does not pass whatsappUrl to the guide');
  assert.ok(guide.includes("whatsappUrl+'?text='+encodeURIComponent"), 'guide does not build prefilled WhatsApp links');
  assert.ok(waTexts.length >= 10, `expected a prefilled WhatsApp draft per context, found ${waTexts.length}`);
});

test('the guide keeps its motion toggle and its honesty labels', () => {
  // Unified motion preference (PLAN.md §5, 2026-12-11): the guide
  // shares the page-wide choice with the footer toggle — one stored
  // key ('lenu-motion'), one hook, one setter. No guide-local key.
  assert.ok(!guide.includes('lenu-guide-motion'), 'guide still has its own motion key — the toggles are not unified');
  assert.ok(guide.includes("import { useReducedMotion, setMotionPreference } from './lib/useReducedMotion'"), 'guide does not use the shared motion hook');
  assert.ok(guide.includes('setMotionPreference(!still)'), 'guide toggle does not flip the shared motion preference');
  assert.ok(guide.includes('aria-pressed={still}'), 'guide motion toggle lost its pressed state');
  assert.ok(guide.includes('Built-in guidance · not live chat'), 'guide lost its "not live chat" label (English)');
  assert.ok(guide.includes('مساعدة مبرمجة مسبقاً، وليست دردشة مباشرة'), 'guide lost its "not live chat" label (Arabic)');
  // The shared pause must actually stop the character: state
  // 'still' stops Mascot's JS loops, and the .guide-still rule kills
  // the shared CSS idle loop that state alone cannot reach.
  assert.ok(guide.includes('guide-still'), 'guide does not mark the paused state on its container');
  assert.ok(companionCss.includes('.guide-still .mascot-svg *{animation:none!important}'), 'companion.css has no kill-switch for the paused guide mascot');
  // The old Character's CSS is deleted with it — no dead lc-* rules or
  // keyframes left in companion.css.
  assert.ok(!companionCss.includes('lc-'), 'companion.css still has dead Character rules');
  assert.ok(!companionCss.includes('lenu-character'), 'companion.css still has dead Character rules');
  assert.ok(!companionCss.includes('mood-'), 'companion.css still has dead mood rules');
});

test('the guide panel heading has no letter-spacing in Arabic', () => {
  // PLAN.md §5 Phase Q leftover — guide letter-spacing check
  // (2026-12-11): .lg-copy h2 sets letter-spacing:-.025em, which is
  // fine tight tracking in Latin but breaks Arabic letter joins — the
  // site rule (base.css) is that tracking is never a design device in
  // Arabic, and every other tracker is zeroed under [dir="rtl"]. The
  // guide h2 was the one missed: its rule lives in companion.css, not
  // components.css, so the components.css RTL pass never saw it.
  // Latin keeps its tight tracking; Arabic gets letter-spacing:0.
  assert.ok(
    companionCss.includes('.lg-copy h2{font-size:20px!important;letter-spacing:-.025em;'),
    'guide h2 lost its Latin tracking — the base rule changed unexpectedly'
  );
  assert.ok(
    /\[dir=rtl\]\s*\.lg-copy h2\s*\{\s*letter-spacing:\s*0\s*\}/.test(companionCss),
    'companion.css has no [dir=rtl] rule zeroing letter-spacing on .lg-copy h2 — Arabic guide headings get tracking and break letter joins'
  );
  // The guide h2 must stay the only letter-spacing declaration in
  // companion.css, so a future tracker cannot sneak in unnoticed.
  const trackers = companionCss.match(/letter-spacing\s*:/g) || [];
  assert.equal(trackers.length, 2, `expected exactly 2 letter-spacing declarations in companion.css (base + RTL zero), found ${trackers.length}`);
});
