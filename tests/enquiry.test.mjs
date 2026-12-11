import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Enquiry system, rebuilt (DESIGN.md §5.6, §7 slice 9;
// RESEARCH_CONTENT_COMMERCIAL §§2.3, 3.2–3.4). Static source checks:
// four fields only, blur validation in عامية, WhatsApp escape hatch on
// the form / success / every error state, mascot focus/delight/oops
// wiring, reference + lookup against the existing API endpoints, and the
// API contract satisfied inside the marketing app (the API is untouched).
// Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const componentsCss = readFileSync(join(SRC, 'components.css'), 'utf8');
const api = readFileSync(join(ROOT, 'apps/api/index.mjs'), 'utf8');

function fnBody(src, start) {
  const i = src.indexOf(start);
  assert.ok(i >= 0, `${start} not found`);
  const next = src.indexOf('\n  async function ', i + 1);
  const end = src.indexOf('\n  return (', i);
  const cut = [next, end].filter((x) => x > i);
  return src.slice(i, Math.min(...cut));
}

test('the form has exactly the design’s four fields — business and budget are gone', () => {
  for (const f of ['name="name"', 'name="phone"', 'name="sector"', 'name="message"']) {
    assert.ok(app.includes(f), `enquiry form is missing field ${f}`);
  }
  assert.ok(!app.includes('name="business"'), 'old business-name field still in App.tsx');
  assert.ok(!app.includes('name="budget"'), 'old budget field still in App.tsx');
  assert.ok(!app.includes('enquiryBusiness'), 'enquiryBusiness copy key still in App.tsx');
  assert.ok(!app.includes('enquiryBudget'), 'enquiryBudget copy key still in App.tsx');
  assert.ok(!app.includes('budgetLabel'), 'budgetLabel table still in App.tsx');
  // Phase Q R2 — the sector dropdown covers ALL 15 demo sectors, not the
  // design's seven: it is the shared API sector list itself (the 15 demo
  // sectors plus `other`). A sector must never exist in the demos and be
  // missing from the form.
  assert.ok(app.includes('const enquirySectors = sectors;'), 'sector dropdown is not the shared API sector list');
  assert.ok(app.includes('enquirySectors.map((s)'), 'sector select does not use enquirySectors');
  for (const s of ['clinic', 'lab', 'furniture', 'education', 'real-estate', 'automotive', 'hotel', 'retail', 'gym', 'travel', 'pharmacy', 'restaurant', 'wedding', 'car-rental', 'printing']) {
    assert.ok(app.includes(`'${s}'`), `demo sector missing from the sector list: ${s}`);
  }
  assert.ok(app.includes("'other'"), 'the `other` escape hatch must remain in the sector list');
});

test('validation runs on blur, in عامية, and never wipes input on error', () => {
  assert.ok(app.includes('blurEnquiryField'), 'no blur-validation handler');
  assert.ok(app.includes("onBlur={(e) => blurEnquiryField('name', e.currentTarget.value)}"), 'name field has no blur validation');
  assert.ok(app.includes("onBlur={(e) => blurEnquiryField('phone', e.currentTarget.value)}"), 'phone field has no blur validation');
  assert.ok(app.includes('noValidate'), 'form does not disable native validation (native bubbles would replace the عامية errors)');
  // Inline errors name the problem and the fix, in the visitor's words.
  assert.ok(app.includes("enquiryNameError: 'اكتب اسمك عشان نعرف نرد عليك باسمك.'"), 'Arabic name error is not the design’s copy');
  assert.ok(app.includes("enquiryPhoneError: 'الرقم ده شكله ناقص — اكتب رقم موبايل مصري 11 رقم، زي 01xxxxxxxxx.'"), 'Arabic phone error is not the design’s copy');
  // Phase Q R2 — the message field has NO validation: it is labelled
  // optional and it is optional. No message error key, no message blur
  // validation, no aria-invalid on the textarea — a short message is
  // accepted, never an error.
  assert.ok(!app.includes('enquiryMessageError'), 'message error key still in App.tsx');
  assert.ok(!app.includes("blurEnquiryField('message'"), 'message field still has blur validation');
  assert.ok(!app.includes("enquiryErrors.message"), 'message field still carries an error state');
  // The form is reset only after a successful submit — never on error.
  const submit = fnBody(app, 'async function submitEnquiry');
  assert.equal((submit.match(/\.reset\(\)/g) || []).length, 1, 'submitEnquiry must reset exactly once (on success)');
  const catchBlock = submit.slice(submit.indexOf('} catch {'));
  assert.ok(!catchBlock.includes('.reset()'), 'submitEnquiry resets the form on failure');
  // Errors are tied to their fields for assistive tech.
  assert.ok(app.includes('aria-invalid={enquiryErrors.name'), 'name field has no aria-invalid');
  assert.ok(app.includes('aria-describedby={enquiryErrors.phone'), 'phone field has no aria-describedby');
});

test('phone is validated as an Egyptian mobile — 11 digits starting 01', () => {
  // Phase Q R1: the rule lives in lib/phone.ts (exported, behaviourally
  // tested in phase-q-r1.test.mjs) — App.tsx imports it, it is not inline.
  const phone = readFileSync(join(SRC, 'lib/phone.ts'), 'utf8');
  assert.ok(phone.includes('/^01[0-9]{9}$/'), 'Egyptian mobile rule (11 digits, 01…) not found');
  assert.ok(phone.includes("local.startsWith('+20')"), '+20 spelling is not normalised to 01…');
  assert.ok(phone.includes("local.startsWith('0020')"), '0020 spelling is not normalised to 01…');
  assert.ok(phone.includes('٠-٩'), 'Arabic-Indic digits are not normalised to 01…');
  assert.ok(app.includes('inputMode="tel"'), 'phone field does not open the numeric keypad');
  assert.ok(app.includes('enquiryPhoneError'), 'phone error key missing');
});

test('the WhatsApp escape hatch is on the form, the success state, and every error state', () => {
  assert.ok(app.includes("enquiryWhatsAppInstead: 'أو ابعت لنا على واتساب على طول:'"), 'Arabic escape-hatch line missing');
  assert.ok(app.includes("enquiryWhatsAppInstead: 'Or message us on WhatsApp instead:'"), 'English escape-hatch line missing');
  assert.ok(app.includes('<p className="enquiry-whatsapp">{c.enquiryWhatsAppInstead}'), 'escape hatch is not rendered on the form');
  assert.ok(app.includes('whatsappEnquiry'), 'pre-filled WhatsApp link (visitor sends it themself) missing');
  // Success repeats the WhatsApp link, next to the reference.
  const success = app.slice(app.indexOf('enquiry-success" role="status"'), app.indexOf('enquiry-success" role="status"') + 800);
  assert.ok(success.includes('href={whatsapp}'), 'success state does not repeat the WhatsApp link');
  // Send failure names WhatsApp with the number and links to it — both
  // the generic failure and the timeout state (Phase Q R1).
  assert.ok(app.includes('01554684553'), 'failure copy does not carry the WhatsApp number');
  assert.ok(app.includes("{enquiry.error === 'failed' ? <p role=\"alert\">{c.enquiryFailed} <a href={whatsapp}>"), 'failure state has no WhatsApp link');
  assert.ok(app.includes("{enquiry.error === 'timeout' ? <p role=\"alert\">{c.enquiryTimeout} <a href={whatsapp}>"), 'timeout state has no WhatsApp link');
  // No-API is a WhatsApp card, not a paragraph.
  assert.ok(app.includes('className="enquiry-noapi"'), 'no-API WhatsApp card missing');
  assert.ok(app.includes('href={whatsappEnquiry}>{c.whatsappLabel}'), 'no-API card has no WhatsApp button');
  // Lookup errors point to WhatsApp too.
  assert.ok(app.includes("{lookup.error === 'notfound' ? <p role=\"alert\">{c.lookupNotFound} <a href={whatsapp}>"), 'lookup not-found has no WhatsApp link');
  assert.ok(app.includes("{lookup.error === 'failed' ? <p role=\"alert\">{c.lookupFailed} <a href={whatsapp}>"), 'lookup failed has no WhatsApp link');
  // The reference is never put into a WhatsApp message (needs Ahmed's
  // explicit approval for that specific message — not given here).
  const prefill = app.slice(app.indexOf('const whatsappEnquiry ='), app.indexOf('const whatsappEnquiry =') + 300);
  assert.ok(!/reference|LN-/.test(prefill), 'prefilled WhatsApp text mentions a reference');
});

test('the reply promise is the published one (2 working days) — the design’s same-day promise is unconfirmed (§5.7.13)', () => {
  // Phase Q R2 — the promise is ONE shared token (lib/replyPromise.ts):
  // the published wording lives there and nowhere else as a rendered
  // string. App.tsx interpolates it in the form line and the success
  // screen; the literal must not appear in App.tsx outside comments.
  const token = readFileSync(join(SRC, 'lib/replyPromise.ts'), 'utf8');
  assert.ok(token.includes("ar: 'خلال يومي عمل'"), 'token must carry the published Arabic promise');
  assert.ok(token.includes("en: 'within 2 working days'"), 'token must carry the published English promise');
  assert.ok(!/في نفس اليوم|same working day|same day/.test(token), 'the unconfirmed same-day promise shipped as fact');
  assert.ok(app.includes('import { REPLY_PROMISE }'), 'App.tsx does not import the reply-promise token');
  assert.ok(app.includes('enquiryReply: `'), 'form reply line does not interpolate the token');
  assert.ok(app.includes('enquirySuccessReply: `'), 'success reply line does not interpolate the token');
  assert.ok(app.includes('${REPLY_PROMISE.ar}'), 'Arabic reply line does not interpolate the token');
  assert.ok(app.includes('${REPLY_PROMISE.en}'), 'English reply line does not interpolate the token');
  // The literal wording lives in the token file and nowhere else as a
  // rendered string in App.tsx — not even in a comment.
  assert.ok(!app.includes('within 2 working days'), 'the English promise is restated outside the token (App.tsx)');
  assert.ok(!app.includes('خلال يومي عمل'), 'the Arabic promise is restated outside the token (App.tsx)');
});

test('the mascot is wired into the enquiry flow — focus / delight / oops', () => {
  assert.ok(app.includes('<Mascot state={enquiryMascotState}'), 'enquiry does not render the mascot with the parent-owned state');
  assert.ok(app.includes("lookAt={enquiryMascotState === 'focus' ? enquiryFocus : null}"), 'mascot is not given lookAt in focus state');
  assert.ok(app.includes("enquiry.reference || lookup.result ? 'delight'"), 'mascot does not show delight on success');
  assert.ok(app.includes("enquiryHasError ? 'oops'"), 'mascot does not show oops on error');
  assert.ok(app.includes("enquiryFocus ? 'focus' : 'follow'"), 'mascot does not show focus while a field has focus');
  // focus aims at the focused field's inline-start third (viewport coords).
  assert.ok(app.includes('getBoundingClientRect()'), 'focus aim does not measure the focused field');
  assert.ok(app.includes('r.right - r.width / 6'), 'focus aim does not use the inline-start third in RTL');
  assert.ok(app.includes('r.left + r.width / 6'), 'focus aim does not use the inline-start third in LTR');
  // The mascot sits in the flow next to the heading — never overlapping.
  assert.ok(app.includes('<div className="enquiry-mascot">'), 'enquiry mascot container missing');
  assert.ok(componentsCss.includes('.enquiry-mascot{width:72px'), 'enquiry mascot has no small in-flow size rule');
});

test('submit returns a reference and the lookup keeps working against the existing endpoints', () => {
  const submit = fnBody(app, 'async function submitEnquiry');
  assert.ok(submit.includes("fetchJson(apiUrl + '/v1/public/leads'"), 'submit does not POST to /v1/public/leads');
  assert.ok(submit.includes("method: 'POST'"), 'submit is not a POST');
  assert.ok(submit.includes('d.reference'), 'submit does not keep the returned reference');
  assert.ok(app.includes('enquirySuccessRef'), 'success state does not show the reference');
  const lookup = fnBody(app, 'async function submitLookup');
  assert.ok(lookup.includes("fetchJson(apiUrl + '/v1/public/leads/' + encodeURIComponent(reference)"), 'lookup does not GET /v1/public/leads/:reference');
  assert.ok(lookup.includes("'?phone=' + encodeURIComponent(phone)"), 'lookup does not pass the phone');
  // The five API statuses map to the design's four display states (§5.6).
  for (const s of ['وصلنا طلبك', 'بنتواصل معاك', 'بعتنا لك الديمو', 'تم الاتفاق', 'مغلق — لم يتم الاتفاق']) {
    assert.ok(app.includes(s), `lookup display state missing: ${s}`);
  }
  for (const s of ['We received your enquiry', 'We are in touch with you', 'We sent you the demo', 'Agreed', 'Closed — no agreement']) {
    assert.ok(app.includes(s), `lookup display state missing: ${s}`);
  }
});

test('the API contract is satisfied inside the marketing app — the API is untouched', () => {
  // The API still requires business (min 2) and message (min 10).
  assert.ok(api.includes('business:z.string().trim().min(2).max(120)'), 'API no longer requires business — contract assumption broken');
  assert.ok(api.includes('message:z.string().trim().min(10).max(1000)'), 'API no longer requires message (min 10) — contract assumption broken');
  const submit = fnBody(app, 'async function submitEnquiry');
  // Budget is omitted (optional in the API); business comes from the
  // sector label, never from a form field the visitor no longer sees.
  assert.ok(!submit.includes('budget:'), 'submit still sends a budget');
  assert.ok(submit.includes('sectorLabel.ar[sectorValue]'), 'submit does not derive business from the sector label');
  assert.ok(submit.includes("'غير محدد'"), 'submit has no fallback business value for an unpicked sector');
  // An empty message becomes a system note — never a fabricated message.
  assert.ok(submit.includes("'طلب من الموقع — بدون تفاصيل إضافية.'"), 'empty message has no system-note fallback');
  // Phase Q R2 — a short message is accepted, never an error: it is sent
  // verbatim with a system note appended, so the visitor's own words are
  // kept and the API's 10-char minimum is met by the system note.
  assert.ok(submit.includes("messageTrimmed.length < 10"), 'submit does not handle a short message');
  assert.ok(submit.includes("messageTrimmed + ' — طلب من الموقع.'"), 'short message is not sent verbatim with a system note appended');
  assert.ok(!submit.includes('enquiryMessageError'), 'submit still references the deleted message error');
  // The lookup normalises the phone the same way as the submit.
  const lookupFn = fnBody(app, 'async function submitLookup');
  assert.ok(lookupFn.includes('normalizeEgyptianPhone'), 'lookup does not normalise the phone like the submit does');
});
