import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Slice 8 — process as artefacts (DESIGN.md §7 slice 8, §4.1.8, §5.3;
// RESEARCH_DESIGN principle 2.2; RESEARCH_CONTENT_COMMERCIAL §§1–2).
// The dark ink band and the generic 4-step diagram are DELETED. Process
// is three real artefacts, each captioned with the decision it
// represents: the intake checklist from the first call, a before/after
// of the clinic booking page structure (described as structure, from the
// real demo — not a rebuilt demo), and the handover note the client
// receives at delivery. Editorial composition: hairline rules, an
// asymmetric 12-column layout, no card grid, no dark band. The section
// keeps id="process" and its nav position; the demo-first promise stays
// central.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');

function processCopyBlocks() {
  const blocks = [...app.matchAll(/processEyebrow:[\s\S]*?processClose: '[^']*',/g)].map((m) => m[0]);
  assert.equal(blocks.length, 2, 'process copy must exist in both languages (en + ar)');
  return blocks;
}

test('the dark band and the generic step list are gone (source + CSS + tokens)', () => {
  assert.ok(!app.includes('className="band"'), 'dark band markup remains in App.tsx');
  assert.ok(!app.includes('className="steps"'), 'generic step list markup remains in App.tsx');
  assert.ok(!app.includes('c.process.map'), 'old process step rendering remains in App.tsx');
  // processTitle is a kept key name (new value, same section heading slot);
  // processNote was the old demo-first paragraph under the step list.
  assert.ok(!app.includes('c.processNote'), 'old process note remains in App.tsx');
  assert.ok(!app.includes("process: ['"), 'old process step array remains in App.tsx');
  assert.ok(!/\.band(?![\w-])/.test(css), 'old .band rule remains in the marketing CSS');
  assert.ok(!/\.steps(?![\w-])/.test(css), 'old .steps rules remain in the marketing CSS');
  assert.ok(!css.includes('--color-decor-step'), 'step-number decor token remains in the marketing CSS');
  assert.ok(!css.includes('--color-text-on-ink'), 'dark-band text token remains in the marketing CSS');
});

test('#process anchor is kept; process is not a nav item', () => {
  assert.ok(app.includes('id="process"'), 'the #process anchor must remain');
  assert.ok(app.includes('className="wrap section process"'), 'the process section must keep its section wrapper');
  // Slice 13 — DESIGN.md §4.2: the nav is 5 items (demos, services, work,
  // pricing, FAQ). Process is reached by scrolling and by in-page links, so
  // it must not be in sectionIds. (Slice 12.5's version of this test
  // asserted the opposite; the 5-item nav supersedes it.)
  const m = app.match(/const sectionIds = \[([^\]]*)\]/);
  assert.ok(m, 'sectionIds array not found');
  assert.ok(!m[1].includes("'process'"), 'process must not be a nav item');
});

test('three artefacts exist, each with a decision caption', () => {
  for (const cls of ['process-intake', 'process-before-after', 'process-handover']) {
    assert.ok(app.includes(`className="process-artefact ${cls}"`), `${cls} artefact missing from App.tsx`);
    assert.ok(css.includes(`.${cls}{`), `${cls} must be styled in the marketing CSS`);
  }
  // Three captions, one per artefact, each led by the decision label.
  assert.equal((app.match(/className="process-caption"/g) || []).length, 3, 'each artefact needs exactly one decision caption');
  assert.ok(app.includes('processCaptionLabel'), 'the decision-caption label key is missing');
  for (const blocks of [processCopyBlocks()]) {
    for (const b of blocks) {
      for (const key of ['processIntakeCaption', 'processBeforeAfterCaption', 'processHandoverCaption']) {
        assert.ok(b.includes(key + ':'), `${key} missing from a language block`);
      }
    }
  }
});

test('intake checklist: the questions Lenu actually asks first', () => {
  const blocks = processCopyBlocks();
  // Arabic first: business, customers, what breaks, what "better" looks like.
  assert.ok(blocks.some((b) => b.includes('نشاطك إيه؟')), 'intake must ask about the business');
  assert.ok(blocks.some((b) => b.includes('عملائك مين؟')), 'intake must ask about the customers');
  assert.ok(blocks.some((b) => b.includes('إيه اللي بيبوظ دلوقتي؟')), 'intake must ask what breaks today');
  assert.ok(blocks.some((b) => b.includes('«أحسن» شكله إيه؟')), 'intake must ask what "better" looks like');
  // English as a genuine version, same four questions.
  assert.ok(blocks.some((b) => b.includes('What is your business')), 'English intake must ask about the business');
  assert.ok(blocks.some((b) => b.includes('Who are your customers')), 'English intake must ask about the customers');
  assert.ok(blocks.some((b) => b.includes('What breaks today?')), 'English intake must ask what breaks today');
  assert.ok(blocks.some((b) => b.includes('What does “better” look like?')), 'English intake must ask what "better" looks like');
  // Four items per language, rendered as a real checklist (not a form).
  assert.ok(app.includes('className="process-checklist"'), 'intake must render as a checklist');
  assert.equal((app.match(/processIntakeItems\.map/g) || []).length, 1, 'intake items must render from the copy array');
  assert.ok(css.includes('.process-checklist li::before'), 'checklist items must carry the check mark');
});

test('before/after page structure: the clinic booking path, described not rebuilt', () => {
  const blocks = processCopyBlocks();
  // Before: DM → phone tag → lost. After: one page, service → doctor → time → confirmation.
  assert.ok(blocks.some((b) => b.includes('رسالة على فيسبوك') && b.includes('الحجز بيضيع')), 'before must name the DM / phone-tag / lost path');
  assert.ok(blocks.some((b) => b.includes('الخدمة، الدكتور، المعاد، والتأكيد')), 'after must name service → doctor → time → confirmation');
  assert.ok(blocks.some((b) => b.includes('messages on Facebook') && b.includes('booking gets lost')), 'English before must name the DM / phone-tag / lost path');
  assert.ok(blocks.some((b) => b.includes('service, doctor, time, confirmation')), 'English after must name service → doctor → time → confirmation');
  // Described as structure, from the real demo — explicitly not a rebuilt demo.
  assert.ok(blocks.some((b) => b.includes('مش ديمو تاني معمول هنا')), 'before/after must state it is not a rebuilt demo');
  assert.ok(blocks.some((b) => b.includes('not a second demo built here')), 'English before/after must state it is not a rebuilt demo');
  // Two states side by side, separated by a hairline — not a card grid.
  assert.ok(css.includes('.process-before-after-grid{display:grid;grid-template-columns:1fr 1fr'), 'before/after must be two columns side by side');
  assert.ok(css.includes('.process-after{border-inline-start:1px solid var(--color-line)'), 'before/after must be separated by a hairline rule');
});

test('handover note: the ownership promise made concrete', () => {
  const blocks = processCopyBlocks();
  assert.ok(blocks.some((b) => b.includes('الكود كامل')), 'handover must name the code');
  assert.ok(blocks.some((b) => b.includes('البيانات كلها')), 'handover must name the data');
  assert.ok(blocks.some((b) => b.includes('شرح مكتوب')), 'handover must name the documentation');
  assert.ok(blocks.some((b) => b.includes('30 يوم إصلاحات بعد التسليم')), 'handover must name the 30 days of fixes');
  assert.ok(blocks.some((b) => b.includes('The full code')), 'English handover must name the code');
  assert.ok(blocks.some((b) => b.includes('All the data')), 'English handover must name the data');
  assert.ok(blocks.some((b) => b.includes('Written guidance')), 'English handover must name the documentation');
  assert.ok(blocks.some((b) => b.includes('30 days of fixes after delivery')), 'English handover must name the 30 days of fixes');
});

test('editorial composition: asymmetric 12-column layout, hairlines, one column on phone', () => {
  assert.ok(css.includes('.process-layout{display:grid;grid-template-columns:repeat(12,1fr)'), 'process layout must be a 12-column grid');
  assert.ok(css.includes('.process-intake{grid-column:1/8'), 'intake must span 7/12 at the reading edge');
  assert.ok(css.includes('.process-before-after{grid-column:1/13'), 'before/after must span the full width');
  assert.ok(css.includes('.process-handover{grid-column:8/13'), 'handover must span 5/12, offset to the far side');
  assert.ok(css.includes('.process-artefact{border-top:1px solid var(--color-line)'), 'artefacts must be separated by hairline rules, not card borders');
  assert.ok(!/\.process-artefact\{[^}]*border:1px solid/.test(css), 'no artefact may be a bordered card');
  assert.ok(css.includes('.process-layout{grid-template-columns:1fr}'), 'process layout must collapse to one column at 880px');
  assert.ok(css.includes('.process-before-after-grid{grid-template-columns:1fr'), 'before/after must stack at 880px');
});

test('demo-first promise stays central; no invented numbers; no origin claim', () => {
  const blocks = processCopyBlocks();
  // The hard line (DESIGN.md §5.3) is the section intro, and the closing line links to the demos.
  assert.ok(blocks.some((b) => b.includes('الديمو بييجي قبل القرار — مش بعده.')), 'Arabic demo-first line missing');
  assert.ok(blocks.some((b) => b.includes('The demo comes before the decision — not after.')), 'English demo-first line missing');
  assert.ok(app.includes('<p className="process-close"><a href="#demos">'), 'closing line must link to the demos');
  // Numeral audit: the only digits in the new process copy are the "30"
  // in the handover items — the already-published 30-days-of-fixes offer
  // (current FAQ + founder copy). Nothing else here is counted or priced.
  const digits = blocks.flatMap((b) => [...b.matchAll(/\d+/g)].map((m) => m[0]));
  assert.deepEqual(digits, ['30', '30'], `no invented numbers allowed in process copy; found digits: ${digits.join(', ')}`);
  // No city-origin claim about Ahmed anywhere in the process copy.
  for (const b of blocks) {
    for (const s of ['from Sohag', 'from Asyut', 'من سوهاج', 'من أسيوط']) {
      assert.ok(!b.includes(s), `origin claim in process copy: ${s}`);
    }
  }
});
