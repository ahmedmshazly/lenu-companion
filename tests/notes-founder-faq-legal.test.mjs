import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Slice 12 — notes + founder + FAQ + legal (DESIGN.md §7 slice 12,
// §4.1.10–12, §4.3–4.4, §5.4; RESEARCH_CONTENT_COMMERCIAL §6;
// RESEARCH_MOTION_ENGINEERING §3). Four areas, one slice:
// 1. Notes become a typographic list (title + one line + published date)
//    with DESIGNED loading (two-eyes loader), empty (mascot, half-shut
//    eyes) and failed (mascot, oops) states, each with a WhatsApp escape
//    hatch. Post detail is focus-managed (focus to the heading,
//    document.title follows, focus restored to the list row on close)
//    with a same-document View Transition as safe progressive enhancement.
//    Comments are unchanged in behaviour (moderated, held for approval).
// 2. Founder rebuilt as the design specifies: Ahmed, one person, plainly
//    — name, role, MSc candidate at Carnegie Mellon University Africa,
//    graduating May 2027, published paper with link, portfolio link.
//    Continuity as structure. Kigali is LINKED to the FAQ, never repeated.
// 3. FAQ rewritten, unspoken questions first: 16 questions in the design's
//    order (§5.4). First sentence answers directly; 2–4 sentences max;
//    WhatsApp link after answers. Kigali is answered HERE once, in full,
//    with dates; the founder section links to it; the pricing section
//    does not repeat it. The three price questions link to the pricing
//    section, where the fuller answers already live — linked, not
//    duplicated.
// 4. Legal finalised to concrete current practice: short paragraphs, plain
//    language, no "finalise me later" scaffolding. Nothing invented —
//    only what is verifiably true (data collected; not sold; shared only
//    to run the service via Firebase; deletion on request via workspace
//    or WhatsApp; documents indicative, not signed contracts or official
//    tax invoices). No retention period is stated, because none is
//    verified — the deletion path is stated instead.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const notesHook = readFileSync(join(SRC, 'lib/useNotes.ts'), 'utf8');
const legalHook = readFileSync(join(SRC, 'lib/useLegalHash.ts'), 'utf8');
const faqSection = readFileSync(join(SRC, 'components/FaqSection.tsx'), 'utf8');
const founderSection = readFileSync(join(SRC, 'components/FounderSection.tsx'), 'utf8');
const notesSection = readFileSync(join(SRC, 'components/NotesSection.tsx'), 'utf8');
const legalView = readFileSync(join(SRC, 'components/LegalView.tsx'), 'utf8');
const postDetail = readFileSync(join(SRC, 'components/PostDetailView.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');

const ORIGIN_CLAIMS = ['from Sohag', 'from Asyut', 'من سوهاج', 'من أسيوط'];

function copyBlocks(startMarker, endMarker) {
  const starts = [...copySrc.matchAll(new RegExp(startMarker, 'g'))].map((m) => m.index);
  assert.equal(starts.length, 2, `${startMarker} must exist in both languages (en + ar)`);
  return starts.map((start) => {
    const end = copySrc.indexOf(endMarker, start);
    assert.ok(end !== -1, `${startMarker} block has no end (${endMarker})`);
    return copySrc.slice(start, end);
  });
}

// Phase Q R2 — the breakage answer interpolates the reply-promise token
// (a template literal), so the parser matches backtick answers too and
// resolves the token against lib/replyPromise.ts.
const tokenSrc = readFileSync(join(SRC, 'lib/replyPromise.ts'), 'utf8');
const tokenAr = /ar: '([^']+)'/.exec(tokenSrc)?.[1];
const tokenEn = /en: '([^']+)'/.exec(tokenSrc)?.[1];
assert.ok(tokenAr && tokenEn, 'reply-promise token not found in lib/replyPromise.ts');
function resolveToken(s) {
  return s.replaceAll('${REPLY_PROMISE.ar}', tokenAr).replaceAll('${REPLY_PROMISE.en}', tokenEn);
}

