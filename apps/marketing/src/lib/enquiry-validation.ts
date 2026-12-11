// lib/enquiry-validation.ts — enquiry form validation (App.tsx split, step 1, DESIGN §6.1).
// Pure functions, exported so node:test can execute them: the module-private
// copies in App.tsx had zero behavioural coverage, which is how the
// Arabic-Indic / 0020 phone gaps shipped under a green suite — the same
// reason phone normalisation moved to ./lib/phone in Phase Q R1.
// The validation contract: name must be at least 2 non-space characters;
// phone must normalise to an Egyptian mobile (see ./lib/phone).
// The message field has NO validation of its own (see validateEnquiry).

import { normalizeEgyptianPhone } from './phone.ts';

export type EnquiryErrors = { name?: string; phone?: string };

/** The error key for one field, or undefined when the value is acceptable. */
export function enquiryFieldError(field: 'name' | 'phone', value: string): string | undefined {
  if (field === 'name') return value.trim().length < 2 ? 'name' : undefined;
  if (field === 'phone') return normalizeEgyptianPhone(value) ? undefined : 'phone';
  return undefined;
}

// Phase Q R2 — the message field has NO validation of its own. It is
// labelled optional and it is optional: an empty message and a message
// shorter than 10 characters are both accepted, never an error (REVIEW.md
// Pass 2, finding 9: an "optional" field that rejects "حجز" is not
// optional). The API still requires message (min 10) — that contract is
// satisfied in submitEnquiry, not by correcting the visitor: an empty
// message becomes a system note, and a short one is sent verbatim with a
// system note appended, so the visitor's own words are never dropped.
/** Validate name + phone together; returns the error keys, empty when valid. */
export function validateEnquiry(values: { name: string; phone: string }): EnquiryErrors {
  const errors: EnquiryErrors = {};
  const n = enquiryFieldError('name', values.name);
  if (n) errors.name = n;
  const p = enquiryFieldError('phone', values.phone);
  if (p) errors.phone = p;
  return errors;
}
