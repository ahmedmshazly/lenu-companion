import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Phase Q Rebuild R2 — copy + design finish (REVIEW.md Pass 2, rebuild
// list): عامية pockets, the reply promise as ONE shared token (published
// wording), the §5.1 fear line, the brand film cut, the footer as an
// editorial moment, section-head variation, process cut to one real drawn
// artefact, case-note fixes, the sector dropdown covering all 15 demo
// sectors, and the optional message field accepting input under 10 chars.
// Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const enquiryHook = readFileSync(join(SRC, 'lib/useEnquiry.ts'), 'utf8');
const pain = readFileSync(join(SRC, 'components/PainSection.tsx'), 'utf8');
const demos = readFileSync(join(SRC, 'components/DemosSection.tsx'), 'utf8');
const services = readFileSync(join(SRC, 'components/ServicesSection.tsx'), 'utf8');
const faq = readFileSync(join(SRC, 'components/FaqSection.tsx'), 'utf8');
const founder = readFileSync(join(SRC, 'components/FounderSection.tsx'), 'utf8');
const processSection = readFileSync(join(SRC, 'components/ProcessSection.tsx'), 'utf8');
const workSection = readFileSync(join(SRC, 'components/WorkSection.tsx'), 'utf8');
const pricingSection = readFileSync(join(SRC, 'components/PricingSection.tsx'), 'utf8');
const notesSection = readFileSync(join(SRC, 'components/NotesSection.tsx'), 'utf8');
const footer = readFileSync(join(SRC, 'components/SiteFooter.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const sectorsSrc = readFileSync(join(SRC, 'lib/sectors.ts'), 'utf8');
const guide = readFileSync(join(SRC, 'CompanionGuide.tsx'), 'utf8');
const indexHtml = readFileSync(join(ROOT, 'apps/marketing/index.html'), 'utf8');
const token = readFileSync(join(SRC, 'lib/replyPromise.ts'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');
const strippedApp = app.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const strippedCopy = copySrc.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');

test('reply promise: ONE shared token, used by every surface, published wording only', () => {
  // The token file is the single source: the published wording, both
  // languages, and no same-day wording (DESIGN.md §5.7.13 is unconfirmed).
  assert.ok(token.includes("ar: 'خلال يومي عمل'"), 'token must carry the published Arabic promise');
  assert.ok(token.includes("en: 'within 2 working days'"), 'token must carry the published English promise');
  assert.ok(!/في نفس اليوم|same working day|same day|9 الصبح|8 بالليل/.test(token), 'the unconfirmed same-day promise shipped in the token');
  // Every surface interpolates the token — form, success screen, FAQ,
  // guide (process + contact). Count the interpolation sites.
  const sites = [
    ['form line under the button', /enquiryReply: `[^`]*\$\{REPLY_PROMISE\.(ar|en)\}[^`]*`/],
    ['success screen', /enquirySuccessReply: `[^`]*\$\{REPLY_PROMISE\.(ar|en)\}[^`]*`/],
    ['FAQ breakage answer', /\['(?:لو السيستم وقف فجأة أعمل إيه\?|If the system suddenly stops, what do I do\?)', `[^`]*\$\{REPLY_PROMISE\.(ar|en)\}[^`]*`\]/],
  ];
  for (const [name, re] of sites) {
    assert.ok(re.test(copySrc), `${name} does not interpolate the reply-promise token`);
  }
  assert.ok(guide.includes('${REPLY_PROMISE.en}'), 'guide does not interpolate the English promise');
  assert.ok(guide.includes('${REPLY_PROMISE.ar}'), 'guide does not interpolate the Arabic promise');
  assert.ok(copySrc.includes('import { REPLY_PROMISE }'), 'lib/copy.ts does not import the token');
  assert.ok(guide.includes("import {REPLY_PROMISE} from './lib/replyPromise'"), 'guide does not import the token');
  // The literal wording appears in no rendered string outside the token
  // file — not in App.tsx, not in lib/copy.ts, not in the guide (comments
  // excluded: the token file's own header comment quotes it as a record).
  assert.ok(!strippedApp.includes('within 2 working days'), 'English promise restated outside the token (App.tsx)');
  assert.ok(!strippedApp.includes('خلال يومي عمل'), 'Arabic promise restated outside the token (App.tsx)');
  assert.ok(!strippedCopy.includes('within 2 working days'), 'English promise restated outside the token (lib/copy.ts)');
  assert.ok(!strippedCopy.includes('خلال يومي عمل'), 'Arabic promise restated outside the token (lib/copy.ts)');
  const strippedGuide = guide.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!strippedGuide.includes('within 2 working days'), 'English promise restated outside the token (guide)');
  assert.ok(!strippedGuide.includes('خلال يومي عمل'), 'Arabic promise restated outside the token (guide)');
  // The FAQ no longer promises "بنرد في ساعات الشغل" with no timeframe.
  assert.ok(!copySrc.includes('بنرد في ساعات الشغل'), 'FAQ still promises a reply "in working hours" with no timeframe');
  assert.ok(!copySrc.includes('We reply in working hours'), 'FAQ still promises a reply "in working hours" with no timeframe');
});

test('عامية pockets are gone: work intro, contact intro, comments, pricing + FAQ titles, meta description', () => {
  // Work intro + title, in عامية.
  assert.ok(copySrc.includes("workTitle: 'شغل تقدر تتأكد منه بنفسك.'"), 'Arabic work title is not عامية');
  assert.ok(copySrc.includes('مفيش عملاء مختلَقين، ولا شهادات مش قادرين نثبتها. دي أعمال حقيقية بأسمائها — افتحها وتأكد بنفسك.'), 'Arabic work intro is not عامية');
  assert.ok(!copySrc.includes('أعمال يمكنك التحقق منها.'), 'فصحى work title remains');
  assert.ok(!copySrc.includes('لا عملاء مختلَقين، ولا شهادات لا نستطيع إثباتها.'), 'فصحى work intro remains');
  // Pricing + FAQ titles, in عامية.
  assert.ok(copySrc.includes("pricingTitle: 'اعرف فئة سعرك قبل ما تقرر.'"), 'Arabic pricing title is not عامية');
  assert.ok(!copySrc.includes('بداية بتكلفة واضحة.'), 'فصحى pricing title remains');
  assert.ok(copySrc.includes("faqTitle: 'الأسئلة اللي بتدور في دماغك.'"), 'Arabic FAQ title is not عامية');
  assert.ok(!copySrc.includes('أسئلة مهمة وإجابات واضحة.'), 'فصحى FAQ title remains');
  // The entire comments block, in عامية.
  assert.ok(copySrc.includes("commentsEmpty: 'لسه مفيش تعليقات. اسأل سؤال — هيظهر بعد المراجعة.'"), 'comments empty state is not عامية');
  assert.ok(copySrc.includes("commentSent: 'شكرًا — تعليقك مستني المراجعة، وهيظهر بعد ما نوافق عليه.'"), 'comment sent state is not عامية');
  assert.ok(copySrc.includes("commentHint: 'التعليقات بتتراجع قبل ما تظهر. ومش محتاج حساب.'"), 'comment hint is not عامية');
  assert.ok(copySrc.includes("commentSend: 'ابعت التعليق'"), 'comment send button is not عامية');
  assert.ok(!copySrc.includes('لا توجد تعليقات بعد. اسأل سؤالاً — سيظهر بعد المراجعة.'), 'فصحى comments empty state remains');
  assert.ok(!copySrc.includes('شكراً — تعليقك بانتظار المراجعة وسيظهر بعد الموافقة عليه.'), 'فصحى comment sent state remains');
  assert.ok(!copySrc.includes('تُراجع التعليقات قبل ظهورها. لا حاجة إلى حساب.'), 'فصحى comment hint remains');
  assert.ok(!copySrc.includes("commentSend: 'أرسل التعليق'"), 'فصحى comment send button remains');
  // Contact intro, in عامية (and it carries the §5.1 fear line — see below).
  assert.ok(!copySrc.includes('احكِ لنا عن العمل الذي تريد تطويره، ونستكشف الحلول العملية معاً'), 'فصحى contact intro remains');
  // Meta description (and the OG/Twitter descriptions), in عامية.
  assert.ok(indexHtml.includes('جرّب ديمو شغّال قبل ما تقرر.'), 'meta description is not عامية');
  assert.ok(indexHtml.includes('جرّب ديمو شغّال معمول لشغلك قبل ما تقرر.'), 'OG description is not عامية');
  assert.ok(!indexHtml.includes('نموذجاً'), 'فصحى "نموذجاً" remains in the meta descriptions');
});

test('§5.1 fear line appears once, in the contact intro', () => {
  // DESIGN.md §5.1 names the line but no placement; it goes in the
  // contact intro — the moment the non-technical owner hesitates before
  // writing — once, not repeated in the pain turn (which already repeats
  // three times).
  const arLine = 'مش لازم تفهم في التكنولوجيا، ده شغلنا إحنا؛ إنت بس قولنا شغلك ماشي إزاي.';
  const enLine = 'you don’t need to understand the technology, that’s our job; just tell us how your business runs.';
  assert.ok(copySrc.includes(arLine), '§5.1 fear line missing (ar)');
  assert.ok(copySrc.includes(enLine), '§5.1 fear line missing (en)');
  assert.equal(copySrc.split(arLine).length - 1, 1, 'fear line must appear exactly once (ar)');
  assert.equal(copySrc.split(enLine).length - 1, 1, 'fear line must appear exactly once (en)');
  // It sits in the contact intro, not in the pain section.
  const contactText = copySrc.slice(copySrc.indexOf('contactText:'), copySrc.indexOf('contactText:') + 400);
  assert.ok(contactText.includes(arLine) || contactText.includes(enLine), 'fear line is not in the contact intro');
  // (App.tsx split step 8: the pain section lives in
  // components/PainSection.tsx now.)
  assert.ok(!pain.includes('مش لازم تفهم في التكنولوجيا'), 'fear line leaked into the pain section');
});

test('footer is the editorial moment (DESIGN.md §4.1.14)', () => {
  // The tagline set large in Arabic, the antenna-fold mark above it,
  // then one line — one named person + one number + one email — then
  // legal links and the motion toggle, quiet, underneath.
  // Wiring pin (App.tsx split step 5): App.tsx mounts the extracted
  // footer with copy + language + contact email.
  assert.ok(app.includes('<SiteFooter c={c} lang={lang} email={email} emailHref={emailHref} />'), 'App.tsx does not mount SiteFooter with copy, lang, email');
  // (App.tsx split step 5, PLAN.md §5: the footer markup moved to
  // components/SiteFooter.tsx — these assertions read that file now.)
  assert.ok(footer.includes('<AntennaMark className="footer-mark" />'), 'footer has no antenna-fold mark');
  assert.ok(footer.includes('<p className="footer-tagline">{c.foot}</p>'), 'footer tagline is not the large typographic moment');
  assert.ok(footer.includes('<p className="footer-contact">{c.founderName}'), 'footer contact line does not name the person');
  assert.ok(footer.includes('{whatsappNumber}'), 'footer contact line has no number');
  assert.ok(css.includes('.footer-tagline{font-size:clamp(34px,5vw,64px)'), 'footer tagline is not set large');
  assert.ok(css.includes('.footer-mark{'), 'footer mark is not styled');
  assert.ok(css.includes('.footer-contact{'), 'footer contact line is not styled');
  assert.ok(css.includes('.footer-quiet{'), 'footer quiet row is not styled');
  assert.ok(!/\.footer\{display:flex/.test(css), 'footer is still the old flex row');
  // All footer content is kept: logo, legal links, founder link,
  // WhatsApp, email, motion toggle, ©.
  assert.ok(footer.includes('<img src="/brand/logo.svg" alt="Lenu" width="110" />'), 'footer logo missing');
  assert.ok(footer.includes('<a href="#privacy">{c.privacy}</a>'), 'footer privacy link missing');
  assert.ok(footer.includes('<a href="#terms">{c.terms}</a>'), 'footer terms link missing');
  assert.ok(footer.includes('className="footer-motion"'), 'footer motion toggle missing');
  assert.ok(footer.includes('{`© ${new Date().getFullYear()} Lenu`}'), 'footer © missing');
});

test('section heads vary: work quiet, pricing inverted, FAQ big-statement', () => {
  // Work: no eyebrow, no antenna mark, h2 one scale down.
  assert.ok(!app.includes('className="work-eyebrow"'), 'work still carries the identical eyebrow');
  assert.ok(!app.includes('c.workEyebrow'), 'workEyebrow copy key remains');
  assert.ok(css.includes('.work h2{font-size:clamp(24px,2.6vw,32px)}'), 'work h2 is not the quiet scale');
  assert.ok(!css.includes('.work-eyebrow{'), 'work eyebrow rule remains in the CSS');
  // Pricing: the eyebrow keeps its mark, but the honesty furniture leads
  // and the h2 follows it as the lead-in to the engagements.
  assert.ok(pricingSection.includes('className="pricing-eyebrow"'), 'pricing lost its eyebrow');
  // (App.tsx split step 12: the pricing section lives in PricingSection.tsx now.)
  const pricing = pricingSection.slice(pricingSection.indexOf('<section id="pricing"'));
  assert.ok(pricing.indexOf('className="pricing-honesty"') < pricing.indexOf('id="pricing-title"'), 'pricing h2 still precedes the honesty furniture');
  assert.ok(pricing.indexOf('id="pricing-title"') < pricing.indexOf('className="pricing-list"'), 'pricing h2 must lead into the engagements');
  // FAQ: the eyebrow carries no antenna mark, and the h2 is one scale up.
  // (App.tsx split step 7: the FAQ section lives in FaqSection.tsx now.)
  assert.ok(faq.includes('<p className="faq-eyebrow">{c.faqEyebrow}</p>'), 'FAQ eyebrow still carries the antenna mark');
  assert.ok(css.includes('.faq h2{font-size:clamp(34px,4.5vw,56px)}'), 'FAQ h2 is not the big-statement scale');
  // The other heads are untouched: demos, services, process, notes,
  // founder still use the eyebrow + mark + h2 pattern.
  // (App.tsx split step 7: the founder head lives in FounderSection.tsx.
  // App.tsx split step 9: the demos head lives in DemosSection.tsx.
  // App.tsx split step 10: the services head lives in ServicesSection.tsx.
  // App.tsx split step 11: the process head lives in ProcessSection.tsx.
  // App.tsx split step 13: the notes head lives in NotesSection.tsx.)
  assert.ok(demos.includes('className="demo-eyebrow"'), 'demo-eyebrow changed — only work, pricing and FAQ heads vary in this slice');
  assert.ok(services.includes('className="services-eyebrow"'), 'services-eyebrow changed — only work, pricing and FAQ heads vary in this slice');
  assert.ok(processSection.includes('className="process-eyebrow"'), 'process-eyebrow changed — only work, pricing and FAQ heads vary in this slice');
  assert.ok(notesSection.includes('className="notes-eyebrow"'), 'notes-eyebrow changed — only work, pricing and FAQ heads vary in this slice');
  assert.ok(founder.includes('className="founder-eyebrow"'), 'founder-eyebrow changed — only work, pricing and FAQ heads vary in this slice');
});

test('process is one real drawn artefact: the handover note', () => {
  assert.ok(processSection.includes('className="process-artefact process-handover"'), 'handover artefact missing');
  assert.ok(!app.includes('process-intake') && !app.includes('process-before-after'), 'cut process artefacts remain');
  assert.ok(!app.includes('processIntake') && !app.includes('processBeforeAfter') && !copySrc.includes('processIntake') && !copySrc.includes('processBeforeAfter'), 'cut process copy keys remain');
  assert.ok(processSection.includes('<ProcessHandoverIllustration />'), 'drawn handover document does not render');
  assert.ok(css.includes('.process-document svg{'), 'drawn document is not styled');
  assert.ok(css.includes('.process-handover{grid-column:1/8'), 'handover must span 7/12 at the reading edge');
  const p = join(SRC, 'components/illustrations/ProcessHandover.tsx');
  assert.ok(existsSync(p), 'ProcessHandover.tsx missing');
  const svg = readFileSync(p, 'utf8');
  assert.equal((svg.match(/#E75A3D/g) || []).length, 1, 'handover drawing must have exactly one coral accent');
});

test('case notes: hcjohn link on the row, no repeated disclaimer', () => {
  // The live link is visible without expanding the row — as a sibling of
  // the row button, never inside it.
  assert.ok(workSection.includes('className="case-row-link"'), 'case-row link missing');
  assert.ok(workSection.includes("{n.href && !n.isDemo ? ("), 'row link must render only for notes with a live link that is not a demo');
  const rowLink = workSection.slice(workSection.indexOf('className="case-row-link"') - 200, workSection.indexOf('className="case-row-link"') + 300);
  assert.ok(rowLink.includes('href={n.href}'), 'row link does not link the note’s href');
  assert.ok(css.includes('.case-row-link a{'), 'row link is not styled');
  // The verbatim-identical "no measured figures" sentence is gone.
  assert.ok(!copySrc.includes('مفيش أرقام مقاسة منشورة.'), 'verbatim "no measured figures" sentence remains (ar)');
  assert.ok(!copySrc.includes('No measured figures are published.'), 'verbatim "no measured figures" sentence remains (en)');
});

test('sector dropdown covers all 15 demo sectors; short messages are accepted', () => {
  assert.ok(sectorsSrc.includes('const enquirySectors = sectors;'), 'sector dropdown is not the shared sector list');
  const sectorList = sectorsSrc.match(/const sectors = \[([^\]]+)\]/)?.[1] ?? '';
  for (const s of ['clinic', 'lab', 'furniture', 'education', 'real-estate', 'automotive', 'hotel', 'retail', 'gym', 'travel', 'pharmacy', 'restaurant', 'wedding', 'car-rental', 'printing']) {
    assert.ok(sectorList.includes(`'${s}'`), `demo sector not in the shared list: ${s}`);
  }
  // The message field has no min-10 rejection anywhere in the path.
  assert.ok(!app.includes('enquiryMessageError') && !copySrc.includes('enquiryMessageError'), 'message error key remains');
  assert.ok(!app.includes("blurEnquiryField('message'"), 'message blur validation remains');
  assert.ok(!app.includes('enquiryErrors.message'), 'message error state remains');
  // Submit maps a short message verbatim + a system note (API min-10 is
  // satisfied in-app, never by correcting the visitor).
  assert.ok(enquiryHook.includes("messageTrimmed.length < 10"), 'submit does not handle a short message');
  assert.ok(enquiryHook.includes("messageTrimmed + ' — طلب من الموقع.'"), 'short message is not kept verbatim with a system note');
});

test('no new facts, no changed figures: prices, split, fixes, care untouched', () => {
  for (const fig of ['6,000–12,000', '15,000–40,000', '500–1,200', '1,200–4,000', '50% للبدء و50% عند التسليم', '30 يوم إصلاحات بعد التسليم']) {
    assert.ok(copySrc.includes(fig), `published figure changed or missing: ${fig}`);
  }
  // The cut film files are GONE from public/brand/ (removed 2026-12-11,
  // refinement slice — 272KB dead deploy weight, unreferenced since the
  // film was cut; byte-identical originals preserved at
  // brand/motion/hello-human.mp4 and brand/motion/poster.png).
  assert.ok(!existsSync(join(ROOT, 'apps/marketing/public/brand/film-poster.png')), 'film-poster.png present — the cut film files must stay removed from public/brand/');
  assert.ok(!existsSync(join(ROOT, 'apps/marketing/public/brand/hello-human.mp4')), 'hello-human.mp4 present — the cut film files must stay removed from public/brand/');
});
