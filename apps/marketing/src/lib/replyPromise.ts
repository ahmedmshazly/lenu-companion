// Phase Q R2 — the reply promise is ONE shared token (DESIGN.md §5.6,
// §5.7.13; REVIEW.md Pass 2, finding 1). Every surface that states a
// reply time — the enquiry form, the success screen, the FAQ breakage
// answer, the Companion guide (process + contact) — interpolates this
// constant; no surface may carry its own wording of the promise. The
// wording is the PUBLISHED one ("within 2 working days" / "خلال يومي
// عمل"): the design's same-working-day promise (9am–8pm) is §5.7.13 —
// unconfirmed, needing Ahmed's decision — so it is NOT shipped here.
// When he decides, this one constant changes and every surface follows.
export const REPLY_PROMISE = {
  ar: 'خلال يومي عمل',
  en: 'within 2 working days',
} as const;
