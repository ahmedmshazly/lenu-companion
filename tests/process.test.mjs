import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Slice 8 — process as artefacts (DESIGN.md §7 slice 8, §4.1.8, §5.3;
// RESEARCH_DESIGN principle 2.2; RESEARCH_CONTENT_COMMERCIAL §§1–2).
// The dark ink band and the generic 4-step diagram are DELETED. Process
// was three real artefacts, each captioned with the decision it
// represents. Phase Q R2 cut it to ONE artefact (REVIEW.md Pass 2,
// finding 10: the three "artefacts" were descriptions, not artefacts —
// nothing in the section could be inspected): the handover note, the
// most checkable claim, drawn in code as a real document (the slice-8
// artefact approach) with its actual words as the checklist beside it.
// The section keeps id="process" and its nav position; the demo-first
// promise stays central.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
// (App.tsx split step 11: the process section lives in
// components/ProcessSection.tsx now — render/markup checks read it.)
const processSection = readFileSync(join(SRC, 'components/ProcessSection.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const navSrc = readFileSync(join(SRC, 'lib/navigation.ts'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');

function processCopyBlocks() {
  const blocks = [...copySrc.matchAll(/processEyebrow:[\s\S]*?processClose: '[^']*',/g)].map((m) => m[0]);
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
  assert.ok(processSection.includes('id="process"'), 'the #process anchor must remain');
  assert.ok(processSection.includes('className="wrap section process"'), 'the process section must keep its section wrapper');
  // Slice 13 — DESIGN.md §4.2: the nav is 5 items (demos, services, work,
  // pricing, FAQ). Process is reached by scrolling and by in-page links, so
  // it must not be in sectionIds. (Slice 12.5's version of this test
  // asserted the opposite; the 5-item nav supersedes it.)
  const m = navSrc.match(/const sectionIds = \[([^\]]*)\]/);
  assert.ok(m, 'sectionIds array not found');
  assert.ok(!m[1].includes("'process'"), 'process must not be a nav item');
});

test('one artefact only: the handover note, with its decision caption', () => {
  // The intake checklist and the before/after description are cut with
  // their artefacts — their copy keys and markup are gone, not parked.
  for (const gone of ['process-intake', 'process-before-after', 'processIntake', 'processBeforeAfter']) {
    assert.ok(!app.includes(gone), `cut artefact still referenced in App.tsx: ${gone}`);
    assert.ok(!css.includes(`.${gone}{`), `cut artefact rule still in the marketing CSS: ${gone}`);
  }
  assert.ok(processSection.includes('className="process-artefact process-handover"'), 'handover artefact missing from ProcessSection.tsx');
  assert.ok(css.includes('.process-handover{'), 'handover must be styled in the marketing CSS');
  // One caption, led by the decision label.
  assert.equal((processSection.match(/className="process-caption"/g) || []).length, 1, 'the single artefact needs exactly one decision caption');
  assert.ok(processSection.includes('processCaptionLabel'), 'the decision-caption label key is missing');
  for (const b of processCopyBlocks()) {
    assert.ok(b.includes('processHandoverCaption:'), 'processHandoverCaption missing from a language block');
  }
});

test('the handover note is a real drawn document, in code', () => {
  // The slice-8 artefact approach, as for the case notes: one original
  // SVG per artefact, drawn in code — a sheet with a title line, four
  // checked rows, and a signature line. The drawing is the document;
  // the checklist beside it carries the actual words, so they switch
  // language with the page.
  const p = join(SRC, 'components/illustrations/ProcessHandover.tsx');
  assert.ok(existsSync(p), 'handover illustration missing: ProcessHandover.tsx');
  const svg = readFileSync(p, 'utf8');
  assert.ok(svg.includes('aria-hidden="true"'), 'handover illustration must be decorative');
  assert.ok(svg.includes('viewBox="0 0 200 160"'), 'handover illustration must use the shared viewBox');
  assert.equal((svg.match(/#E75A3D/g) || []).length, 1, 'handover illustration must have exactly one coral accent');
  assert.ok(svg.includes('#29282D'), 'handover illustration must be drawn in ink');
  assert.ok(processSection.includes("import ProcessHandoverIllustration from './illustrations/ProcessHandover'"), 'handover illustration must be imported');
  assert.ok(processSection.includes('<figure className="process-document">'), 'the drawn document must render as a figure');
  assert.ok(processSection.includes('<ProcessHandoverIllustration />'), 'the drawn document must render');
  assert.ok(css.includes('.process-document svg{'), 'the drawn document must be styled');
  // The checklist beside the drawing carries the four real items.
  assert.ok(processSection.includes('className="process-checklist"'), 'handover must render its checklist');
  assert.equal((processSection.match(/processHandoverItems\.map/g) || []).length, 1, 'handover items must render from the copy array');
  assert.ok(css.includes('.process-checklist li::before'), 'checklist items must carry the check mark');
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
  assert.ok(css.includes('.process-handover{grid-column:1/8'), 'handover must span 7/12 at the reading edge');
  assert.ok(css.includes('.process-artefact{border-top:1px solid var(--color-line)'), 'artefacts must be separated by hairline rules, not card borders');
  assert.ok(!/\.process-artefact\{[^}]*border:1px solid/.test(css), 'no artefact may be a bordered card');
  assert.ok(css.includes('.process-layout{grid-template-columns:1fr}'), 'process layout must collapse to one column at 880px');
});

test('demo-first promise stays central; no invented numbers; no origin claim', () => {
  const blocks = processCopyBlocks();
  // The hard line (DESIGN.md §5.3) is the section intro, and the closing line links to the demos.
  assert.ok(blocks.some((b) => b.includes('الديمو بييجي قبل القرار — مش بعده.')), 'Arabic demo-first line missing');
  assert.ok(blocks.some((b) => b.includes('The demo comes before the decision — not after.')), 'English demo-first line missing');
  assert.ok(processSection.includes('<p className="process-close"><a href="#demos">'), 'closing line must link to the demos');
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
