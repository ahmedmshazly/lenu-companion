/**
 * Money is integer minor units (piastres). No floats ever touch a total.
 * Egypt: EGP, 100 piastres, VAT 14% (Law 67/2016, standard rate).
 */

export const CURRENCY = 'EGP';
export const CURRENCY_AR = 'ج.م';
export const MINOR_PER_MAJOR = 100;
export const VAT_RATE = 0.14;


export function minor(n) {
  if (!Number.isSafeInteger(n)) throw new Error(`money must be an integer number of piastres, got ${n}`);
  return n;
}

/** Quantity is a decimal count (e.g. 2.5 hours). We keep it as thousandths to stay integral. */
export function quantity(q) {
  if (!Number.isFinite(q) || q < 0) throw new Error(`invalid quantity ${q}`);
  return Math.round(q * 1000);
}

export function lineTotal(qty, unitMinor) {
  // qty is in thousandths, unit in piastres: (qty/1000)*unit, rounded half-up once.
  if (!Number.isSafeInteger(unitMinor)) throw new Error(`unit price must be an integer number of piastres, got ${unitMinor}`);
  return minor(Math.round((qty * unitMinor) / 1000));
}

/** VAT is computed on the taxable base and rounded half-up, once, to the piastre. */
export function vatOn(baseMinor, rate = VAT_RATE) {
  return minor(Math.round(baseMinor * rate));
}


export function totals(lines, opts = {}) {
  const vatRate = opts.vatRate ?? VAT_RATE;
  const subtotal = minor(lines.reduce((sum, l) => sum + lineTotal(quantity(l.quantity), l.unitMinor), 0));
  const discount = minor(Math.min(opts.discountMinor ?? 0, subtotal));
  const taxable = minor(subtotal - discount);
  const vat = vatOn(taxable, vatRate);
  return { subtotal, discount, taxable, vat, total: minor(taxable + vat), vatRate };
}

const arabicLatin = 'ar-EG-u-nu-latn';

export function formatMoney(value, lang = 'ar', opts = {}) {
  const { withCurrency = true } = opts;
  const nf = new Intl.NumberFormat(lang === 'ar' ? arabicLatin : 'en-EG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return withCurrency ? `${nf.format(value / MINOR_PER_MAJOR)} ج.م` : nf.format(value / MINOR_PER_MAJOR);
}

export function formatPlain(value) {
  return new Intl.NumberFormat('en-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    value / MINOR_PER_MAJOR
  );
}
