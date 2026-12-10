import { useEffect, useState } from 'react';
import { STAGES, advance, canAdvance, isStale, daysInStage, seedLeads, STAGE_DAYS } from '@lenu/presets/pipeline.mjs';
import { apiEnabled, demoApi } from '../api';
import { useLang } from '../i18n';
import Money from '../Money';

const STAGE_AR: Record<string, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  visit: 'معاينة',
  reserved: 'محجوز',
  won: 'تم الاتفاق',
  lost: 'مغلق',
};

export default function Pipeline({ sector }: { sector: any }) {
  const { t, lang } = useLang();
  const [leads, setLeads] = useState(() => seedLeads(sector));
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [live, setLive] = useState(apiEnabled);
  const useRoutes = apiEnabled && live;

  useEffect(() => {
    if (!apiEnabled) return;
    let alive = true;
    demoApi.leads(sector.slug).then((r) => {
      if (!alive) return;
      if (r.ok) setLeads(r.data.leads);
      else setLive(false);
    });
    return () => {
      alive = false;
    };
  }, [sector.slug]);

  async function move(id: string, to: string) {
    if (useRoutes) {
      const r = await demoApi.advance(sector.slug, id, to);
      if (!r.ok) {
        setNote(t('الخادم رفض الانتقال: {e}', { e: r.error }));
        return;
      }
      setLeads((ls) => ls.map((l) => (l.id === id ? r.data.lead : l)));
      setNote('');
      return;
    }
    setLeads((ls) => ls.map((l) => (l.id === id ? advance(l, to) : l)));
  }

  const pipelineValue = leads
    .filter((l) => l.status !== 'won' && l.status !== 'lost')
    .reduce((n, l) => n + l.valueMinor, 0);
  const stale = leads.filter((l) => isStale(l)).length;

  return (
    <div className="pat">
      <div className="pat__main">
        <section className="pat__block">
          <h2 className="pat__h">{t('العملاء')}<span className="pat__hint">{t('كل عميل بيتحرك مرحلة واحدة كل مرة، والمرحلة اللي قعد فيها أكتر من مدتها بتتعلّم')}</span>
          </h2>
          <ul className="leads">
            {leads.map((l) => {
              const next = STAGES.filter((s) => canAdvance(l.status, s) && s !== 'lost');
              const limit = STAGE_DAYS[l.status];
              return (
                <li key={l.id} className={isStale(l) ? 'is-stale' : ''}>
                  <div className="leads__row">
                    <button className="leads__head" onClick={() => setOpen(open === l.id ? null : l.id)} aria-expanded={open === l.id}>
                      <span className="mono micro dim leads__id">{l.id}</span>
                      <span className="leads__name">{lang === 'en' ? (l.nameEn ?? l.name) : l.name}</span>
                      <span className={`leads__stage leads__stage--${l.status}`}>{t(STAGE_AR[l.status])}</span>
                      <span className="mono micro dim">
                        {t('{n} يوم', { n: daysInStage(l) })}{limit ? t(' من {n}', { n: limit }) : ''}
                      </span>
                      <span className="leads__value">
                        <Money value={l.valueMinor} />
                      </span>
                      <span className="leads__chev" aria-hidden="true">
                        {open === l.id ? '−' : '+'}
                      </span>
                    </button>
                    {next.length > 0 && (
                      <button className="btn btn--quiet btn--sm leads__next" onClick={() => move(l.id, next[0])}>
                        {t(STAGE_AR[next[0]])}
                      </button>
                    )}
                  </div>
                  {open === l.id && (
                    <div className="leads__body">
                      <p className="mono micro dim">
                        {t('المرحلة: {s} · آخر تحديث {n} يوم · {h} حركة مسجلة', {
                          s: t(STAGE_AR[l.status]),
                          n: daysInStage(l),
                          h: l.history.length,
                        })}{' '}
                        {isStale(l) ? t('متأخر عن مدة المرحلة') : t('داخل مدة المرحلة')}
                      </p>
                      <div className="flow">
                        {STAGES.filter((s) => canAdvance(l.status, s)).map((s) => (
                          <button
                            key={s}
                            className={`flow__step ${s === 'lost' ? 'flow__step--quiet' : ''}`}
                            onClick={() => move(l.id, s)}
                          >
                            {s === 'lost' ? t('إغلاق') : t('انقل إلى {s}', { s: t(STAGE_AR[s]) })}
                          </button>
                        ))}
                        {STAGES.filter((s) => canAdvance(l.status, s)).length === 0 && (
                          <span className="mono micro dim">{t('مرحلة نهائية — مفيش انتقالات مسموحة.')}</span>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="pat__block pat__block--tight">
          <h2 className="pat__h">{t('قواعد الانتقال')}</h2>
          <ol className="steps">
            <li>
              <span className="steps__n">{t('١')}</span>{t('العميل بيتحرك مرحلة واحدة لقدام في المرة. مش ممكن يتخطى مرحلة أو يرجع لورا.')}</li>
            <li>
              <span className="steps__n">{t('٢')}</span>{t('الإغلاق متاح من أي مرحلة، والعميل المقفول بس هو اللي يقدر يرجع للتواصل تاني.')}</li>
            <li>
              <span className="steps__n">{t('٣')}</span>{t('المدة المسموحة لكل مرحلة مكتوبة: جديد يوم، تواصل ٣، معاينة ٥، حجز ٧. اللي يعديها بيتعلّم كمتأخر.')}</li>
          </ol>
        </section>
      </div>

      <aside className="pat__side">
        <div className="pat__card">
          <h2 className="pat__h">{t('قمع المراحل')}</h2>
          <ul className="funnel">
            {STAGES.map((s) => {
              const n = leads.filter((l) => l.status === s).length;
              const share = leads.length ? Math.round((n / leads.length) * 100) : 0;
              return (
                <li key={s}>
                  <span className="funnel__name">{t(STAGE_AR[s])}</span>
                  <span className="funnel__bar">
                    <span className={`funnel__fill funnel__fill--${s}`} style={{ inlineSize: `${share}%` }} />
                  </span>
                  <span className="mono micro dim">{n}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="pat__card">
          <h2 className="pat__h">{t('الملخص')}</h2>
          <dl className="pat__sum">
            <div>
              <dt>{t('عملاء مفتوحين')}</dt>
              <dd>{leads.filter((l) => l.status !== 'won' && l.status !== 'lost').length}</dd>
            </div>
            <div>
              <dt>{t('متأخرين عن المرحلة')}</dt>
              <dd className={stale ? 'is-warn' : ''}>{stale}</dd>
            </div>
            <div className="is-grand">
              <dt>{t('قيمة الفرص المفتوحة')}</dt>
              <dd>
                <Money value={pipelineValue} />
              </dd>
            </div>
          </dl>
          {apiEnabled && (
            <p className={`pat__live mono micro ${useRoutes ? 'is-live' : ''}`}>
              {useRoutes ? t('العملاء من الخادم') : t('الخادم مش متاح — الشاشة شغالة على المحرك المحلي')}
            </p>
          )}
          {note && (
            <p className="notice" role="status" aria-live="polite">
              {note}
            </p>
          )}
          <p className="pat__note">{t('عميل قعد في مرحلة أكثر من المدة المسموحة بيتعلّم كمتأخر — قاعدة مكتوبة، مش إحساس. المرحلة النهائية مبتتأخرش.')}</p>
        </div>
      </aside>
    </div>
  );
}
