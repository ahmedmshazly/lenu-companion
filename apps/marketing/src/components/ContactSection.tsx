import Mascot, { type MascotState } from './Mascot';
import { sectorLabel, enquirySectors } from '../lib/sectors';
import type { Copy } from '../lib/copy';
import type { Lang } from '../useLanguage';
import type { EnquiryErrors } from '../lib/enquiry-validation';
import type { FocusEvent, FormEvent, Ref } from 'react';

export type EnquiryState = { sending: boolean; reference: string; error: string; noApi: boolean; name: string };
export type LookupState = { checking: boolean; result: string; error: string };

// ContactSection — the contact block + enquiry system + status lookup,
// extracted from App.tsx (PLAN.md §5, App.tsx split step 14). Moved
// verbatim: the copy and language arrive as props, the enquiry/lookup
// state, the mascot state, the success-panel ref and the submit/focus
// handlers stay parent-owned in App.tsx (the FLIP precedent from the
// demos section: state + handlers as props, logic stays in the parent).
// Slice 9 — Enquiry system, rebuilt (DESIGN.md §5.6, §7 slice 9).
export default function ContactSection({ c, lang, whatsapp, whatsappNumber, email, emailHref, link, enquiry, enquiryErrors, enquiryFocus, enquiryMascotState, enquirySuccessRef, lookup, onEnquiryFocus, onEnquiryBlur, onBlurEnquiryField, onClearEnquiryFieldError, onSubmitEnquiry, onSubmitLookup }: {
  c: Copy;
  lang: Lang;
  whatsapp: string;
  whatsappNumber: string;
  email: string;
  emailHref: string;
  link: string;
  enquiry: EnquiryState;
  enquiryErrors: EnquiryErrors;
  enquiryFocus: { x: number; y: number } | null;
  enquiryMascotState: MascotState;
  enquirySuccessRef: Ref<HTMLDivElement>;
  lookup: LookupState;
  onEnquiryFocus: (e: FocusEvent<HTMLElement>) => void;
  onEnquiryBlur: () => void;
  onBlurEnquiryField: (field: 'name' | 'phone', value: string) => void;
  onClearEnquiryFieldError: (field: 'name' | 'phone') => void;
  onSubmitEnquiry: (e: FormEvent<HTMLFormElement>) => Promise<void>;
  onSubmitLookup: (e: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  // The pre-filled WhatsApp draft (visitor sends it themself) — moved
  // with the section: the reference is never put into a WhatsApp message
  // (needs Ahmed's explicit approval for that specific message).
  const whatsappEnquiry = whatsapp + '?text=' + encodeURIComponent(lang === 'ar' ? 'سلام، عايز أبعت طلب من الموقع.' : 'Hi, I would like to send an enquiry from the site.');
  return (
  <section id="contact" className="wrap" data-reveal="true">
    <div className="contact-block">
      <img src="/brand/hero-mascot.svg" alt="" />
      <div>
        <h2>{c.contact}</h2>
        <p>{c.contactText}</p>
        <div className="actions">
          <a className="secondary" href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a>
          <a className="secondary" href={emailHref}>{c.emailLabel} · <span dir="ltr">{email}</span></a>
          <a className="secondary" href={link}>{c.sign}<span aria-hidden> ↗</span></a>
        </div>
      </div>
    </div>

    {/* Slice 9 — Enquiry system, rebuilt (DESIGN.md §5.6, §7 slice 9).
        Four fields only: name, mobile (WhatsApp), sector (optional),
        what they want (optional). Business name and budget are gone
        as questions — the API contract for them is satisfied inside
        submitEnquiry, not by asking the visitor. Validation on blur,
        inline عامية errors, input never wiped on error. The WhatsApp
        escape hatch sits on the form, on the success state, and on
        every error state, at the same weight as the form itself.
        The mascot is the feedback (focus/delight/oops) next to the
        heading, in the flow — never overlapping the form. The
        lookup below keeps the existing endpoints and the reference
        the visitor was given. */}
    <div className="enquiry">
      <div className="enquiry-head">
        <h3>{c.enquiryTitle}</h3>
        <div className="enquiry-mascot"><Mascot state={enquiryMascotState} lookAt={enquiryMascotState === 'focus' ? enquiryFocus : null} /></div>
      </div>
      {enquiry.noApi ? (
        <div className="enquiry-noapi" role="alert">
          <p>{c.enquiryNoApi}</p>
          <a className="primary" href={whatsappEnquiry}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a>
        </div>
      ) : enquiry.reference ? (
        <div className="enquiry-success" role="status" ref={enquirySuccessRef} tabIndex={-1}>
          <p>{c.enquirySuccessName} {enquiry.name}. {c.enquirySuccessReply}</p>
          <p className="enquiry-success-ref">{c.enquirySuccessRef} <strong dir="ltr">{enquiry.reference}</strong></p>
          <p>{c.enquirySuccessKeep}</p>
          <p><a className="secondary" href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
        </div>
      ) : (
        <form className="enquiry-form" noValidate onSubmit={(e) => void onSubmitEnquiry(e)}>
          <label>{c.enquiryName}<input name="name" type="text" autoComplete="name" maxLength={80} required aria-invalid={enquiryErrors.name ? true : undefined} aria-describedby={enquiryErrors.name ? 'enquiry-name-error' : undefined} onFocus={onEnquiryFocus} onBlur={(e) => onBlurEnquiryField('name', e.currentTarget.value)} onChange={() => onClearEnquiryFieldError('name')} />{enquiryErrors.name ? <span className="field-error" id="enquiry-name-error">{c.enquiryNameError}</span> : null}</label>
          <label>{c.enquiryPhone}<input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} required dir="ltr" aria-invalid={enquiryErrors.phone ? true : undefined} aria-describedby={enquiryErrors.phone ? 'enquiry-phone-error' : undefined} onFocus={onEnquiryFocus} onBlur={(e) => onBlurEnquiryField('phone', e.currentTarget.value)} onChange={() => onClearEnquiryFieldError('phone')} />{enquiryErrors.phone ? <span className="field-error" id="enquiry-phone-error">{c.enquiryPhoneError}</span> : null}</label>
          <label>{c.enquirySector}<select name="sector" defaultValue="" onFocus={onEnquiryFocus} onBlur={onEnquiryBlur}><option value="">—</option>{enquirySectors.map((s) => <option key={s} value={s}>{sectorLabel[lang][s]}</option>)}</select></label>
          <label className="full">{c.enquiryMessage}<textarea name="message" rows={4} maxLength={1000} onFocus={onEnquiryFocus} onBlur={onEnquiryBlur} /></label>
          <div className="full">
            <button disabled={enquiry.sending} className="primary">{enquiry.sending ? c.enquirySending : c.enquirySend}</button>
          </div>
          <p className="enquiry-reply">{c.enquiryReply}</p>
          <p className="enquiry-whatsapp">{c.enquiryWhatsAppInstead} <a href={whatsappEnquiry}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
          {enquiry.error === 'timeout' ? <p role="alert">{c.enquiryTimeout} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
          {enquiry.error === 'failed' ? <p role="alert">{c.enquiryFailed} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
          {enquiry.error === 'ratelimited' ? <p role="alert">{c.enquiryRateLimited} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
          {enquiry.error === 'invalid' ? <p role="alert">{c.enquiryInvalid} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
        </form>
      )}

      <h3>{c.lookupTitle}</h3>
      <form className="lookup-form" onSubmit={(e) => void onSubmitLookup(e)}>
        <label>{c.lookupRef}<input name="reference" minLength={9} maxLength={9} required dir="ltr" placeholder="LN-ABC123" /></label>
        <label>{c.lookupPhone}<input name="phone" type="tel" inputMode="tel" minLength={6} maxLength={20} required dir="ltr" /></label>
        <button disabled={lookup.checking} className="secondary">{lookup.checking ? c.lookupChecking : c.lookupButton}</button>
      </form>
      {lookup.result ? <p role="status">{lookup.result}</p> : null}
      {lookup.error === 'format' ? <p role="alert">{c.lookupFormat} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
      {lookup.error === 'notfound' ? <p role="alert">{c.lookupNotFound} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
      {lookup.error === 'timeout' ? <p role="alert">{c.lookupTimeout} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
      {lookup.error === 'failed' ? <p role="alert">{c.lookupFailed} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
      {lookup.error === 'noapi' ? <p role="alert">{c.lookupNoApi} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
      {lookup.error === 'ratelimited' ? <p role="alert">{c.lookupRateLimited} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
    </div>

    {/* Phase Q R2 — the brand film is CUT (DESIGN.md §8.14 left the
        decision to Phase Q; REVIEW.md Pass 2, finding 12: cut it).
        It was demoted to a quiet element inside contact in slice
        13, but it stayed a full two-column block with a 44px h2,
        and its copy ("The friendly face of serious engineering.")
        was the most generic line on the page; its job is done
        better by the mascot, a living character. No film block,
        no poster reference, no video element remains in the
        marketing source. The files were removed from public/brand/
        in the 2026-12-11 dead-weight refinement slice (272KB,
        unreferenced since the cut; byte-identical originals
        preserved at brand/motion/hello-human.mp4 and
        brand/motion/poster.png). */}
  </section>
  );
}
