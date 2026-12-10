import { formatMoney, lineTotal, quantity, totals } from './money.mjs';

/**
 * A document is data first: the same model prints a quote in the marketing
 * preview and a real invoice in the workspace, and the same arithmetic runs
 * in both. Nothing here renders.
 */

export const LENU = {
  name: 'لينو — استوديو تقني مستقل',
  contact: 'أحمد الشاذلي',
  phone: '+20 115 468 4553',
  address: 'سوهاج، مصر',
  taxId: '',
};

const QUOTE_TERMS = [
  'هذا العرض تقديري، ويُثبَّت بالتوقيع. جميع الأسعار بالجنيه المصري.',
  'الدفع 50% عند التوقيع و50% عند التسليم، ما لم يُتفق كتابةً على غير ذلك.',
  'يشمل 30 يوماً من الإصلاحات بعد الإطلاق دون مقابل.',
  'الكود والبيانات ملك الطرف الأول من اليوم الأول، مع التوثيق عند التسليم.',
  'أي عمل خارج النطاق المكتوب هنا يُقدَّم في طلب تغيير منفصل بسعر منفصل.',
];

const INVOICE_TERMS = [
  'الفاتورة مستحقة السداد في التاريخ المذكور أعلاه.',
  'يُرجى ذكر رقم الفاتورة عند التحويل.',
  'الفاتورة غير صالحة دون ختم لينو.',
];

export function buildDocument(input) {
  const lines = input.lines.map((l) => ({ ...l, totalMinor: lineTotal(quantity(l.quantity), l.unitMinor) }));
  const t = totals(lines, { discountMinor: input.discountMinor, vatRate: input.vatRate });
  const kind = input.kind;
  return {
    kind,
    number: input.number,
    issuedAt: input.issuedAt,
    dueAt: input.dueAt ?? null,
    validUntil: input.validUntil ?? null,
    from: input.from ?? LENU,
    to: input.to,
    lines,
    totals: t,
    notes: input.notes ?? [],
    terms: kind === 'quote' ? QUOTE_TERMS : INVOICE_TERMS,
    reference: input.reference ?? null,
    paidMinor: input.paidMinor ?? 0,
  };
}

/** Outstanding balance for an invoice, never below zero. */
export function balance(doc) {
  return Math.max(0, doc.totals.total - (doc.paidMinor ?? 0));
}

export const DOC_TITLES = { quote: 'عرض سعر', invoice: 'فاتورة', receipt: 'إيصال' };

export function formatDocMoney(v, lang = 'ar') {
  return formatMoney(v, lang);
}
