import test from 'node:test';
import assert from 'node:assert/strict';
import { totals, vatOn, lineTotal, quantity, formatMoney, VAT_RATE } from '../packages/ledger/src/lib/money.mjs';
import { buildDocument, balance } from '../packages/ledger/src/lib/documents.mjs';
import { addDays, formatDate } from '../packages/ledger/src/lib/dates.mjs';

test('VAT is 14% of the taxable base, rounded once to the piastre', () => {
  const t = totals([{ quantity: 1, unitMinor: 960000 }, { quantity: 2, unitMinor: 90000 }]);
  assert.equal(t.subtotal, 1140000);
  assert.equal(t.taxable, 1140000);
  assert.equal(t.vat, 159600);
  assert.equal(t.total, 1299600);
  assert.equal(VAT_RATE, 0.14);
});

test('fractional quantities round once per line, not per unit', () => {
  assert.equal(lineTotal(quantity(1.5), 100000), 150000);
  assert.equal(lineTotal(quantity(0.333), 100000), 33300);
  // 3 x 33.333 EGP at 0.5 qty: 49.9995 -> 50.00
  assert.equal(lineTotal(quantity(0.5), 9999), 5000);
});

test('discount reduces the base before VAT, and never exceeds the subtotal', () => {
  const t = totals([{ quantity: 1, unitMinor: 100000 }], { discountMinor: 20000 });
  assert.equal(t.taxable, 80000);
  assert.equal(t.vat, 11200);
  assert.equal(t.total, 91200);
  const over = totals([{ quantity: 1, unitMinor: 100000 }], { discountMinor: 999999 });
  assert.equal(over.taxable, 0);
  assert.equal(over.total, 0);
});

test('money rejects non-integers and formats with Latin digits', () => {
  assert.throws(() => totals([{ quantity: 1, unitMinor: 10.5 }]));
  assert.equal(formatMoney(1983600), '19,836.00 ج.م');
});

test('a quote carries terms, a validity date and a stamped total', () => {
  const doc = buildDocument({
    kind: 'quote',
    number: 'LN-0A41',
    issuedAt: '2026-12-11',
    validUntil: addDays('2026-12-11', 14),
    to: { name: 'معرض الأثاث' },
    lines: [
      { description: 'نظام مخزون', quantity: 1, unitMinor: 960000 },
      { description: 'تدريب', quantity: 2, unitMinor: 90000 },
    ],
  });
  assert.equal(doc.totals.total, 1299600);
  assert.equal(doc.validUntil, '2026-12-25');
  assert.ok(doc.terms.length >= 4);
  assert.equal(balance(doc), 1299600);
  assert.equal(balance({ ...doc, paidMinor: 100000 }), 1199600);
});

test('dates are computed in Cairo time and formatted per language', () => {
  assert.equal(addDays('2026-02-27', 2), '2026-03-01');
  assert.equal(formatDate('2026-12-11', 'ar'), '11 ديسمبر 2026');
  assert.equal(formatDate('2026-12-11', 'en'), '11 Dec 2026');
});
