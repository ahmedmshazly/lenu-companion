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
const enquiryHook = readFileSync(join(SRC, 'lib/useEnquiry.ts'), 'utf8');
const notesHook = readFileSync(join(SRC, 'lib/useNotes.ts'), 'utf8');
const contact = readFileSync(join(SRC, 'components/ContactSection.tsx'), 'utf8');
const postDetail = readFileSync(join(SRC, 'components/PostDetailView.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const sectorsSrc = readFileSync(join(SRC, 'lib/sectors.ts'), 'utf8');
const componentsCss = readFileSync(join(SRC, 'components.css'), 'utf8');
const api = readFileSync(join(ROOT, 'apps/api/index.mjs'), 'utf8');

function fnBody(src, start) {
  const i = src.indexOf(start);
  assert.ok(i >= 0, `${start} not found`);
  const next = src.indexOf('\n  async function ', i + 1);
  const end = Math.max(src.indexOf('\n  return (', i), src.indexOf('\n  return {', i));
  const cut = [next, end].filter((x) => x > i);
  return src.slice(i, Math.min(...cut));
}

test('the form has exactly the design’s four fields — business and budget are gone', () => {
  for (const f of ['name="name"', 'name="phone"', 'name="sector"', 'name="message"']) {
    assert.ok(contact.includes(f), `enquiry form is missing field ${f}`);
  }
  assert.ok(!app.includes('name="business"'), 'old business-name field still in App.tsx');
  assert.ok(!app.includes('name="budget"'), 'old budget field still in App.tsx');
  assert.ok(!app.includes('enquiryBusiness') && !copySrc.includes('enquiryBusiness'), 'enquiryBusiness copy key still present');
  assert.ok(!app.includes('enquiryBudget') && !copySrc.includes('enquiryBudget'), 'enquiryBudget copy key still present');
  assert.ok(!app.includes('budgetLabel') && !copySrc.includes('budgetLabel'), 'budgetLabel table still present');
  // Phase Q R2 — the sector dropdown covers ALL 15 demo sectors, not the
  // design's seven: it is the shared API sector list itself (the 15 demo
  // sectors plus `other`). A sector must never exist in the demos and be
  // missing from the form.
  assert.ok(sectorsSrc.includes('const enquirySectors = sectors;'), 'sector dropdown is not the shared API sector list');
  assert.ok(contact.includes('enquirySectors.map((s)'), 'sector select does not use enquirySectors');
  for (const s of ['clinic', 'lab', 'furniture', 'education', 'real-estate', 'automotive', 'hotel', 'retail', 'gym', 'travel', 'pharmacy', 'restaurant', 'wedding', 'car-rental', 'printing']) {
    assert.ok(sectorsSrc.includes(`'${s}'`), `demo sector missing from the sector list: ${s}`);
  }
  assert.ok(sectorsSrc.includes("'other'"), 'the `other` escape hatch must remain in the sector list');
});

test('validation runs on blur, in عامية, and never wipes input on error', () => {
  assert.ok(app.includes('useEnquiry(apiUrl, c)'), 'App.tsx does not use the enquiry hook');
  assert.ok(enquiryHook.includes('blurEnquiryField'), 'no blur-validation handler');
  assert.ok(contact.includes("onBlur={(e) => onBlurEnquiryField('name', e.currentTarget.value)}"), 'name field has no blur validation');
  assert.ok(contact.includes("onBlur={(e) => onBlurEnquiryField('phone', e.currentTarget.value)}"), 'phone field has no blur validation');
  assert.ok(contact.includes('noValidate'), 'form does not disable native validation (native bubbles would replace the عامية errors)');
  // Inline errors name the problem and the fix, in the visitor's words.
  assert.ok(copySrc.includes("enquiryNameError: 'اكتب اسمك عشان نعرف نرد عليك باسمك.'"), 'Arabic name error is not the design’s copy');
  assert.ok(copySrc.includes("enquiryPhoneError: 'الرقم ده شكله ناقص — اكتب رقم موبايل مصري 11 رقم، زي 01xxxxxxxxx.'"), 'Arabic phone error is not the design’s copy');
  // Phase Q R2 — the message field has NO validation: it is labelled
  // optional and it is optional. No message error key, no message blur
  // validation, no aria-invalid on the textarea — a short message is
  // accepted, never an error.
  assert.ok(!app.includes('enquiryMessageError') && !copySrc.includes('enquiryMessageError'), 'message error key still present');
  assert.ok(!contact.includes("onBlurEnquiryField('message'"), 'message field still has blur validation');
  assert.ok(!contact.includes("enquiryErrors.message"), 'message field still carries an error state');
  // The form is reset only after a successful submit — never on error.
  const submit = fnBody(enquiryHook, 'async function submitEnquiry');
  assert.equal((submit.match(/\.reset\(\)/g) || []).length, 1, 'submitEnquiry must reset exactly once (on success)');
  const catchBlock = submit.slice(submit.indexOf('} catch {'));
  assert.ok(!catchBlock.includes('.reset()'), 'submitEnquiry resets the form on failure');
  // Errors are tied to their fields for assistive tech.
  assert.ok(contact.includes('aria-invalid={enquiryErrors.name'), 'name field has no aria-invalid');
  assert.ok(contact.includes('aria-describedby={enquiryErrors.phone'), 'phone field has no aria-describedby');
});

test('phone is validated as an Egyptian mobile — 11 digits starting 01', () => {
  // Phase Q R1: the rule lives in lib/phone.ts (exported, behaviourally
  // tested in phase-q-r1.test.mjs) — App.tsx imports it, it is not inline.
  const phone = readFileSync(join(SRC, 'lib/phone.ts'), 'utf8');
  assert.ok(phone.includes('/^01[0-9]{9}$/'), 'Egyptian mobile rule (11 digits, 01…) not found');
  assert.ok(phone.includes("local.startsWith('+20')"), '+20 spelling is not normalised to 01…');
  assert.ok(phone.includes("local.startsWith('0020')"), '0020 spelling is not normalised to 01…');
  assert.ok(phone.includes('٠-٩'), 'Arabic-Indic digits are not normalised to 01…');
  assert.ok(contact.includes('inputMode="tel"'), 'phone field does not open the numeric keypad');
  assert.ok(contact.includes('enquiryPhoneError'), 'phone error key missing');
});

test('the WhatsApp escape hatch is on the form, the success state, and every error state', () => {
  assert.ok(copySrc.includes("enquiryWhatsAppInstead: 'أو ابعت لنا على واتساب على طول:'"), 'Arabic escape-hatch line missing');
  assert.ok(copySrc.includes("enquiryWhatsAppInstead: 'Or message us on WhatsApp instead:'"), 'English escape-hatch line missing');
  assert.ok(contact.includes('<p className="enquiry-whatsapp">{c.enquiryWhatsAppInstead}'), 'escape hatch is not rendered on the form');
  assert.ok(contact.includes('whatsappEnquiry'), 'pre-filled WhatsApp link (visitor sends it themself) missing');
  // Success repeats the WhatsApp link, next to the reference.
  const success = contact.slice(contact.indexOf('enquiry-success" role="status"'), contact.indexOf('enquiry-success" role="status"') + 800);
  assert.ok(success.includes('href={whatsapp}'), 'success state does not repeat the WhatsApp link');
  // Send failure names WhatsApp with the number and links to it — both
  // the generic failure and the timeout state (Phase Q R1).
  // The number is the real Lenu number (+20 115 468 4553 → local
  // 01154684553); the old 01554684553 was a wrong number in the copy.
  assert.ok(copySrc.includes('01154684553'), 'failure copy does not carry the WhatsApp number');
  assert.ok(!copySrc.includes('01554684553'), 'failure copy still carries the wrong WhatsApp number 01554684553');
  assert.ok(contact.includes("{enquiry.error === 'failed' ? <p role=\"alert\">{c.enquiryFailed} <a href={whatsapp}>"), 'failure state has no WhatsApp link');
  assert.ok(contact.includes("{enquiry.error === 'timeout' ? <p role=\"alert\">{c.enquiryTimeout} <a href={whatsapp}>"), 'timeout state has no WhatsApp link');
  // Phase Q leftover (PLAN.md §5) — the 429 and 400 states are WhatsApp
  // escape hatches too: a rate-limited visitor is sent to WhatsApp now,
  // not left retrying a limit that will fail again.
  assert.ok(contact.includes("{enquiry.error === 'ratelimited' ? <p role=\"alert\">{c.enquiryRateLimited} <a href={whatsapp}>"), 'rate-limited state has no WhatsApp link');
  assert.ok(contact.includes("{enquiry.error === 'invalid' ? <p role=\"alert\">{c.enquiryInvalid} <a href={whatsapp}>"), 'invalid-details state has no WhatsApp link');
  // No-API is a WhatsApp card, not a paragraph.
  assert.ok(contact.includes('className="enquiry-noapi"'), 'no-API WhatsApp card missing');
  assert.ok(contact.includes('href={whatsappEnquiry}>{c.whatsappLabel}'), 'no-API card has no WhatsApp button');
  // Lookup errors point to WhatsApp too.
  assert.ok(contact.includes("{lookup.error === 'notfound' ? <p role=\"alert\">{c.lookupNotFound} <a href={whatsapp}>"), 'lookup not-found has no WhatsApp link');
  assert.ok(contact.includes("{lookup.error === 'failed' ? <p role=\"alert\">{c.lookupFailed} <a href={whatsapp}>"), 'lookup failed has no WhatsApp link');
  assert.ok(contact.includes("{lookup.error === 'ratelimited' ? <p role=\"alert\">{c.lookupRateLimited} <a href={whatsapp}>"), 'lookup rate-limited has no WhatsApp link');
  // The reference is never put into a WhatsApp message (needs Ahmed's
  // explicit approval for that specific message — not given here).
  const prefill = contact.slice(contact.indexOf('const whatsappEnquiry ='), contact.indexOf('const whatsappEnquiry =') + 300);
  assert.ok(!/reference|LN-/.test(prefill), 'prefilled WhatsApp text mentions a reference');
});

test('429 and 400 branch into their own error states — never the generic “connection weak” failure', () => {
  // The API's public rate limits are real: 3 enquiry submissions and 10
  // lookups per hour per IP. A Zod validation failure is a 400 on this
  // API — its error handler maps ZodError to 400, and it never returns
  // 422 — so the client branches on 429 and 400, not 422.
  assert.ok(api.includes("throw fail(429,'Too many submissions."), 'API has no 429 on public lead submissions');
  assert.ok(api.includes("throw fail(429,'Too many lookups."), 'API has no 429 on public lookups');
  assert.ok(api.includes('err instanceof z.ZodError?400'), 'API does not map Zod errors to 400');
  assert.ok(!/fail\(422/.test(api), 'API returns a 422 somewhere — the client branches on the wrong status');
  const submit = fnBody(enquiryHook, 'async function submitEnquiry');
  const submitCatch = submit.slice(submit.indexOf('} catch (err) {'));
  assert.ok(submitCatch.includes("err.status === 429 ? 'ratelimited'"), 'submit does not branch 429 into ratelimited');
  assert.ok(submitCatch.includes("err.status === 400 ? 'invalid'"), 'submit does not branch 400 into invalid');
  assert.ok(submitCatch.includes("err.kind === 'timeout' ? 'timeout'"), 'submit lost the timeout branch');
  const lookup = fnBody(enquiryHook, 'async function submitLookup');
  const lookupCatch = lookup.slice(lookup.indexOf('} catch (err) {'));
  assert.ok(lookupCatch.includes("err.status === 429 ? 'ratelimited'"), 'lookup does not branch 429 into ratelimited');
  assert.ok(lookupCatch.includes("err.status === 404"), 'lookup lost the 404 not-found branch');
  // Copy: both languages, and the rate-limit line never blames the
  // connection — it tells the visitor to wait, with WhatsApp now.
  assert.ok(copySrc.includes("enquiryRateLimited: 'بعتّ طلبات كتير في وقت قصير — استنى شوية وحاول تاني، أو ابعت لنا على واتساب على طول: 01154684553.'"), 'Arabic enquiry rate-limit copy missing or changed');
  assert.ok(copySrc.includes("enquiryRateLimited: 'Too many requests in a short time — wait a little and try again, or message us on WhatsApp right away: 01154684553.'"), 'English enquiry rate-limit copy missing or changed');
  assert.ok(copySrc.includes("enquiryInvalid: 'البيانات اللي بعتّها ما اتقبلتش — راجع الاسم ورقم الموبايل، وحاول تاني.'"), 'Arabic invalid-details copy missing or changed');
  assert.ok(copySrc.includes("enquiryInvalid: 'The details weren’t accepted — check your name and mobile number, then try again.'"), 'English invalid-details copy missing or changed');
  assert.ok(copySrc.includes("lookupRateLimited: 'بتدور كتير في وقت قصير — استنى شوية وحاول تاني، أو كلّمنا على واتساب.'"), 'Arabic lookup rate-limit copy missing or changed');
  assert.ok(copySrc.includes("lookupRateLimited: 'Too many checks in a short time — wait a little and try again, or message us on WhatsApp.'"), 'English lookup rate-limit copy missing or changed');
  // The new states render as role="alert" like the other error states.
  assert.ok(contact.includes("{enquiry.error === 'ratelimited' ? <p role=\"alert\">{c.enquiryRateLimited}"), 'ratelimited enquiry state is not rendered');
  assert.ok(contact.includes("{enquiry.error === 'invalid' ? <p role=\"alert\">{c.enquiryInvalid}"), 'invalid enquiry state is not rendered');
  assert.ok(contact.includes("{lookup.error === 'ratelimited' ? <p role=\"alert\">{c.lookupRateLimited}"), 'ratelimited lookup state is not rendered');
});

test('lookup has its own no-API state — never the generic “could not check” failure', () => {
  // PLAN.md §5 Phase Q leftover: when the API is unconfigured the
  // lookup collapsed into `failed` ("try again"), but retrying can
  // never succeed in that build — the enquiry has its own noApi card,
  // so the lookup gets its own state and copy, with WhatsApp now.
  const lookup = fnBody(enquiryHook, 'async function submitLookup');
  assert.ok(lookup.includes("if (!apiUrl) { setLookup({ checking: false, result: '', error: 'noapi' }); return; }"), 'lookup does not branch unconfigured API into noapi');
  assert.ok(!lookup.includes("if (!apiUrl) { setLookup({ checking: false, result: '', error: 'failed' }); return; }"), 'lookup still collapses unconfigured API into failed');
  assert.ok(copySrc.includes("lookupNoApi: 'Status checks aren’t available right now — message us on WhatsApp right away with your reference number.'"), 'English lookup no-API copy missing or changed');
  assert.ok(copySrc.includes("lookupNoApi: 'متابعة الحالة مش شغالة دلوقتي — ابعت لنا على واتساب على طول، وقولنا رقم المرجع.'"), 'Arabic lookup no-API copy missing or changed');
  assert.ok(contact.includes("{lookup.error === 'noapi' ? <p role=\"alert\">{c.lookupNoApi} <a href={whatsapp}>"), 'no-API lookup state is not rendered with a WhatsApp link');
});

test('comment submit 429 and 400 branch into their own error states — never the generic “connection weak” failure', () => {
  // PLAN.md §5 follow-up, found during the enquiry 429/400 slice: the
  // comment submit collapsed every failure into commentFailed. The API
  // rate-limits public comments the same way as leads — 3 per hour per
  // IP — and its error handler maps Zod failures to 400, never 422.
  assert.ok(api.includes("throw fail(429,'Too many comments."), 'API has no 429 on public comment submissions');
  assert.ok(api.includes('err instanceof z.ZodError?400'), 'API does not map Zod errors to 400');
  const submit = fnBody(notesHook, 'async function submitComment');
  const submitCatch = submit.slice(submit.indexOf('} catch (err) {'));
  assert.ok(submitCatch.includes("err.status === 429 ? 'ratelimited'"), 'comment submit does not branch 429 into ratelimited');
  assert.ok(submitCatch.includes("err.status === 400 ? 'invalid'"), 'comment submit does not branch 400 into invalid');
  assert.ok(submitCatch.includes(": 'failed'"), 'comment submit lost the generic failed branch');
  // The error state is a string like the enquiry's, reset on open and
  // on each new submit — never a boolean, never left stale.
  assert.ok(notesHook.includes("const [commentError, setCommentError] = useState('');"), 'commentError is not a string state');
  assert.ok(submit.includes("setCommentError('');"), 'comment submit does not clear the error before sending');
  // Copy: both languages, and the rate-limit line never blames the
  // connection — it tells the visitor to wait, with WhatsApp now.
  assert.ok(copySrc.includes("commentRateLimited: 'بعتّ تعليقات كتير في وقت قصير — استنى شوية وحاول تاني، أو ابعت لنا على واتساب على طول.'"), 'Arabic comment rate-limit copy missing or changed');
  assert.ok(copySrc.includes("commentRateLimited: 'Too many comments in a short time — wait a little and try again, or message us on WhatsApp right away.'"), 'English comment rate-limit copy missing or changed');
  assert.ok(copySrc.includes("commentInvalid: 'التعليق ما اتقبلش — راجع الاسم والتعليق، وحاول تاني.'"), 'Arabic comment invalid copy missing or changed');
  assert.ok(copySrc.includes("commentInvalid: 'The comment wasn’t accepted — check your name and comment, then try again.'"), 'English comment invalid copy missing or changed');
  // The new states render as role="alert" with a WhatsApp escape hatch,
  // and the generic failure keeps its own state.
  // (App.tsx split step 15: the comment form lives in PostDetailView.tsx now.)
  assert.ok(postDetail.includes("{commentError === 'ratelimited' ? <p role=\"alert\">{c.commentRateLimited} <a href={whatsapp}>"), 'ratelimited comment state is not rendered');
  assert.ok(postDetail.includes("{commentError === 'invalid' ? <p role=\"alert\">{c.commentInvalid} <a href={whatsapp}>"), 'invalid comment state is not rendered');
  assert.ok(postDetail.includes("{commentError === 'failed' ? <p role=\"alert\">{c.commentFailed} <a href={whatsapp}>"), 'failed comment state is not rendered');
  assert.ok(!app.includes("{commentError ? <p role=\"alert\">{c.commentFailed}"), 'boolean commentError render still present');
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
  assert.ok(copySrc.includes('import { REPLY_PROMISE }'), 'lib/copy.ts does not import the reply-promise token');
  assert.ok(copySrc.includes('enquiryReply: `'), 'form reply line does not interpolate the token');
  assert.ok(copySrc.includes('enquirySuccessReply: `'), 'success reply line does not interpolate the token');
  assert.ok(copySrc.includes('${REPLY_PROMISE.ar}'), 'Arabic reply line does not interpolate the token');
  assert.ok(copySrc.includes('${REPLY_PROMISE.en}'), 'English reply line does not interpolate the token');
  // The literal wording lives in the token file and nowhere else as a
  // rendered string in App.tsx — not even in a comment.
  assert.ok(!app.includes('within 2 working days') && !copySrc.includes('within 2 working days'), 'the English promise is restated outside the token');
  assert.ok(!app.includes('خلال يومي عمل') && !copySrc.includes('خلال يومي عمل'), 'the Arabic promise is restated outside the token');
});

test('the mascot is wired into the enquiry flow — focus / delight / oops', () => {
  assert.ok(contact.includes('<Mascot state={enquiryMascotState}'), 'enquiry does not render the mascot with the parent-owned state');
  assert.ok(contact.includes("lookAt={enquiryMascotState === 'focus' ? enquiryFocus : null}"), 'mascot is not given lookAt in focus state');
  assert.ok(enquiryHook.includes("enquiry.reference || lookup.result ? 'delight'"), 'mascot does not show delight on success');
  assert.ok(enquiryHook.includes("enquiryHasError ? 'oops'"), 'mascot does not show oops on error');
  assert.ok(enquiryHook.includes("enquiryFocus ? 'focus' : 'follow'"), 'mascot does not show focus while a field has focus');
  // focus aims at the focused field's inline-start third (viewport coords).
  assert.ok(enquiryHook.includes('getBoundingClientRect()'), 'focus aim does not measure the focused field');
  assert.ok(enquiryHook.includes('r.right - r.width / 6'), 'focus aim does not use the inline-start third in RTL');
  assert.ok(enquiryHook.includes('r.left + r.width / 6'), 'focus aim does not use the inline-start third in LTR');
  // The mascot sits in the flow next to the heading — never overlapping.
  assert.ok(contact.includes('<div className="enquiry-mascot">'), 'enquiry mascot container missing');
  assert.ok(componentsCss.includes('.enquiry-mascot{width:72px'), 'enquiry mascot has no small in-flow size rule');
});

test('submit returns a reference and the lookup keeps working against the existing endpoints', () => {
  const submit = fnBody(enquiryHook, 'async function submitEnquiry');
  assert.ok(submit.includes("fetchJson(apiUrl + '/v1/public/leads'"), 'submit does not POST to /v1/public/leads');
  assert.ok(submit.includes("method: 'POST'"), 'submit is not a POST');
  assert.ok(submit.includes('d.reference'), 'submit does not keep the returned reference');
  assert.ok(app.includes('enquirySuccessRef'), 'success state does not show the reference');
  const lookup = fnBody(enquiryHook, 'async function submitLookup');
  assert.ok(lookup.includes("fetchJson(apiUrl + '/v1/public/leads/' + encodeURIComponent(reference)"), 'lookup does not GET /v1/public/leads/:reference');
  assert.ok(lookup.includes("'?phone=' + encodeURIComponent(phone)"), 'lookup does not pass the phone');
  // The five API statuses map to the design's four display states (§5.6).
  for (const s of ['وصلنا طلبك', 'بنتواصل معاك', 'بعتنا لك الديمو', 'تم الاتفاق', 'مغلق — لم يتم الاتفاق']) {
    assert.ok(copySrc.includes(s), `lookup display state missing: ${s}`);
  }
  for (const s of ['We received your enquiry', 'We are in touch with you', 'We sent you the demo', 'Agreed', 'Closed — no agreement']) {
    assert.ok(copySrc.includes(s), `lookup display state missing: ${s}`);
  }
});

test('the API contract is satisfied inside the marketing app — the API is untouched', () => {
  // The API still requires business (min 2) and message (min 10).
  assert.ok(api.includes('business:z.string().trim().min(2).max(120)'), 'API no longer requires business — contract assumption broken');
  assert.ok(api.includes('message:z.string().trim().min(10).max(1000)'), 'API no longer requires message (min 10) — contract assumption broken');
  const submit = fnBody(enquiryHook, 'async function submitEnquiry');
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
  const lookupFn = fnBody(enquiryHook, 'async function submitLookup');
  assert.ok(lookupFn.includes('normalizeEgyptianPhone'), 'lookup does not normalise the phone like the submit does');
});

test('on success, focus moves to the success panel — the form unmounts, so focus must not be lost to <body>', () => {
  // PLAN.md §5 Phase Q leftover — success-screen focus management: the
  // success panel is the focus target (tabIndex -1, same discipline as
  // the Slice 12 view-change focus on the post/legal headings).
  assert.ok(enquiryHook.includes('const enquirySuccessRef = useRef<HTMLDivElement | null>(null);'), 'no enquirySuccessRef declared');
  assert.ok(contact.includes('<div className="enquiry-success" role="status" ref={enquirySuccessRef} tabIndex={-1}>'), 'success panel is not a tabIndex -1 focus target');
  assert.ok(enquiryHook.includes('enquirySuccessRef.current?.focus()'), 'nothing focuses the success panel');
  // The effect runs on the reference only — a language switch or a
  // lookup result must not steal focus mid-page.
  const focusEffect = enquiryHook.slice(enquiryHook.indexOf('enquirySuccessRef.current?.focus()') - 400, enquiryHook.indexOf('enquirySuccessRef.current?.focus()') + 100);
  assert.ok(focusEffect.includes('if (enquiry.reference)'), 'success focus is not gated on the reference being set');
  assert.ok(focusEffect.includes('}, [enquiry.reference]);'), 'success focus effect does not depend on enquiry.reference alone');
  // A keyboard submit gets a visible ring on the panel; a mouse submit
  // gets none (the panel has no background of its own).
  assert.ok(componentsCss.includes('.enquiry-success:focus-visible{outline:2px solid var(--color-text-action);outline-offset:2px'), 'success panel has no :focus-visible ring');
});

test('P0 (2026-12-11, found by E2E): a successful submit keeps its success state — the form is captured before the await, never read after it', () => {
  // React nulls e.currentTarget once the handler's synchronous part
  // finishes, so `e.currentTarget.reset()` after `await fetchJson(...)`
  // threw TypeError and the catch overwrote the just-set success state
  // (and its reference) with error='failed' — every successful submit
  // showed the failure alert. Both submitters must capture the form
  // up front and reset the captured element.
  for (const fn of ['async function submitEnquiry', 'async function submitComment']) {
    const body = fnBody(fn === 'async function submitEnquiry' ? enquiryHook : notesHook, fn);
    const captureAt = body.indexOf('const form = e.currentTarget;');
    assert.ok(captureAt >= 0, `${fn} does not capture the form before the await`);
    const awaitAt = body.indexOf('await fetchJson');
    assert.ok(awaitAt > captureAt, `${fn} captures the form after the await — too late`);
    assert.ok(body.includes('form.reset()'), `${fn} does not reset the captured form after success`);
    assert.ok(!body.includes('e.currentTarget.reset()'), `${fn} still reads e.currentTarget.reset() after the await`);
  }
  assert.ok(!app.includes('e.currentTarget.reset()'), 'App.tsx still reads e.currentTarget.reset() anywhere');
});
