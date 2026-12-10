import { useMemo, useState } from 'react';
import { DocumentSheet, buildDocument, totals, formatMoney, isoDate, addDays } from '@lenu/ledger';
import './app.css';

type Row = { id: number; description: string; quantity: string; unit: string };

const seed: Row[] = [
  { id: 1, description: 'تصميم وتطوير نظام مخزون ومعرض', quantity: '1', unit: '9,600' },
  { id: 2, description: 'ترحيل بيانات الأصناف الحالية (حتى 4,000 صنف)', quantity: '1', unit: '2,400' },
  { id: 3, description: 'تدريب الفريق — جلستان', quantity: '2', unit: '900' },
  { id: 4, description: 'رعاية شهرية (3 أشهر مقدماً)', quantity: '3', unit: '1,200' },
];

/** "9,600.50" → 960050 piastres. Never parse a currency through parseFloat. */
function toMinor(input: string): number {
  const clean = input.replace(/[^\d.]/g, '');
  if (!clean) return 0;
  const [whole = '0', frac = ''] = clean.split('.');
  const piastres = (frac + '00').slice(0, 2);
  return Number(whole) * 100 + Number(piastres);
}

export default function App() {
  const [kind, setKind] = useState<'quote' | 'invoice'>('quote');
  const [client, setClient] = useState('معرض الأثاث — أخميم');
  const [contact, setContact] = useState('الأستاذ محمود عبد الرحمن');
  const [rows, setRows] = useState<Row[]>(seed);
  const [discount, setDiscount] = useState('0');
  const [number, setNumber] = useState('LN-0A41');

  const issued = isoDate();

  const doc = useMemo(
    () =>
      buildDocument({
        kind,
        number,
        issuedAt: issued,
        validUntil: kind === 'quote' ? addDays(issued, 14) : undefined,
        dueAt: kind === 'invoice' ? addDays(issued, 7) : undefined,
        to: { name: client || '—', contact },
        lines: rows
          .filter((r) => r.description.trim())
          .map((r) => ({
            description: r.description,
            quantity: Number(r.quantity.replace(/[^\d.]/g, '')) || 0,
            unitMinor: toMinor(r.unit),
          })),
        discountMinor: toMinor(discount),
        notes: ['الأسعار لا تشمل أي تكاليف خارجية مثل النطاق أو الرسائل النصية.'],
      }),
    [kind, number, issued, client, contact, rows, discount]
  );

  const preview = useMemo(() => totals(doc.lines.map((l: { quantity: number; unitMinor: number }) => ({ quantity: l.quantity, unitMinor: l.unitMinor })), { discountMinor: toMinor(discount) }), [doc, discount]);

  const update = (id: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div className="docapp">
      <header className="docapp__bar">
        <span className="docapp__word">لينو</span>
        <span className="mono micro dim">مولّد المستندات · نسخة ٣</span>
        <div className="docapp__kind">
          <button className={`seg ${kind === 'quote' ? 'is-on' : ''}`} onClick={() => setKind('quote')}>
            عرض سعر
          </button>
          <button className={`seg ${kind === 'invoice' ? 'is-on' : ''}`} onClick={() => setKind('invoice')}>
            فاتورة
          </button>
        </div>
        <button className="btn btn--solid btn--sm" onClick={() => window.print()}>
          اطبع / PDF
        </button>
      </header>

      <div className="docapp__grid">
        <section className="docapp__editor" aria-label="بيانات المستند">
          <div className="docapp__fields">
            <label className="field">
              رقم المستند
              <input value={number} onChange={(e) => setNumber(e.target.value)} />
            </label>
            <label className="field">
              الطرف
              <input value={client} onChange={(e) => setClient(e.target.value)} />
            </label>
            <label className="field">
              المسؤول
              <input value={contact} onChange={(e) => setContact(e.target.value)} />
            </label>
            <label className="field">
              خصم (ج.م)
              <input value={discount} onChange={(e) => setDiscount(e.target.value)} inputMode="decimal" />
            </label>
          </div>

          <table className="docapp__lines">
            <thead>
              <tr>
                <th>البند</th>
                <th>الكمية</th>
                <th>السعر</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <input value={r.description} onChange={(e) => update(r.id, { description: e.target.value })} />
                  </td>
                  <td>
                    <input value={r.quantity} onChange={(e) => update(r.id, { quantity: e.target.value })} inputMode="decimal" />
                  </td>
                  <td>
                    <input value={r.unit} onChange={(e) => update(r.id, { unit: e.target.value })} inputMode="decimal" />
                  </td>
                  <td>
                    <button
                      className="rowdel"
                      aria-label={`احذف ${r.description}`}
                      onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            className="btn btn--quiet btn--sm"
            onClick={() => setRows((rs) => [...rs, { id: Date.now(), description: '', quantity: '1', unit: '0' }])}
          >
            + بند جديد
          </button>

          <dl className="docapp__sum">
            <div>
              <dt>قبل الضريبة</dt>
              <dd className="num">{formatMoney(preview.taxable)}</dd>
            </div>
            <div>
              <dt>ضريبة 14%</dt>
              <dd className="num">{formatMoney(preview.vat)}</dd>
            </div>
            <div className="is-grand">
              <dt>الإجمالي</dt>
              <dd className="num">{formatMoney(preview.total)}</dd>
            </div>
          </dl>
          <p className="mono micro dim docapp__hint">
            الحساب بالقرش الصحيح: كل بند يُقرَّب مرة واحدة، والضريبة تُحسب على الأساس بعد الخصم.
          </p>
        </section>

        <section className="docapp__preview" aria-label="معاينة">
          <DocumentSheet doc={doc} />
        </section>
      </div>
    </div>
  );
}