function faqEntries(block) {
  // Entries are ['question', 'answer'] or ['question', 'answer', 'pricing'];
  // answers may contain escaped apostrophes (\') — handled by \\ — and
  // the breakage answer is a template literal interpolating the token.
  const entries = [...block.matchAll(/\['((?:\\.|[^'\\\n])*?)',\s*(?:'((?:\\.|[^'\\\n])*?)'|`([\s\S]*?)`)(?:,\s*'pricing')?\]/g)]
    .map((m) => [m[1].replace(/\\'/g, "'"), resolveToken((m[2] ?? m[3]).replace(/\\'/g, "'")), m[0].includes("'pricing'")]);
  return entries;
}

function sentences(text) {
  return text.split(/[.!؟]+/).map((s) => s.trim()).filter(Boolean);
}

test('FAQ: 16 questions in each language, unspoken questions first', () => {
  const blocks = copyBlocks('faqTitle:', 'notesTitle:');
  for (const b of blocks) {
    const entries = faqEntries(b);
    assert.equal(entries.length, 16, `FAQ must have exactly 16 questions, found ${entries.length}`);
    for (const [q, a] of entries) {
      assert.ok(q.length > 0 && a.length > 0, 'every FAQ entry needs a question and an answer');
      const n = sentences(a).length;
      assert.ok(n >= 1 && n <= 4, `FAQ answer must be 1–4 sentences, found ${n}: ${a}`);
    }
  }
  // The order is the design's order (§5.4): one person or a company,
  // seeing work before paying, then Kigali.
  assert.ok(blocks.some((b) => faqEntries(b)[0][0] === 'إنتوا شركة ولا واحد لوحده؟'), 'first FAQ question missing (ar)');
  assert.ok(blocks.some((b) => faqEntries(b)[0][0] === 'Are you a company or just one person?'), 'first FAQ question missing (en)');
  assert.ok(blocks.some((b) => faqEntries(b)[1][0] === 'قبل ما أدفع أي حاجة، أقدر أشوف شغلكم؟'), 'second FAQ question missing (ar)');
  assert.ok(blocks.some((b) => faqEntries(b)[1][0] === 'Can I see your work before I pay anything?'), 'second FAQ question missing (en)');
  assert.ok(blocks.some((b) => faqEntries(b)[2][0].includes('كيغالي')), 'third FAQ question must be Kigali (ar)');
  assert.ok(blocks.some((b) => faqEntries(b)[2][0].includes('Kigali')), 'third FAQ question must be Kigali (en)');
  // A WhatsApp link follows every answer; the section keeps its anchor.
  // (App.tsx split step 7: the FAQ section lives in FaqSection.tsx now.)
  assert.ok(faqSection.includes('className="faq-ask"'), 'FAQ answers must end in a WhatsApp link');
  assert.ok(copySrc.includes("faqAsk: 'Ask us on WhatsApp'"), 'FAQ WhatsApp link missing (en)');
  assert.ok(copySrc.includes("faqAsk: 'اسألنا على واتساب'"), 'FAQ WhatsApp link missing (ar)');
  assert.ok(faqSection.includes('id="faq"'), 'the #faq anchor must remain');
});

test('Kigali is answered once, in full, in the FAQ — with dates', () => {
  const blocks = copyBlocks('faqTitle:', 'notesTitle:');
  // The FAQ answer states the dates plainly, the one concrete consequence
  // (in-person visits scheduled before travel or after return), and the
  // structural reassurance.
  assert.ok(blocks.some((b) => faqEntries(b)[2][1].includes('من يناير لمايو 2027')), 'Kigali answer must state the dates (ar)');
  assert.ok(blocks.some((b) => faqEntries(b)[2][1].includes('January to May 2027')), 'Kigali answer must state the dates (en)');
  assert.ok(blocks.some((b) => faqEntries(b)[2][1].includes('قبل السفر أو بعد الرجوع')), 'Kigali answer must name the one consequence (ar)');
  assert.ok(blocks.some((b) => faqEntries(b)[2][1].includes('before the travel or after the return')), 'Kigali answer must name the one consequence (en)');
  // The founder section links to it (and opens it) rather than repeating
  // it: the Kigali <details> carries the anchor, the founder link points
  // at it, and the founder copy carries NO Kigali date range.
  // (App.tsx split step 7: the FAQ section lives in FaqSection.tsx, the
  // founder section in FounderSection.tsx; the opener stays in App.tsx.)
  assert.ok(faqSection.includes("id={i === 2 ? 'faq-kigali' : undefined}"), 'the Kigali answer must carry id="faq-kigali"');
  assert.ok(founderSection.includes('href="#faq-kigali"'), 'the founder section must link to the Kigali answer');
  assert.ok(app.includes('function openKigaliFaq()'), 'the founder link must open the Kigali answer, not just scroll to it');
  const founder = copyBlocks('founderTitle:', 'contact:');
  for (const b of founder) {
    assert.ok(!b.includes('يناير لمايو 2027') && !b.includes('يناير–مايو'), 'founder must not repeat the Kigali dates (ar)');
    assert.ok(!b.includes('January to May 2027') && !b.includes('January–May'), 'founder must not repeat the Kigali dates (en)');
  }
  // The pricing section does not repeat Kigali either.
  const pricing = copyBlocks('pricingEyebrow:', 'faqTitle:');
  for (const b of pricing) {
    assert.ok(!/Kigali|كيغالي/i.test(b), 'pricing must not repeat the Kigali answer');
  }
});

test('the old FAQ list is replaced', () => {
  for (const gone of [
    'Do I need technical knowledge?', 'هل أحتاج إلى خبرة تقنية؟',
    'Can I see an example first?', 'هل يمكن رؤية نموذج أولاً؟',
    'Will you still be here in six months?', 'هل ستكون موجوداً بعد ستة أشهر؟',
    'Where do you work?', 'أين تعملون؟',
    'Can you help after launch?', 'هل يوجد دعم بعد الإطلاق؟',
    'How much does it cost?', 'ما تكلفة المشروع؟',
  ]) {
    assert.ok(!(app + faqSection).includes(gone), `old FAQ question remains: ${gone}`);
  }
});

test('founder: Ahmed, one person, plainly — continuity as structure', () => {
  const blocks = copyBlocks('founderTitle:', 'contact:');
  assert.ok(blocks.some((b) => b.includes("founderName: 'أحمد الشاذلي'")), 'founder name missing (ar)');
  assert.ok(blocks.some((b) => b.includes("founderName: 'Ahmed Elshazlly'")), 'founder name missing (en)');
  assert.ok(blocks.some((b) => b.includes("founderRole: 'مهندس بيانات'")), 'founder role must be "مهندس بيانات" (ar)');
  assert.ok(blocks.some((b) => b.includes("founderRole: 'Data engineer'")), 'founder role missing (en)');
  assert.ok(blocks.some((b) => b.includes('Carnegie Mellon University Africa')), 'founder must name Carnegie Mellon University Africa');
  assert.ok(blocks.some((b) => b.includes('مايو 2027')), 'founder must name the May 2027 graduation (ar)');
  assert.ok(blocks.some((b) => b.includes('May 2027')), 'founder must name the May 2027 graduation (en)');
  // Continuity as structure: documented code, data with the client, a
  // written handover note, 30 days of fixes — not reassurance.
  assert.ok(blocks.some((b) => b.includes('موثّق')), 'continuity must name documented code (ar)');
  assert.ok(blocks.some((b) => b.includes('documented')), 'continuity must name documented code (en)');
  assert.ok(blocks.some((b) => b.includes('ورقة تسليم مكتوبة')), 'continuity must name the written handover note (ar)');
  assert.ok(blocks.some((b) => b.includes('written handover note')), 'continuity must name the written handover note (en)');
  assert.ok(blocks.some((b) => b.includes('30 يوم إصلاحات')), 'continuity must name the 30 days of fixes (ar)');
  assert.ok(blocks.some((b) => b.includes('30 days of fixes')), 'continuity must name the 30 days of fixes (en)');
  // Links: portfolio + published paper (DOI), rendered in the section.
  // (App.tsx split step 7: the founder links live in FounderSection.tsx.)
  assert.ok(founderSection.includes('href="https://ahmdmshazly.me">{c.founderPortfolio}'), 'founder must link the portfolio');
  assert.ok(founderSection.includes('href="https://doi.org/10.5281/zenodo.20712838">{c.founderPaper}'), 'founder must link the published paper');
  assert.ok(blocks.some((b) => b.includes('EduBridge Analytica')), 'founder must name the published paper');
  for (const b of blocks) {
    for (const s of ORIGIN_CLAIMS) {
      assert.ok(!b.includes(s), `origin claim in founder copy: ${s}`);
    }
  }
});

test('notes: typographic list, one problem per note, published date', () => {
  assert.ok(css.includes('.post-list{display:block'), 'notes must be a typographic list, not a grid');
  assert.ok(css.includes('.post-list{'), 'post-list rules must survive (case-notes test pins .post-list article{)');
  assert.ok(css.includes('.post-list article{display:block;border:0;'), 'notes must not be bordered cards');
  assert.ok(css.includes('.post-list{'), 'notes list must be separated by hairline rules');
  assert.ok(css.includes('border-top:1px solid var(--color-line)'), 'notes list must start with a hairline rule');
  assert.ok(notesSection.includes('className="post-date"'), 'notes must show the published date from the API');
  assert.ok(notesSection.includes('p.publishedAt'), 'the date must come from the API post, never invented');
  assert.ok(notesSection.includes('<time dateTime={p.publishedAt}>'), 'the date must be a real <time> element');
  assert.ok(notesSection.includes('id="notes"'), 'the #notes anchor must remain');
});

test('notes: designed loading, empty and failed states — no bare "…"', () => {
  assert.ok(!(app + notesSection).includes('? <p className="quiet">…</p>'), 'the bare "…" loading state must be gone');
  assert.ok(copySrc.includes("notesLoading:"), 'a loading line must exist in copy');
  assert.ok(notesSection.includes('className="eyes-loader"'), 'loading must use the two-eyes loader');
  assert.ok(css.includes('.eyes-loader span{'), 'the two-eyes loader must be styled');
  assert.ok(css.includes('@keyframes eyes-blink'), 'the eyes loader must blink (CSS only)');
  assert.ok(css.includes('@media(prefers-reduced-motion:reduce){.eyes-loader span{animation:none}}'), 'the eyes loader must stop under reduced motion');
  // Empty: mascot, eyes half-shut (sleepy) + a useful line + WhatsApp.
  assert.ok(notesSection.includes('<Mascot state="sleepy" />'), 'the empty state must show the mascot, eyes half-shut');
  assert.ok(notesSection.includes('className="notes-state"'), 'notes states must be designed surfaces');
  // Failed: mascot oops + a plain statement + WhatsApp with the number.
  assert.ok(notesSection.includes('<Mascot state="oops" />'), 'the failed state must show the mascot (oops)');
  // (App.tsx split step 15: the comment form's role="alert" moved to
  // PostDetailView.tsx with it — the notes failed state announces
  // from NotesSection.tsx itself.)
  assert.ok(notesSection.includes('role="alert"'), 'the failed state must be announced');
  // Both states point to WhatsApp in the same view (never a dead end).
  // (App.tsx split step 13: the notes section lives in NotesSection.tsx now.)
  assert.ok((notesSection.match(/href=\{whatsapp\}/g) || []).length >= 2, 'empty and failed states must both link to WhatsApp');
  // No-API build: nothing to load — the unavailable state, never an
  // eternal loading line (the enquiry/lookup no-API discipline).
  assert.ok(notesHook.includes('if (!apiUrl) { setPostsFailed(true); return; }'), 'no-API build must show notes unavailable, not load forever');
});

test('notes section is a mounted component (App.tsx split step 13)', () => {
  // (App.tsx split step 13: the notes section lives in NotesSection.tsx now.)
  assert.ok(app.includes('<NotesSection c={c} lang={lang} posts={posts} postsFailed={postsFailed} postDetailLoading={postDetailLoading} postDetailFailed={postDetailFailed} vtSlug={vtSlug} whatsapp={whatsapp} whatsappNumber={whatsappNumber} onOpenPostDetail={openPostDetail} />'), 'App.tsx must mount the notes section with copy + language + posts state + detail-open handler');
  assert.ok(!app.includes('id="notes"'), 'the notes section markup must not remain in App.tsx');
  assert.ok(!app.includes('className="post-list"'), 'the notes list markup must not remain in App.tsx');
});

test('legal + post-detail views are mounted components (App.tsx split step 15)', () => {
  // (App.tsx split step 15: the legal view lives in LegalView.tsx and
  // the note-detail view in PostDetailView.tsx now.)
  assert.ok(app.includes('<LegalView c={c} legal={legal} headingRef={legalHeadingRef} />'), 'App.tsx must mount the legal view with copy + open page + heading ref');
  assert.ok(app.includes('<PostDetailView c={c} openPost={openPost} headingRef={postHeadingRef} commentSent={commentSent} commentSending={commentSending} commentError={commentError} whatsapp={whatsapp} onClosePostDetail={closePostDetail} onSubmitComment={submitComment} />'), 'App.tsx must mount the post-detail view with copy + open post + comment state + handlers');
  assert.ok(!app.includes('className="wrap legal"'), 'the legal/post-detail view markup must not remain in App.tsx');
  assert.ok(!app.includes('className="comment-form"'), 'the comment form markup must not remain in App.tsx');
  assert.ok(legalHook.includes("const [legal, setLegal] = useState<'privacy' | 'terms' | ''>"), 'the legal state must live in lib/useLegalHash');
  assert.ok(legalHook.includes("window.addEventListener('hashchange', f)"), 'the legal hook must sync on hashchange');
  assert.ok(app.includes('const { legal, legalHeadingRef } = useLegalHash();'), 'App.tsx must mount useLegalHash');
  assert.ok(notesHook.includes('function closePostDetail()') && notesHook.includes('async function submitComment'), 'the close + comment-submit handlers must live in lib/useNotes');
  assert.ok(app.includes('useNotes(apiUrl, reducedMotion, legal, c, legalHeadingRef)'), 'App.tsx must use the notes hook');
});

test('post detail: focus-managed, title follows, focus restored on close', () => {
  assert.ok(postDetail.includes('ref={headingRef} tabIndex={-1}'), 'the detail heading must be the focus target');
  assert.ok(notesHook.includes('postHeadingRef.current?.focus()'), 'opening a post must move focus to its heading');
  assert.ok(notesHook.includes("document.title = openPost.post.title + ' — Lenu'"), 'opening a post must update document.title');
  assert.ok(notesHook.includes('function closePostDetail()'), 'closing a post must go through the focus-restoring close');
  assert.ok(notesHook.includes("document.querySelector<HTMLButtonElement>('[data-post-slug=\"'"), 'closing must restore focus to the list row it came from');
  assert.ok(notesSection.includes('data-post-slug={p.slug}'), 'list rows must carry their slug for focus restore');
  // Legal views get the same treatment (DESIGN.md §4.2: focus + title on
  // every view change). (App.tsx split step 15: the legal view lives in
  // LegalView.tsx now; the heading ref arrives as a prop.)
  assert.ok(legalView.includes('ref={headingRef} tabIndex={-1}'), 'the legal heading must be the focus target');
  assert.ok(notesHook.includes('legalHeadingRef.current?.focus()'), 'opening a legal page must move focus to its heading');
  assert.ok(notesHook.includes('document.title = c.pageTitle'), 'leaving a view must restore the localised page title');
  assert.ok(!notesHook.includes('defaultTitleRef'), 'the static index.html title must not be captured as the restore target');
  assert.ok(notesHook.includes('}, [openPost, legal, c]);'), 'a language switch must re-localise document.title');
  assert.ok(notesHook.includes('if (viewChanged) postHeadingRef.current?.focus()'), 'a language switch must not steal focus to the post heading');
  assert.ok(notesHook.includes('if (viewChanged) legalHeadingRef.current?.focus()'), 'a language switch must not steal focus to the legal heading');
});

test('post detail: View Transition as safe progressive enhancement', () => {
  assert.ok(notesHook.includes("import { flushSync } from 'react-dom'"), 'React 18 View Transitions need flushSync');
  assert.ok(notesHook.includes('function transitionView(update: () => void)'), 'a transition helper must wrap the view switch');
  assert.ok(notesHook.includes('startViewTransition'), 'the switch must use the View Transitions API where available');
  assert.ok(notesHook.includes('!reducedMotion && typeof doc.startViewTransition'), 'the transition must be gated behind reduced motion and feature detection');
  // (App.tsx split step 15: the note-detail view lives in
  // PostDetailView.tsx now.)
  assert.ok(postDetail.includes("viewTransitionName: 'note-title'"), 'the note title must travel between list and detail');
  assert.ok(notesSection.includes('viewTransitionName: vtSlug === p.slug'), 'only the opening row carries the shared name');
  assert.ok(css.includes('::view-transition-old-root'), 'the root transition timing must be set');
});

test('comments flow is unchanged (moderated, held for approval)', () => {
  assert.ok(notesHook.includes('async function submitComment'), 'comment submit must remain');
  assert.ok(notesHook.includes('setCommentSent(true)'), 'comment success must remain');
  // (App.tsx split step 15: the comment form lives in PostDetailView.tsx now.)
  assert.ok(postDetail.includes('c.commentHint'), 'the "reviewed before they appear" hint must remain');
  // Phase Q R2 — the hint is عامية now, same fact: comments are reviewed
  // before they appear, and no account is needed.
  assert.ok(copySrc.includes('comments are reviewed before they appear') || copySrc.includes('التعليقات بتتراجع قبل ما تظهر'), 'the moderation hint must remain in copy');
  const notes = copyBlocks('notesTitle:', 'founderTitle:');
  assert.ok(notes.some((b) => b.includes('commentHint:')), 'comment hint key must remain');
});

test('legal: finalised to current practice, no "finalise me later" text', () => {
  assert.ok(!/finalis|finalize|finalise|to be final|must be final/i.test(app), 'no "finalise me later" scaffolding may ship in the legal pages');
  assert.ok(!app.includes('privacyText:'), 'the single-paragraph privacy string must be replaced by paragraphs');
  assert.ok(!app.includes('termsText:'), 'the single-paragraph terms string must be replaced by paragraphs');
  const blocks = copyBlocks('privacyTitle:', '\n  },');
  for (const b of blocks) {
    assert.ok(b.includes('privacyParas: ['), 'privacy must be short paragraphs');
    assert.ok(b.includes('termsParas: ['), 'terms must be short paragraphs');
    // What is collected, why, not sold, shared only to run the service.
    assert.ok(b.includes('We collect only what you give us') || b.includes('بنجمع بس اللي بتديهولنا'), 'privacy must state what is collected');
    assert.ok(/do not sell|مش بنبيع/i.test(b), 'privacy must state the data is not sold');
    assert.ok(b.includes('Firebase'), 'privacy must name the processor it actually uses');
    // Deletion path: on request, via workspace or WhatsApp.
    assert.ok(/deleted|حذف/i.test(b), 'privacy must name the deletion path');
    assert.ok(/workspace|مساحة العملاء/i.test(b), 'deletion must be requestable via the workspace');
    assert.ok(/WhatsApp|واتساب/i.test(b), 'deletion must be requestable on WhatsApp');
    // Terms: indicative, written agreement first, ownership, 50/50,
    // documents indicative — not a signed contract or a tax invoice.
    assert.ok(/indicative|استرشادية/i.test(b), 'terms must state prices and information are indicative');
    assert.ok(/written agreement|اتفاق مكتوب/i.test(b), 'terms must require a written agreement before work');
    assert.ok(/not a signed contract|مش عقد موقع/i.test(b), 'terms must state workspace documents are not signed contracts');
    assert.ok(/official tax invoice|فاتورة ضريبية رسمية/i.test(b), 'terms must state workspace documents are not official tax invoices');
  }
  // Rendered as paragraphs, not one block of text.
  // (App.tsx split step 15: the legal view lives in LegalView.tsx now.)
  assert.ok(legalView.includes('(legal === \'privacy\' ? c.privacyParas : c.termsParas).map((p) => <p'), 'legal pages must render short paragraphs');
  // The focused h1 must clear the sticky header with the back link
  // above it fully visible (144px scroll margin — see components.css).
  assert.ok(css.includes('.legal h1{scroll-margin-top:calc(var(--space-8) + var(--space-6) + var(--space-7))}'), 'legal h1 needs the back-link-clearing scroll margin');
});

test('numeral audit: every digit in the new slice-12 copy is a verified figure', () => {
  // FAQ: Kigali 2027 (in the question and again in the answer — the answer
  // states the dates in full) + 30 days of fixes + 50/50 payment + VAT 14%.
  for (const b of copyBlocks('faqTitle:', 'notesTitle:')) {
    const digits = [...b.matchAll(/\d+(?:,\d+)*/g)].map((m) => m[0]).sort();
    assert.deepEqual(digits, ['14', '2027', '2027', '30', '50', '50'], `no invented numbers allowed in FAQ copy; found: ${digits.join(', ')}`);
  }
  // Notes: no digits at all (no invented reading times, no counts).
  for (const b of copyBlocks('notesTitle:', 'founderTitle:')) {
    const digits = [...b.matchAll(/\d+(?:,\d+)*/g)].map((m) => m[0]);
    assert.deepEqual(digits, [], `no digits allowed in notes copy; found: ${digits.join(', ')}`);
  }
  // Founder: graduation May 2027 + 30 days of fixes.
  for (const b of copyBlocks('founderTitle:', 'contact:')) {
    const digits = [...b.matchAll(/\d+(?:,\d+)*/g)].map((m) => m[0]).sort();
    assert.deepEqual(digits, ['2027', '30'], `no invented numbers allowed in founder copy; found: ${digits.join(', ')}`);
  }
  // Legal: the published 50/50 payment split, in terms only.
  for (const b of copyBlocks('privacyTitle:', '\n  },')) {
    const digits = [...b.matchAll(/\d+(?:,\d+)*/g)].map((m) => m[0]).sort();
    assert.deepEqual(digits, ['50', '50'], `no invented numbers allowed in legal copy; found: ${digits.join(', ')}`);
  }
});

test('no city-origin claim about Ahmed in the new copy', () => {
  for (const [start, end] of [['faqTitle:', 'notesTitle:'], ['notesTitle:', 'founderTitle:'], ['founderTitle:', 'contact:'], ['privacyTitle:', '\n  },']]) {
    for (const b of copyBlocks(start, end)) {
      for (const s of ORIGIN_CLAIMS) {
        assert.ok(!b.includes(s), `origin claim in ${start} copy: ${s}`);
      }
    }
  }
});
