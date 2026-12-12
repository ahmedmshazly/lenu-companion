import { useEffect, useRef, useState, type FocusEvent, type FormEvent } from 'react';
import { type MascotState } from '../components/Mascot';
import { sectorLabel, type Sector } from './sectors';
import { statusText } from './status';
import { normalizeEgyptianPhone } from './phone';
import { validateEnquiry, enquiryFieldError, type EnquiryErrors } from './enquiry-validation';
import { type Copy } from './copy';
import { ApiError, TIMEOUTS, fetchJson } from './api';

// Enquiry + status-lookup state machine, extracted verbatim from App.tsx
// (PLAN.md §5 backlog): enquiry/lookup state, per-field errors, mascot
// focus state, success-panel focus, and the two submit handlers. App
// passes the API base + current copy and mounts ContactSection with the
// returned state/handlers unchanged.
export function useEnquiry(apiUrl: string, c: Copy) {
  // PLAN.md §5 Phase Q leftover — success-screen focus management: the
  // enquiry success panel is the focus target when a submit lands (the
  // form unmounts, so focus would otherwise be lost to <body>).
  const enquirySuccessRef = useRef<HTMLDivElement | null>(null);
  const [enquiry, setEnquiry] = useState<{ sending: boolean; reference: string; error: string; noApi: boolean; name: string }>({ sending: false, reference: '', error: '', noApi: false, name: '' });
  const [lookup, setLookup] = useState<{ checking: boolean; result: string; error: string }>({ checking: false, result: '', error: '' });
  // Slice 9 — enquiry mascot (DESIGN.md §2.3, §7 slice 9): the parent
  // owns the state; Mascot only renders it. `delight` on submit/lookup
  // success, `oops` on any enquiry or lookup error, `focus` (pupils aimed
  // at the focused field's inline-start third) while a field has focus,
  // `follow` otherwise. The mascot sits in the flow next to the heading —
  // it never overlaps the form, never hides an error, and never carries
  // information the text does not also carry.
  const [enquiryErrors, setEnquiryErrors] = useState<EnquiryErrors>({});
  const [enquiryFocus, setEnquiryFocus] = useState<{ x: number; y: number } | null>(null);
  const enquiryHasError = Boolean(enquiry.error || enquiry.noApi || lookup.error || enquiryErrors.name || enquiryErrors.phone);
  const enquiryMascotState: MascotState = enquiry.reference || lookup.result ? 'delight' : enquiryHasError ? 'oops' : enquiryFocus ? 'focus' : 'follow';

  function handleEnquiryFocus(e: FocusEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const rtl = document.documentElement.dir !== 'ltr';
    // The focused element's inline-start third (DESIGN.md §2.3 `focus`):
    // the right third in RTL, the left third in LTR.
    setEnquiryFocus({ x: rtl ? r.right - r.width / 6 : r.left + r.width / 6, y: r.top + r.height / 2 });
  }
  function handleEnquiryBlur() { setEnquiryFocus(null); }
  function blurEnquiryField(field: 'name' | 'phone', value: string) {
    handleEnquiryBlur();
    const err = enquiryFieldError(field, value);
    setEnquiryErrors((cur) => {
      const next: EnquiryErrors = { ...cur };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  }
  function clearEnquiryFieldError(field: 'name' | 'phone') {
    setEnquiryErrors((cur) => {
      if (!cur[field]) return cur;
      const next: EnquiryErrors = { ...cur };
      delete next[field];
      return next;
    });
  }
  // PLAN.md §5 Phase Q leftover — success-screen focus management: on a
  // successful submit the form unmounts and the success panel mounts, so
  // a keyboard / screen-reader visitor's focus would be lost to <body>
  // and the confirmation (plus the reference number) would never be
  // announced. Move focus to the success panel itself (tabIndex -1, the
  // same discipline as the Slice 12 view-change focus above); the
  // WhatsApp link inside it is then one Tab away. Runs on the reference
  // only — a language switch or a lookup result must not steal focus.
  useEffect(() => {
    if (enquiry.reference) enquirySuccessRef.current?.focus();
  }, [enquiry.reference]);
  async function submitEnquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // P0 fix (2026-12-11, found by E2E): React nulls e.currentTarget once
    // the handler's synchronous part finishes, so reading it after the
    // await below threw TypeError and the catch overwrote the just-set
    // success state (and its reference) with error='failed' — every
    // successful enquiry showed the failure alert. Capture the form here.
    const form = e.currentTarget;
    const name = String(fd.get('name') || '');
    const phoneRaw = String(fd.get('phone') || '');
    const sector = String(fd.get('sector') || '') as Sector | '';
    const messageRaw = String(fd.get('message') || '');
    // Validate on submit as well as on blur. On error the input is left
    // exactly as typed — nothing is wiped, nothing is reset.
    const errors = validateEnquiry({ name, phone: phoneRaw });
    if (Object.keys(errors).length > 0) { setEnquiryErrors(errors); return; }
    setEnquiryErrors({});
    const nameTrimmed = name.trim();
    if (!apiUrl) { setEnquiry({ sending: false, reference: '', error: '', noApi: true, name: nameTrimmed }); return; }
    const phone = normalizeEgyptianPhone(phoneRaw) || phoneRaw.trim();
    const sectorValue = (sector || 'other') as Sector;
    // API contract, satisfied inside the marketing app (see the note above
    // `enquirySectors` — the API is untouched): `business` is the chosen
    // sector's Arabic label, so the workspace lead title reads e.g.
    // "عيادة — أحمد", or "غير محدد" when no sector was picked; an empty
    // message becomes a system note, never a fabricated visitor message;
    // a short message (under the API's 10-char minimum) is sent verbatim
    // with a system note appended — the visitor's own words are kept,
    // and the API minimum is met by the system note, not by padding or
    // by asking the visitor for more; `budget` is omitted (optional in
    // the API).
    const messageTrimmed = messageRaw.trim();
    const message = messageTrimmed.length === 0
      ? 'طلب من الموقع — بدون تفاصيل إضافية.'
      : messageTrimmed.length < 10
        ? messageTrimmed + ' — طلب من الموقع.'
        : messageTrimmed;
    const body = { name: nameTrimmed, business: sectorValue === 'other' ? 'غير محدد' : sectorLabel.ar[sectorValue], phone, sector: sectorValue, message, website: '' };
    setEnquiry({ sending: true, reference: '', error: '', noApi: false, name: nameTrimmed });
    try {
      const d = await fetchJson(apiUrl + '/v1/public/leads', { method: 'POST', body, timeoutMs: TIMEOUTS.enquirySubmitMs }) as { reference?: string };
      setEnquiry({ sending: false, reference: d.reference || '', error: '', noApi: false, name: nameTrimmed });
      form.reset();
    } catch (err) {
      // Phase Q leftover (PLAN.md §5) — a 429 or a 400 is not a
      // "connection may be weak" failure, and saying so would be wrong:
      // 429 is the API's public rate limit (3 submissions/hour per IP —
      // retrying at once fails again, so the visitor is told to wait and
      // given WhatsApp now); 400 is the API's validation failure (its
      // error handler maps Zod errors to 400 — it never returns 422 — so
      // the visitor is told to check the details, not the connection).
      // The form is never reset here, so a retry keeps what was typed.
      const error = err instanceof ApiError && err.status === 429 ? 'ratelimited'
        : err instanceof ApiError && err.status === 400 ? 'invalid'
        : err instanceof ApiError && err.kind === 'timeout' ? 'timeout' : 'failed';
      setEnquiry({ sending: false, reference: '', error, noApi: false, name: nameTrimmed });
    }
  }

  async function submitLookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!apiUrl) { setLookup({ checking: false, result: '', error: 'noapi' }); return; }
    const fd = new FormData(e.currentTarget);
    const reference = String(fd.get('reference') || '').trim().toUpperCase();
    // Normalised the same way as the enquiry phone, so a visitor who
    // submitted as +20… finds their enquiry by typing 01… (and vice
    // versa); the API matches the stored phone exactly.
    // Phase Q R1 — client-side format validation first: a number that
    // cannot be an Egyptian mobile says "check the number format"
    // instead of reading as "not found".
    const phone = normalizeEgyptianPhone(String(fd.get('phone') || ''));
    if (!phone) { setLookup({ checking: false, result: '', error: 'format' }); return; }
    setLookup({ checking: true, result: '', error: '' });
    try {
      const d = await fetchJson(apiUrl + '/v1/public/leads/' + encodeURIComponent(reference) + '?phone=' + encodeURIComponent(phone), { timeoutMs: TIMEOUTS.lookupMs }) as { status: string };
      setLookup({ checking: false, result: statusText(c, d.status), error: '' });
    } catch (err) {
      // fetchJson throws the HTTP status through ApiError, so the 404
      // "not found" branch survives the helper; a timeout is its own
      // error state, like the enquiry's. 429 is the API's public lookup
      // rate limit (10/hour per IP) — retrying at once fails again, so
      // the visitor is told to wait instead of blaming the connection.
      if (err instanceof ApiError && err.status === 404) { setLookup({ checking: false, result: '', error: 'notfound' }); return; }
      const error = err instanceof ApiError && err.status === 429 ? 'ratelimited'
        : err instanceof ApiError && err.kind === 'timeout' ? 'timeout' : 'failed';
      setLookup({ checking: false, result: '', error });
    }
  }

  return { enquiry, lookup, enquiryErrors, enquiryFocus, enquiryMascotState, enquirySuccessRef, handleEnquiryFocus, handleEnquiryBlur, blurEnquiryField, clearEnquiryFieldError, submitEnquiry, submitLookup };
}
