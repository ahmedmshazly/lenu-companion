import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Slice 11 — pricing, made legible (DESIGN.md §7 slice 11, §4.1.9, §5.5;
// RESEARCH_DESIGN principle 8; RESEARCH_CONTENT_COMMERCIAL §4). The
// SaaS-style 3-tier card grid is DELETED as a pattern. Three engagements
// named by outcome — outcome first, then description, then price, then
// what moves it, then what is not included, then the CTA (a conversation:
// WhatsApp with a prefilled draft, or the enquiry form — never a
// checkout). The honesty furniture sits next to the prices: illustrative
// label first, VAT next to every price figure, a "last reviewed" date
// (never a "valid until" date). Care is its own optional line per
// engagement. No "Most popular" badge, no monthly toggle, no feature
// checklist, no specificity switch, no inclusions list, no per-tier
// timeline — every one of those is unconfirmed (DESIGN.md §5.7) and is
// not guessed. Editorial composition: hairline rules, asymmetric
// 12-column layout. The section keeps id="pricing" and its nav position.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
// (App.tsx split step 12: the pricing section lives in
// components/PricingSection.tsx now — render/markup checks read it.)
const pricingSection = readFileSync(join(SRC, 'components/PricingSection.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const navSrc = readFileSync(join(SRC, 'lib/navigation.ts'), 'utf8');
const whatsappSrc = readFileSync(join(SRC, 'lib/whatsapp.ts'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');

function pricingCopyBlocks() {
  // Everything pricing lives between pricingEyebrow and faqTitle in each
  // language block (en first, then ar) — the key order is fixed so the
  // numeral audit can slice the region exactly.
  const starts = [...copySrc.matchAll(/pricingEyebrow:/g)].map((m) => m.index);
  assert.equal(starts.length, 2, 'pricing copy must exist in both languages (en + ar)');
  const blocks = starts.map((start) => {
    const end = copySrc.indexOf('faqTitle:', start);
    assert.ok(end !== -1, 'pricing copy block has no end');
    return copySrc.slice(start, end);
  });
  return blocks;
}

test('the old 3-card pricing grid is gone (source + CSS)', () => {
  assert.ok(!app.includes('className="pricing"'), 'old pricing grid markup remains in App.tsx');
  assert.ok(!app.includes('c.prices'), 'old prices tuple array remains in App.tsx');
  assert.ok(!app.includes('c.monthlyLabel'), 'old monthly care label remains in App.tsx');
  assert.ok(!app.includes('c.contactLabel'), 'old "Request a consultation" CTA remains in App.tsx');
  assert.ok(pricingSection.includes('className="pricing-list"'), 'new pricing list class missing');
  assert.ok(!/\.pricing\{/.test(css), 'old .pricing grid rule remains in the marketing CSS');
  assert.ok(!/\.pricing article\{/.test(css), 'old .pricing article card rule remains in the marketing CSS');
  assert.ok(!/\.pricing strong\{/.test(css), 'old .pricing strong rule remains in the marketing CSS');
  assert.ok(!css.includes('grid-template-columns:repeat(3,1fr)'), 'old 3-column pricing grid remains in the marketing CSS');
  assert.ok(!css.includes('repeat(4,1fr)'), 'old 4-column pricing grid remains in the marketing CSS');
});

test('#pricing anchor and nav position are kept', () => {
  // (App.tsx split step 12: the section is a mounted component now.)
  assert.ok(app.includes('<PricingSection c={c} lang={lang} />'), 'App.tsx must mount the pricing section');
  assert.ok(!app.includes('id="pricing"'), 'pricing section markup remains in App.tsx');
  assert.ok(!app.includes('className="pricing-list"'), 'pricing list markup remains in App.tsx');
  assert.ok(!app.includes('c.engagements.map'), 'engagements rendering remains in App.tsx');

  assert.ok(pricingSection.includes('id="pricing"'), 'the #pricing anchor must remain');
  // (App.tsx split step 7: the FAQ's `link === 'pricing'` literal moved
  // to FaqSection.tsx with the section — the nav entry is the real pin.)
  assert.ok(navSrc.includes("'pricing'"), 'pricing must remain in the section ids / nav');
  assert.ok(pricingSection.includes('className="wrap section pricing-section"'), 'the pricing section must keep its section wrapper');
  assert.ok(pricingSection.includes('aria-labelledby="pricing-title"'), 'the pricing section must label its heading');
  assert.ok(pricingSection.includes('className="pricing-eyebrow"'), 'the pricing section must carry the antenna-mark eyebrow');
});

test('three engagements, outcome first, in both languages', () => {
  const blocks = pricingCopyBlocks();
  for (const b of blocks) {
    assert.ok(b.includes('engagements: ['), 'engagements array missing from a language block');
  }
  // Arabic first: the outcome is the first thing read per engagement.
  assert.ok(blocks.some((b) => b.includes('صفحة تعرّف الناس بيك وتجيب لك عملاء.')), 'Presence outcome missing (ar)');
  assert.ok(blocks.some((b) => b.includes('نظام يظبّط المخزون والحسابات بدل الدفاتر.')), 'Operations outcome missing (ar)');
  assert.ok(blocks.some((b) => b.includes('شغل مستمر مع بعض: تطوير وتحسينات على مدار السنة.')), 'Partnership outcome missing (ar)');
  assert.ok(blocks.some((b) => b.includes('A page that introduces you to people and brings you customers.')), 'Presence outcome missing (en)');
  assert.ok(blocks.some((b) => b.includes('A system that organises stock and accounts instead of paper registers.')), 'Operations outcome missing (en)');
  assert.ok(blocks.some((b) => b.includes('Ongoing work together: development and improvements through the year.')), 'Partnership outcome missing (en)');
  // Rendered in order: outcome, description, price, levers, exclusions, care, CTA.
  assert.ok(pricingSection.includes('className="pricing-outcome"'), 'outcome must render as its own line');
  assert.ok(pricingSection.includes('className="pricing-details"'), 'levers + exclusions must render as a labelled list');
  assert.ok(pricingSection.includes('c.pricingLeversLabel'), 'levers label key missing');
  assert.ok(pricingSection.includes('c.pricingExclusionsLabel'), 'exclusions label key missing');
  assert.equal((pricingSection.match(/className="pricing-engagement"/g) || []).length, 1, 'engagements must render from the copy array');
  assert.equal((pricingSection.match(/c\.engagements\.map/g) || []).length, 1, 'engagements must render from the copy array');
});

test('price ranges are exactly the published provisional figures', () => {
  const blocks = pricingCopyBlocks();
  for (const b of blocks) {
    assert.ok(b.includes("'6,000–12,000'"), 'Presence range 6,000–12,000 missing');
    assert.ok(b.includes("'15,000–40,000'"), 'Operations range 15,000–40,000 missing');
    assert.ok(b.includes("'By scope'") || b.includes("'حسب النطاق'"), 'Partnership "by scope" missing');
    assert.ok(b.includes("'500–1,200"), 'Presence care 500–1,200 missing');
    assert.ok(b.includes("'1,200–4,000"), 'Operations care 1,200–4,000 missing');
  }
  // One-off, not monthly: the build price is a single payment.
  assert.ok(blocks.some((b) => b.includes('مرة واحدة')), 'Presence/Operations must be labelled one-off (ar)');
  assert.ok(blocks.some((b) => b.includes('one-off')), 'Presence/Operations must be labelled one-off (en)');
  // The price figure is the sanctioned action-colour use (DESIGN.md §2.2).
  assert.ok(css.includes('.pricing-price strong{font-size:clamp(29px,3vw,40px);font-weight:700;color:var(--color-text-action)'), 'the price figure must be set in the action colour');
});

test('honesty furniture: illustrative label first, VAT next to the prices, last reviewed — never valid until', () => {
  const blocks = pricingCopyBlocks();
  assert.ok(blocks.some((b) => b.includes('الأسعار دي استرشادية — تساعدك تعرف الفئة، ومش عرض سعر نهائي.')), 'illustrative label missing (ar)');
  assert.ok(blocks.some((b) => b.includes('These prices are indicative — they help you know the ballpark, not a final quote.')), 'illustrative label missing (en)');
  assert.ok(blocks.some((b) => b.includes('السعر النهائي بيتحدد بعد ما نشوف المطلوب بالظبط، وبيتكتب في عرض سعر قبل ما تدفع أي حاجة.')), 'final-price line missing (ar)');
  assert.ok(blocks.some((b) => b.includes('The final price is set once we understand exactly what you need, and written in a quote before you pay anything.')), 'final-price line missing (en)');
  // VAT: full line in the furniture AND a short tag under every price figure.
  assert.ok(blocks.some((b) => b.includes('الأسعار غير شاملة ضريبة القيمة المضافة 14%، وبتتضاف على الفاتورة.')), 'VAT note missing (ar)');
  assert.ok(blocks.some((b) => b.includes('Prices exclude 14% VAT, added to the invoice.')), 'VAT note missing (en)');
  assert.ok(blocks.some((b) => b.includes('غير شامل ضريبة القيمة المضافة 14%.')), 'VAT short tag missing (ar)');
  assert.ok(blocks.some((b) => b.includes('Excludes 14% VAT.')), 'VAT short tag missing (en)');
  assert.ok(pricingSection.includes('className="pricing-vat"'), 'the VAT short tag must render under the price figure');
  // Last reviewed, not valid until: no validity date is published anywhere.
  assert.ok(blocks.some((b) => b.includes('آخر مراجعة للأسعار: ديسمبر 2026.')), 'last-reviewed note missing (ar)');
  assert.ok(blocks.some((b) => b.includes('Prices last reviewed: December 2026.')), 'last-reviewed note missing (en)');
  for (const b of blocks) {
    assert.ok(!/valid until|صالح حتى|صالحة حتى/i.test(b), 'a "valid until" date must never be invented');
  }
});

test('care is its own optional line per engagement, separated by a hairline', () => {
  const blocks = pricingCopyBlocks();
  assert.ok(blocks.some((b) => b.includes('رعاية شهرية اختيارية:')), 'care must be labelled optional (ar)');
  assert.ok(blocks.some((b) => b.includes('Optional monthly care:')), 'care must be labelled optional (en)');
  assert.ok(pricingSection.includes('className="pricing-care"'), 'care must render as its own line');
  assert.ok(css.includes('.pricing-care{border-top:1px solid var(--color-line)'), 'care must be separated by a hairline, not hidden inside the price');
  assert.ok(blocks.some((b) => b.includes('الرعاية اختيارية في كل باقة. من غيرها النظام يفضل شغال.')), 'without-care line missing (ar)');
  assert.ok(blocks.some((b) => b.includes('Care is optional on every engagement. Without it, the system keeps working.')), 'without-care line missing (en)');
});

test('pricing FAQ underneath: what moves it, what is excluded, payment, scope change', () => {
  const blocks = pricingCopyBlocks();
  assert.ok(pricingSection.includes('className="pricing-faq"'), 'pricing FAQ must render under the engagements');
  assert.ok(blocks.some((b) => b.includes('إيه اللي بيحرّك السعر؟')), 'pricing FAQ must ask what moves the price (ar)');
  assert.ok(blocks.some((b) => b.includes('What moves the price?')), 'pricing FAQ must ask what moves the price (en)');
  assert.ok(blocks.some((b) => b.includes('إيه اللي مش شامل في السعر؟')), 'pricing FAQ must ask what is excluded (ar)');
  assert.ok(blocks.some((b) => b.includes('What is not included in the price?')), 'pricing FAQ must ask what is excluded (en)');
  assert.ok(blocks.some((b) => b.includes('الدفع إزاي؟')), 'pricing FAQ must ask how payment works (ar)');
  assert.ok(blocks.some((b) => b.includes('How does payment work?')), 'pricing FAQ must ask how payment works (en)');
  assert.ok(blocks.some((b) => b.includes('لو المطلوب اتغيّر بعد ما اتفقنا؟')), 'pricing FAQ must ask what happens if the scope changes (ar)');
  assert.ok(blocks.some((b) => b.includes('What happens if the scope changes?')), 'pricing FAQ must ask what happens if the scope changes (en)');
  // Payment is the already-published split, confirmed in writing — not the
  // milestone proposal (DESIGN.md §5.7.3, unconfirmed).
  assert.ok(blocks.some((b) => b.includes('عادة 50% للبدء و50% عند التسليم')), 'payment answer must keep the published 50/50 split (ar)');
  assert.ok(blocks.some((b) => b.includes('Usually 50% to start and 50% on delivery')), 'payment answer must keep the published 50/50 split (en)');
  assert.equal((pricingSection.match(/c\.pricingFaq\.map/g) || []).length, 1, 'pricing FAQ must render from the copy array');
});

test('CTA is a conversation: WhatsApp per engagement + enquiry form — never a checkout', () => {
  assert.ok(whatsappSrc.includes('function engagementWhatsApp'), 'per-engagement WhatsApp helper missing');
  assert.ok(pricingSection.includes('engagementWhatsApp(e, lang)'), 'engagement CTA must use the WhatsApp helper');
  assert.ok(whatsappSrc.includes('سلام، عايز أتكلم عن باقة'), 'WhatsApp draft must name the engagement (ar)');
  assert.ok(whatsappSrc.includes('I would like to talk about'), 'WhatsApp draft must name the engagement (en)');
  assert.ok(pricingSection.includes('className="pricing-cta"'), 'WhatsApp CTA must render per engagement');
  assert.ok(pricingSection.includes('<a href="#contact">{c.pricingCtaAlt}'), 'enquiry-form link must sit next to the WhatsApp CTA');
  for (const b of pricingCopyBlocks()) {
    assert.ok(!/Buy now|اشترِ الآن|Most popular|الأكثر شيوعاً|الأكثر طلباً/i.test(b), 'no badge, no checkout CTA in pricing copy');
  }
  // (The slice-11 JSX comment names the badge only to forbid it; the
  // rendered copy must never carry one.)
  assert.ok(!/className="[^"]*most-popular[^"]*"/i.test(app), 'no "Most popular" badge class anywhere in App.tsx');
});

test('editorial composition: asymmetric 12-column layout, hairlines, one column on phone', () => {
  assert.ok(css.includes('.pricing-engagement{display:grid;grid-template-columns:repeat(12,1fr)'), 'engagements must be a 12-column grid');
  assert.ok(css.includes('.pricing-main{grid-column:1/8'), 'outcome + levers must span 7/12 at the reading edge');
  assert.ok(css.includes('.pricing-side{grid-column:9/13'), 'price + care + CTA must span 5/12, offset to the far side');
  assert.ok(css.includes('.pricing-list{border-top:1px solid var(--color-line)'), 'engagements must be separated by hairline rules');
  assert.ok(css.includes('.pricing-engagement{display:grid;grid-template-columns:repeat(12,1fr);gap:var(--space-6);border-bottom:1px solid var(--color-line)'), 'each engagement must end in a hairline rule');
  assert.ok(!/\.pricing-engagement\{[^}]*border:1px solid/.test(css), 'no engagement may be a bordered card');
  assert.ok(!/\.pricing-engagement\{[^}]*background:/.test(css), 'no engagement may carry a card background');
  assert.ok(css.includes('.pricing-engagement{grid-template-columns:1fr}'), 'engagements must collapse to one column at 880px');
  assert.ok(css.includes('.pricing-details{grid-template-columns:1fr}'), 'levers/exclusions must stack at 880px');
});

test('unconfirmed design details are not shipped as fact', () => {
  const blocks = pricingCopyBlocks();
  for (const b of blocks) {
    // §5.7.1 tier inclusions: no inclusions list is published.
    assert.ok(!b.includes('pricingIncluded'), 'an inclusions list must not ship unconfirmed');
    assert.ok(!/included:/i.test(b), 'no inclusions wording in pricing copy');
    // §5.7.4 timelines: no per-tier delivery time.
    assert.ok(!/أسبوع|10 أيام|week|days/i.test(b), 'no per-tier timeline in pricing copy');
    // §5.7.9 most common starting point: no quiet-peach highlight claim.
    assert.ok(!/الأكثر شيوعاً|most common/i.test(b), 'no "most common" claim in pricing copy');
    // §5.7.10 booking switch: no with/without-booking price switch.
    assert.ok(!/with booking|without booking|مع حجز|من غير حجز/i.test(b), 'no booking specificity switch in pricing copy');
    // No monthly toggle, no feature checklist.
    assert.ok(!/monthly|شهري\/سنوي|toggle/i.test(b.replace(/رعاية شهرية اختيارية:/g, '').replace(/Optional monthly care:/g, '')), 'no monthly toggle in pricing copy');
    // No city-origin claim about Ahmed anywhere in the pricing copy.
    for (const s of ['from Sohag', 'from Asyut', 'من سوهاج', 'من أسيوط']) {
      assert.ok(!b.includes(s), `origin claim in pricing copy: ${s}`);
    }
  }
});

test('numeral audit: every digit in the pricing copy is a published figure', () => {
  // Published figures only (task brief + currently-published copy):
  // Presence 6,000–12,000 + care 500–1,200; Operations 15,000–40,000 +
  // care 1,200–4,000; Partnership by scope; VAT 14% (furniture line +
  // per-price short tag); payment 50% + 50%; last reviewed December 2026.
  const expected = ['6,000', '12,000', '500', '1,200', '15,000', '40,000', '1,200', '4,000', '14', '14', '2026', '50', '50'].sort();
  for (const b of pricingCopyBlocks()) {
    const digits = [...b.matchAll(/\d[\d,]*/g)].map((m) => m[0]).sort();
    assert.deepEqual(digits, expected, `no invented numbers allowed in pricing copy; found digits: ${digits.join(', ')}`);
  }
});
