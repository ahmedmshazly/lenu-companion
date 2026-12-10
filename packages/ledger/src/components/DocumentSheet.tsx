import { DOC_TITLES, balance } from '../lib/documents.mjs';
import { formatMoney, formatPlain } from '../lib/money.mjs';
import { formatDate } from '../lib/dates.mjs';
import './document-sheet.css';

export type DocLine = { description: string; quantity: number; unitMinor: number; totalMinor: number; note?: string };
export type DocModel = {
  kind: 'quote' | 'invoice' | 'receipt';
  number: string;
  issuedAt: string;
  dueAt: string | null;
  validUntil: string | null;
  from: { name: string; contact?: string; phone?: string; address?: string; taxId?: string };
  to: { name: string; contact?: string; phone?: string; address?: string; taxId?: string };
  lines: DocLine[];
  totals: { subtotal: number; discount: number; taxable: number; vat: number; total: number; vatRate: number };
  notes: string[];
  terms: string[];
  reference: string | null;
  paidMinor: number;
};

type Props = {
  doc: DocModel;
  lang?: 'ar' | 'en';
  /** 'screen' shows the working surface; 'print' is what leaves the studio. */
  variant?: 'screen' | 'print';
};

function qtyLabel(q: number): string {
  return Number.isInteger(q) ? String(q) : q.toFixed(2).replace(/0$/, '');
}

export default function DocumentSheet({ doc, lang = 'ar', variant = 'screen' }: Props) {
  const isQuote = doc.kind === 'quote';
  const outstanding = balance(doc);
  return (
    <article className={`sheet sheet--${variant}`} dir="rtl" aria-label={`${DOC_TITLES[doc.kind]} ${doc.number}`}>
      <header className="sheet__head">
        <div className="sheet__brand">
          <span className="sheet__wordmark">لينو</span>
          <span className="mono micro sheet__brandline">
            {doc.from.name} · {doc.from.address}
          </span>
        </div>
        <div className="sheet__meta">
          <div className="sheet__kind">{DOC_TITLES[doc.kind]}</div>
          <div className="mono sheet__number">{doc.number}</div>
          <div className="mono micro dim">
            {formatDate(doc.issuedAt, lang)}
            {doc.dueAt ? ` · تُسدَّد في ${formatDate(doc.dueAt, lang)}` : ''}
          </div>
        </div>
      </header>

      <section className="sheet__parties">
        <div>
          <div className="mono micro dim">مقدَّم إلى</div>
          <div className="sheet__party">{doc.to.name}</div>
          {doc.to.contact && <div className="mono micro dim">{doc.to.contact}</div>}
          {doc.to.phone && <div className="mono micro dim">{doc.to.phone}</div>}
          {doc.to.taxId && <div className="mono micro dim">الرقم الضريبي: {doc.to.taxId}</div>}
        </div>
        <div className="sheet__meta-end mono micro dim">
          {doc.reference && <div>المرجع: {doc.reference}</div>}
          {isQuote && doc.validUntil && <div>صالح حتى {formatDate(doc.validUntil, lang)}</div>}
          {!isQuote && doc.paidMinor > 0 && <div>مدفوع: {formatMoney(doc.paidMinor, lang)}</div>}
          {!isQuote && <div>المتبقي: {formatMoney(outstanding, lang)}</div>}
        </div>
      </section>

      <table className="sheet__table">
        <thead>
          <tr>
            <th scope="col">البند</th>
            <th scope="col" className="num">الكمية</th>
            <th scope="col" className="num">السعر</th>
            <th scope="col" className="num">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {doc.lines.map((l: DocLine, i: number) => (
            <tr key={`${l.description}-${i}`}>
              <td>
                <span>{l.description}</span>
                {l.note && <span className="sheet__note">{l.note}</span>}
              </td>
              <td className="num">{qtyLabel(l.quantity)}</td>
              <td className="num">{formatPlain(l.unitMinor)}</td>
              <td className="num">{formatPlain(l.totalMinor)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="sheet__totals">
        <div className="sheet__totalrow">
          <span>الإجمالي قبل الخصم</span>
          <span className="num">{formatPlain(doc.totals.subtotal)}</span>
        </div>
        {doc.totals.discount > 0 && (
          <div className="sheet__totalrow">
            <span>الخصم</span>
            <span className="num">−{formatPlain(doc.totals.discount)}</span>
          </div>
        )}
        <div className="sheet__totalrow">
          <span>ضريبة القيمة المضافة {(doc.totals.vatRate * 100).toFixed(0)}%</span>
          <span className="num">{formatPlain(doc.totals.vat)}</span>
        </div>
        <div className="sheet__totalrow sheet__totalrow--grand">
          <span>الإجمالي المستحق</span>
          <span className="num">{formatMoney(doc.totals.total, lang)}</span>
        </div>
      </div>

      {doc.notes.length > 0 && (
        <section className="sheet__notes">
          <h3 className="mono micro">ملاحظات</h3>
          <ul>
            {doc.notes.map((n: string) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="sheet__terms">
        <h3 className="mono micro">الشروط</h3>
        <ol>
          {doc.terms.map((t: string) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      <footer className="sheet__foot">
        <div className="sheet__sign">
          <div className="sheet__signline" />
          <span className="mono micro dim">توقيع الطرف الأول</span>
        </div>
        <div className="sheet__stampwrap">
          <span className="stamp">{isQuote ? 'مُرسَل' : 'صادر'}</span>
        </div>
        <div className="mono micro dim sheet__footmeta">
          {doc.from.phone} · {doc.from.address}
        </div>
      </footer>
    </article>
  );
}
