// lib/phone.ts — Egyptian mobile normalisation (Phase Q R1, P0-5).
// Pure functions, exported so node:test can execute them (the previous
// module-private copy in App.tsx had zero behavioural coverage, which is
// how the Arabic-Indic / 0020 gaps shipped under a green suite).
// Normalised form: the 11-digit 01… form the API stores and the lookup
// matches against, so +20 / 0020 / 01 spellings of one number agree.

/** Arabic-Indic digits ٠-٩, index = the Latin digit. */
const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/**
 * Normalise an Egyptian mobile to its 11-digit 01… form, or null when it
 * is not one. Accepts: 01… as typed; +20…; 20… (12 digits); 0020…; and
 * Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) in any of those spellings, with
 * spaces, parentheses and dashes stripped.
 */
export function normalizeEgyptianPhone(raw: string): string | null {
  const latin = raw.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)));
  const digits = latin.replace(/[\s()\-]/g, '');
  let local = digits;
  if (local.startsWith('+20')) local = '0' + local.slice(3);
  else if (local.startsWith('0020')) local = '0' + local.slice(4);
  else if (local.startsWith('20') && local.length === 12) local = '0' + local.slice(2);
  return /^01[0-9]{9}$/.test(local) ? local : null;
}

/** True when the value normalises to an Egyptian mobile. */
export function isValidEgyptianPhone(raw: string): boolean {
  return normalizeEgyptianPhone(raw) !== null;
}
