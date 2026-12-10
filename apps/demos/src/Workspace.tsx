import { useMemo } from 'react';
import Chrome from './Chrome';
import { useLang, nm } from './i18n';
import { GuidePanel } from './Guide';
import { summarise, LOW_STOCK_LINE } from './workspace';
import { formatDate, weekday } from '@lenu/ledger';
import Money from './Money';

/**
 * Direction B's instrument, living inside direction A's ledger. The workspace
 * is where a person starts the day: four figures that come from the same
 * engines as the sector screens, one strip for the week ahead, and the short
 * list of things that are actually waiting on a decision.
 */
export default function Workspace() {
  const { t, lang } = useLang();
  const sum = useMemo(() => summarise(), []);
  const dayName = (d: string) => weekday(d, lang);

  return (
    <Chrome wide>
      <div className="wk__head">
        <div>
          <p className="mono micro dim">{formatDate(sum.date, lang)}</p>
          <h2 className="wk__title">{t('المكتب')}</h2>
        </div>
        <p className="wk__lede">{t('أربعة أرقام من نفس المحركات اللي بتشغّل الأنشطة. أي رقم هنا بيتغير لما قاعدة تتغير.')}</p>
      </div>

      <div className="wk__grid">
        <section className="wk__main">
          <div className="tiles">
            <article className="tile">
              <h3 className="tile__label">{t('حجوزات النهاردة')}</h3>
              <p className="tile__num mono">{sum.bookings.count}</p>
              <p className="tile__meta mono micro">
                {t('{n} ميعاد فاضي', { n: sum.bookings.freeSlots })} · {t('مقدم')}{' '}
                <Money value={sum.bookings.depositsMinor} />
              </p>
            </article>
            <article className="tile">
              <h3 className="tile__label">{t('طلبات شغالة')}</h3>
              <p className="tile__num mono">{sum.orders.inFlight}</p>
              <p className="tile__meta mono micro">
                {t('{n} مستني تأكيد ·', { n: sum.orders.waiting })} <Money value={sum.orders.valueMinor} />
              </p>
            </article>
            <article className="tile">
              <h3 className="tile__label">{t('أصناف تحت الحد')}</h3>
              <p className="tile__num mono">{sum.stock.belowLine}</p>
              <p className="tile__meta mono micro">
                {t('الحد {n} وحدات', { n: LOW_STOCK_LINE })} · <Money value={sum.stock.valueMinor} />
              </p>
            </article>
            <article className="tile">
              <h3 className="tile__label">{t('قيمة الفرص المفتوحة')}</h3>
              <p className="tile__num mono">
                <Money value={sum.leads.openValueMinor} />
              </p>
              <p className="tile__meta mono micro">
                {t('{n} عميل · {s} متأخر', { n: sum.leads.open, s: sum.leads.stale })}
              </p>
            </article>
          </div>

          <section className="wk__week" aria-labelledby="week-h">
            <h3 className="wk__h" id="week-h">
              {t('الأسبوع الجاي')}
            </h3>
            <div className="week" role="list">
              {sum.week.map((d) => {
                const max = Math.max(...sum.week.map((w) => w.bookings), 1);
                return (
                  <div className="week__day" role="listitem" key={d.date}>
                    <span className="week__bar" style={{ height: `${Math.max(6, (d.bookings / max) * 100)}%` }} aria-hidden="true" />
                    <span className="week__n mono micro">{d.bookings}</span>
                    <span className="week__wd micro">{dayName(d.date)}</span>
                  </div>
                );
              })}
            </div>
            <p className="mono micro dim">{t('عدد الحجوزات المتوقعة في كل يوم عبر كل أنشطة الحجز')}</p>
          </section>

          <section className="wk__needs" aria-labelledby="needs-h">
            <h3 className="wk__h" id="needs-h">
              {t('محتاج قرارك')}
            </h3>
            {sum.needs.length === 0 ? (
              <p className="empty">{t('مفيش حاجة مستنية.')}</p>
            ) : (
              <ul className="needs">
                {sum.needs.map((need) => (
                  <li key={need.id}>
                    <a className="need" href={need.href}>
                      <span className={`need__kind mono micro need__kind--${need.kind}`}>
                        {t(
                          need.kind === 'lead'
                            ? 'عميل'
                            : need.kind === 'stock'
                              ? 'مخزون'
                              : need.kind === 'order'
                                ? 'طلب'
                                : 'حجز'
                        )}
                      </span>
                      <span className="need__text">
                        {t(need.text, (lang === 'en' ? need.varsEn : need.vars) ?? need.vars)}
                        {need.stageAr ? ` ${t(need.stageAr)}` : ''}
                      </span>
                      <span className="need__sector micro">{lang === 'en' ? need.sectorEn : need.sectorAr}</span>
                      <span className="need__arrow" aria-hidden="true">
                        {lang === 'ar' ? '←' : '→'}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="wk__sectors" aria-labelledby="sectors-h">
            <h3 className="wk__h" id="sectors-h">
              {t('كل الأنشطة')}
            </h3>
            <div className="sectorcols">
              {sum.sectors.map((group) => (
                <div key={group.pattern} className="sectorcol">
                  <h4 className="mono micro dim">
                    {t(
                      group.pattern === 'booking'
                        ? 'حجز بمواعيد'
                        : group.pattern === 'ordering'
                          ? 'طلبات'
                          : group.pattern === 'catalogue'
                            ? 'كتالوج ومخزون'
                            : 'متابعة عملاء'
                    )}
                  </h4>
                  <ul>
                    {group.items.map((s) => (
                      <li key={s.slug}>
                        <a href={`/demos/${s.slug}`}>{nm(s, lang)}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </section>

        <div className="wk__side">
          <GuidePanel defaultStation={4} />
        </div>
      </div>
    </Chrome>
  );
}
