import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Slice 10 — proof of work, case notes in the Accumentum format
// (DESIGN.md §7 slice 10, §4.1.6, §5.3; RESEARCH_DESIGN principle 2.1;
// RESEARCH_CONTENT_COMMERCIAL §7; FEATURE_PLAN.md §F3; identity audit).
// The 2×2 card grid is DELETED as a pattern: the four notes are a
// typographic list, and expanding a row reveals the artefact and the full
// note — condition → constraint → work owned → what changed → boundary —
// plus one artefact and a caption naming the decision. Only verified real
// work, from FEATURE_PLAN.md §F3 and the identity audit; DealerIQ is
// labelled as a demo with synthetic data, never presented as a client.
// The Sohag newness is stated once, plainly, in the design's own words.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
// (App.tsx split step 11: the work section lives in
// components/WorkSection.tsx now — render/markup checks read it.)
const workSection = readFileSync(join(SRC, 'components/WorkSection.tsx'), 'utf8');
const data = readFileSync(join(SRC, 'lib/data.ts'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const artefactSrc = readFileSync(join(SRC, 'components/CaseArtefact.tsx'), 'utf8');
const navSrc = readFileSync(join(SRC, 'lib/navigation.ts'), 'utf8');
const caseToggle = readFileSync(join(SRC, 'lib/useCaseToggle.ts'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');

function caseNotesSource() {
  const m = data.match(/const caseNotes:\s*CaseNote\[\]\s*=\s*\[([\s\S]*?)\n\];/);
  assert.ok(m, 'caseNotes array not found in lib/data.ts');
  return m[1];
}

function workCopyValues() {
  // Every work* string value in both language blocks of the copy object.
  const values = [...copySrc.matchAll(/work[A-Z]\w*:\s*'([^']*)'/g)].map((m) => m[1]);
  assert.ok(values.length > 0, 'no work* copy keys found in lib/copy.ts');
  return values;
}

const EXPECTED_IDS = ['work-nasersalem', 'work-hcjohn', 'work-niadelta', 'work-dealeriq'];

test('the 2×2 card grid is gone (source + CSS)', () => {
  assert.ok(!app.includes('className="case-grid"'), 'old .case-grid markup remains in App.tsx');
  assert.ok(!app.includes('c.work.map'), 'old work tuple rendering remains in App.tsx');
  // The old bare `c.work` tuple is gone; `c.workTitle`, `c.workIntro` and
  // the other work* keys are the new section chrome, so match on a word
  // boundary (a bare `c.work` would also match `c.workTitle`).
  assert.ok(!/\bc\.work\b/.test(app), 'old work tuple array remains referenced in App.tsx');
  assert.ok(!app.includes('const workIds'), 'old workIds const remains in App.tsx');
  // `.case-grid` as a bare class selector (not followed by a word char or
  // hyphen, so a comment mention does not trip it) must be gone from CSS.
  assert.ok(!/\.case-grid(?![\w-])/.test(css), 'old .case-grid rules remain in the marketing CSS');
  // The shared Phase 2 rules now belong to the notes list alone.
  assert.ok(css.includes('.post-list article{'), 'post-list rules must survive the case-grid deletion');
});

test('four stable work-* ids exist and services still link to them', () => {
  const src = caseNotesSource();
  const ids = [...src.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, EXPECTED_IDS, 'case-note ids must be the slice-7 anchors, in order');
  for (const id of EXPECTED_IDS) {
    assert.ok(workSection.includes(`id={n.id}`), 'case-note articles must carry their id');
    // Each service links to the case note that proves it (slice 7) —
    // the link lives in the services data (lib/data.ts).
    assert.ok(data.includes(`caseNote: '${id}'`), `no service links to ${id}`);
    // The anchor is rendered on the article itself.
    assert.ok(workSection.includes('className="case-row" id={n.id}'), 'case-note id must be on the row article');
  }
  assert.ok(workSection.includes('id="work"'), 'the #work anchor must remain');
  assert.ok(navSrc.includes("'work'"), 'work must remain in the section ids / nav');
  assert.ok(workSection.includes('className="wrap section work"'), 'the work section must keep its section wrapper');
  assert.ok(workSection.includes('aria-labelledby="work-title"'), 'the work section must label its heading');
});

test('every note has the full Accumentum structure in both languages', () => {
  const src = caseNotesSource();
  // Both languages present for every note, in the same order.
  const langBlocks = [...src.matchAll(/\b(ar|en):\s*\{/g)].map((m) => m[1]);
  assert.deepEqual(langBlocks, ['ar', 'en', 'ar', 'en', 'ar', 'en', 'ar', 'en']);
  for (const field of ['name:', 'kind:', 'summary:', 'condition:', 'constraint:', 'work:', 'changed:', 'boundary:', 'caption:']) {
    assert.equal((src.match(new RegExp(`\\b${field}`, 'g')) || []).length, 8, `every note needs ${field} in both languages`);
  }
  // The five fields render as a labelled definition list, one per note.
  for (const label of ['workCondition', 'workConstraint', 'workOwned', 'workChanged', 'workBoundary']) {
    assert.ok(workSection.includes(`{c.${label}}`), `${label} must render in the note`);
    assert.ok((workSection.match(new RegExp(`className="case-field-label">\\{c\\.${label}\\}`, 'g')) || []).length === 1, `${label} must label exactly one field`);
  }
  assert.equal((workSection.match(/className="case-field"/g) || []).length, 5, 'each note renders exactly five labelled fields');
  // One artefact + one decision caption per note.
  assert.ok(workSection.includes('<CaseArtefact kind={n.artefact} />'), 'each note must render its artefact');
  assert.ok(workSection.includes('className="case-caption"'), 'each note must render its decision caption');
  assert.ok(workSection.includes('{c.workDecisionLabel}'), 'the decision caption must carry its label');
  for (const kind of ['nasersalem', 'hcjohn', 'niadelta', 'dealeriq']) {
    assert.ok(src.includes(`artefact: '${kind}'`), `no note uses the ${kind} artefact`);
  }
});

test('each note links to the live thing or states no public link', () => {
  const src = caseNotesSource();
  assert.ok(src.includes("href: 'https://hcjohn.com'"), 'hcjohn must link its live site');
  assert.ok(src.includes("href: 'https://github.com/ahmedmshazly/dealeriq-platform'"), 'DealerIQ must link its repo');
  assert.equal((src.match(/href: ''/g) || []).length, 2, 'NaserSalem and NiaDelta must have no public link');
  // The render shows the link (live vs code) or the explicit no-link line.
  assert.ok(workSection.includes("n.href.includes('github') ? c.viewCode : c.viewLive"), 'live/code link labels must render from the href');
  assert.ok(workSection.includes('{c.noPublicLink}'), 'the no-public-link line must render');
  assert.ok(workSection.includes('target="_blank" rel="noreferrer"'), 'external case-note links must open safely');
});

test('DealerIQ is labelled as a demo with synthetic data, on the note', () => {
  const src = caseNotesSource();
  assert.equal((src.match(/isDemo: true/g) || []).length, 1, 'exactly one note may be a demo');
  assert.ok(src.includes("isDemo: true"), 'DealerIQ must be the demo note');
  // The label is in both languages and renders on the row (not a footnote).
  for (const label of ['ديمو شغّال · بيانات تجريبية', 'Live demo · synthetic data']) {
    assert.ok(copySrc.includes(label), `DealerIQ label missing: ${label}`);
  }
  assert.ok(workSection.includes('{n.isDemo ? c.workDemoLabel : \'\'}'), 'the demo label must render on the row');
  // Its condition is framed as the situation the demo models — never as
  // a real business's story.
  assert.ok(src.includes('الموقف اللي الديمو بيمثّله'), 'DealerIQ condition must say it models a situation');
  assert.ok(src.includes('The situation the demo models'), 'English DealerIQ condition must say it models a situation');
  // Its boundary repeats the label; its changed field says no real
  // business changed.
  assert.ok(src.includes('مفيش شغل حقيقي اتغير'), 'DealerIQ must state no real business changed');
  assert.ok(src.includes('No real business changed'), 'English DealerIQ must state no real business changed');
});

test('Sohag newness stated once, plainly, in the design’s own words', () => {
  const values = workCopyValues();
  const arNewness = 'في سوهاج إحنا في البداية: أول عملاء سوهاج بيتبنوا دلوقتي، وعشان كده كل عميل بياخد اهتمام حقيقي، وديمو معمول لنشاطه قبل أي قرار.';
  const enNewness = 'In Sohag we are at the start: our first Sohag businesses are being built now, which is why each one gets real attention — and a demo built for their business before any decision.';
  assert.ok(copySrc.includes(arNewness), 'Arabic Sohag-newness line must be the design’s sentence');
  assert.ok(copySrc.includes(enNewness), 'English Sohag-newness line must be the genuine version');
  // Once: the sentence appears exactly once per language, in its own line.
  assert.equal(copySrc.split(arNewness).length - 1, 1, 'Arabic newness line must appear exactly once');
  assert.equal(copySrc.split(enNewness).length - 1, 1, 'English newness line must appear exactly once');
  assert.ok(workSection.includes('className="work-newness"'), 'the newness line must render as its own line');
  assert.ok(!copySrc.includes('عملاؤنا في سوهاج'), 'never "our clients in Sohag"');
  // No city-origin claim about Ahmed anywhere in the work copy.
  for (const v of values) {
    for (const s of ['from Sohag', 'from Asyut', 'من سوهاج', 'من أسيوط']) {
      assert.ok(!v.includes(s), `origin claim in work copy: ${s}`);
    }
  }
});

test('numeral audit: only checkable dates and verified counts', () => {
  const src = caseNotesSource();
  const values = workCopyValues();
  const text = src + '\n' + values.join('\n');
  const digits = [...text.matchAll(/\d+/g)].map((m) => m[0]).sort();
  // Dates: 2022 (NaserSalem — in the name and, since Phase Q R2, in the
  // "what changed", which states the system is still in daily use since
  // 2022), 2023–2024 (NiaDelta), July 2026 (hcjohn).
  // Counts, all verified in the identity audit: 25 products, 17 teams,
  // 14 block types. Nothing else here is counted, measured or priced.
  // (2023–2024 contributes '2023' and '2024'; the en dash is not a digit.)
  assert.deepEqual(
    digits,
    ['14', '14', '14', '14', '17', '17', '17', '17', '17', '17', '17', '17', '2022', '2022', '2022', '2022', '2023', '2023', '2024', '2024', '2026', '2026', '2026', '2026', '25', '25', '25', '25'],
    `no invented numbers allowed in case-note copy; found digits: ${digits.join(', ')}`,
  );
  // Phase Q R2 — every "what changed" still states plainly that no
  // measured figures are published, but each in its OWN words: the four
  // verbatim-identical sentences read as a template, so each note gets
  // its own honest phrasing of the same fact. (Each note lists ar first,
  // then en, so the eight matches alternate ar/en.)
  const allChanged = [...src.matchAll(/changed: '([^']*)',/g)].map((m) => m[1]);
  assert.equal(allChanged.length, 8, 'expected four "what changed" lines per language');
  const arChanged = allChanged.filter((_, i) => i % 2 === 0);
  const enChanged = allChanged.filter((_, i) => i % 2 === 1);
  assert.equal(new Set(arChanged).size, 4, 'the four Arabic "what changed" lines must differ from each other');
  for (const c of arChanged) {
    assert.ok(/مقاس|مقاسة/.test(c), `Arabic "what changed" must state the no-measured-figures fact: ${c}`);
  }
  assert.ok(src.includes('ومفيش رقم مقاس منشور يقول وفّر وقت قد إيه.'), 'NaserSalem must state no measured figure for time saved (ar)');
  assert.ok(src.includes('ومفيش أرقام مقاسة منشورة عن استخدامه.'), 'hcjohn must state no measured figures about its use (ar)');
  assert.ok(src.includes('والنتايج نفسها مش منشورة بأرقام مقاسة.'), 'NiaDelta must state its results are not published as measured figures (ar)');
  assert.ok(src.includes('والديمو مالوش أرقام مقاسة أصلًا.'), 'DealerIQ must state a demo has no measured figures (ar)');
  assert.equal(new Set(enChanged).size, 4, 'the four English "what changed" lines must differ from each other');
  for (const c of enChanged) {
    assert.ok(/measured/.test(c), `English "what changed" must state the no-measured-figures fact: ${c}`);
  }
  assert.ok(src.includes('No published measured figure says how much time it saved.'), 'NaserSalem must state no measured figure for time saved (en)');
  assert.ok(src.includes('No measured figures about its use are published.'), 'hcjohn must state no measured figures about its use (en)');
  assert.ok(src.includes('The results themselves are not published as measured figures.'), 'NiaDelta must state its results are not published as measured figures (en)');
  assert.ok(src.includes('And a demo has no measured figures at all.'), 'DealerIQ must state a demo has no measured figures (en)');
  // NaserSalem's "what changed" states an actual change, not a
  // restatement of the work: the system is still in daily use since 2022.
  assert.ok(src.includes('والنظام لسه شغال كل يوم من 2022'), 'NaserSalem "what changed" must state the system is still in daily use (ar)');
  assert.ok(src.includes('the system is still in daily use since 2022'), 'NaserSalem "what changed" must state the system is still in daily use (en)');
});

test('editorial composition: typographic list, 12-column detail, hairlines', () => {
  assert.ok(css.includes('.case-list{border-top:1px solid var(--color-line)'), 'the case list must start with a hairline rule');
  assert.ok(css.includes('.case-row{border-bottom:1px solid var(--color-line)'), 'rows must be separated by hairline rules');
  assert.ok(css.includes('.case-detail-grid{display:grid;grid-template-columns:repeat(12,1fr)'), 'the detail must be a 12-column grid');
  assert.ok(css.includes('.case-artefact{grid-column:1/8'), 'the artefact must span 7/12 at the reading edge');
  assert.ok(css.includes('.case-note{grid-column:9/13'), 'the note must span 4/12, offset by one quiet column');
  assert.ok(css.includes('.case-field{border-top:1px solid var(--color-line)'), 'note fields must be separated by hairlines');
  assert.ok(css.includes('.case-caption{'), 'the decision caption must be styled');
  assert.ok(!/\.case-row\{[^}]*border:1px solid/.test(css), 'no case row may be a bordered card');
  assert.ok(!/\.case-artefact\{[^}]*border:1px solid/.test(css), 'no artefact may be a bordered card');
  assert.ok(!/\.case-note\{[^}]*border:1px solid/.test(css), 'no note may be a bordered card');
  // One column on phone: the row text and the detail both stack.
  assert.ok(css.includes('.case-row-text{grid-template-columns:1fr'), 'row text must stack at 880px');
  assert.ok(css.includes('.case-detail-grid{grid-template-columns:1fr'), 'detail must stack at 880px');
});

test('expanding rows reveal the artefact and the full note', () => {
  assert.ok(caseToggle.includes('const [openCase, setOpenCase] = useState<string | null>(null)'), 'case-note open state must exist in lib/useCaseToggle');
  assert.ok(app.includes('const { openCase, toggleCase } = useCaseToggle();'), 'App.tsx must mount useCaseToggle');
  assert.ok(caseToggle.includes('function toggleCase(id: string)'), 'case-note toggle must exist in lib/useCaseToggle');
  assert.ok(workSection.includes('className="case-row-head" aria-expanded={open}'), 'row head must expose its expanded state');
  assert.ok(workSection.includes("aria-controls={'case-detail-' + n.id}"), 'row head must control its detail');
  assert.ok(workSection.includes('className="case-detail" id={\'case-detail-\' + n.id} hidden={!open}'), 'the detail must hide until its row opens');
  assert.ok(workSection.includes('className="case-row-chevron"'), 'rows must carry the expansion chevron');
});

test('artefacts: one original code-drawn SVG per note, one coral accent each', () => {
  const files = {
    nasersalem: 'CaseNaserSalem.tsx',
    hcjohn: 'CaseHcjohn.tsx',
    niadelta: 'CaseNiaDelta.tsx',
    dealeriq: 'CaseDealeriq.tsx',
  };
  for (const [kind, file] of Object.entries(files)) {
    const p = join(SRC, 'components/illustrations', file);
    assert.ok(existsSync(p), `artefact illustration missing: ${file}`);
    const svg = readFileSync(p, 'utf8');
    assert.ok(svg.includes('aria-hidden="true"'), `${file} must be decorative`);
    assert.ok(svg.includes('viewBox="0 0 200 160"'), `${file} must use the shared viewBox`);
    // Exactly one coral accent per illustration (the discipline in
    // DESIGN.md §2.5: a single-colour ink drawing with one coral accent).
    assert.equal((svg.match(/#E75A3D/g) || []).length, 1, `${file} must have exactly one coral accent`);
    assert.ok(svg.includes('#29282D'), `${file} must be drawn in ink`);
    // The switch covers the kind: an explicit branch, or the default
    // return for the last kind (dealeriq — same shape as ServiceArt).
    if (kind === 'dealeriq') {
      assert.ok(artefactSrc.includes('return <CaseDealeriqIllustration />'), 'CaseArtefact must return the DealerIQ artefact by default');
    } else {
      assert.ok(artefactSrc.includes(`if (kind === '${kind}')`), `CaseArtefact must switch on ${kind}`);
    }
  }
  assert.ok(artefactSrc.includes("import CaseNaserSalemIllustration from './illustrations/CaseNaserSalem'"), 'NaserSalem illustration must be imported');
  assert.ok(artefactSrc.includes("import CaseDealeriqIllustration from './illustrations/CaseDealeriq'"), 'DealerIQ illustration must be imported');
});

test('no invented social proof in the work section', () => {
  const src = caseNotesSource();
  const values = workCopyValues();
  const text = src + '\n' + values.join('\n');
  assert.ok(!/%/.test(text), 'no percentages in case-note copy');
  // Scoped to the notes themselves: the section intro legitimately says
  // "no testimonials we cannot show you" — the word there is a denial,
  // not a claim. The notes must contain no testimonial at all.
  assert.ok(!/testimonial/i.test(src), 'no testimonials in case-note copy');
  assert.ok(!/الأفضل|الأول في|روّاد/.test(text), 'no un-evidenced superlatives in case-note copy');
});
