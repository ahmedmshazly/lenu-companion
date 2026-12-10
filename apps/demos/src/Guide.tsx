import { useRef, useState } from 'react';
import Chrome from './Chrome';
import { useLang } from './i18n';

/**
 * The companion, folded in. It is a written guide that sits inside the product:
 * five stops, each one a rule the engine actually enforces, and no assistant
 * pretending to know more than the code does.
 */
/* data: station copy, translated at the render site */
const STATIONS = [
  { id: 'booking', ar: 'الحجز', href: '/demos/clinic-booking', copy: 'في الحجز: السعة والمهلة هما اللي بيحددوا المتاح، مش قائمة ثابتة. جرّب تحجز آخر ميعاد فاضي وشوفه بيتقفل.' },
  { id: 'ordering', ar: 'الطلب', href: '/demos/restaurant-ordering', copy: 'في الطلبات: كل ضغطة على + بتتغير في الإجمالي فوراً، والطلب بيتحرك خطوة واحدة بس كل مرة.' },
  { id: 'catalogue', ar: 'المخزون', href: '/demos/pharmacy-inventory', copy: 'في المخزون: الحجز بيخصم من المتاح، والبيع بيخصم من الموجود. الاتنين أرقام مختلفة وده مقصود.' },
  { id: 'pipeline', ar: 'العملاء', href: '/demos/real-estate-lead-crm', copy: 'في العملاء: المرحلة اللي قعد فيها العميل أكتر من مدتها بتتعلّم كمتأخر، والقاعدة مكتوبة مش محسوبة بالحس.' },
  { id: 'workspace', ar: 'المكتب', href: '/workspace', copy: 'في المكتب: كل رقم هنا جاي من نفس المحركات، ولو رقم مش مظبوط يبقى فيه قاعدة غلط في مكان واحد.' },
];

export function GuidePanel({ defaultStation = 0 }: { defaultStation?: number }) {
  const { t, lang } = useLang();
  const [at, setAt] = useState(defaultStation);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const station = STATIONS[at];

  function step(delta: number) {
    const next = (at + delta + STATIONS.length) % STATIONS.length;
    setAt(next);
    tabs.current[next]?.focus();
  }

  return (
    <aside className="guide" aria-label={t('الرفيق — دليل الورشة')}>
      <div className="guide__head">
        <span className="guide__mark" aria-hidden="true">
          ✳
        </span>
        <div>
          <h2 className="guide__title">{t('الرفيق')}</h2>
          <p className="mono micro dim">{t('دليل مكتوب، مش مساعد آلي')}</p>
        </div>
      </div>

      <div className="guide__tabs" role="tablist" aria-label={t('محطات الورشة')}>
        {STATIONS.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            role="tab"
            id={`station-${s.id}`}
            aria-selected={i === at}
            aria-controls={`panel-${s.id}`}
            tabIndex={i === at ? 0 : -1}
            className={`guide__tab ${i === at ? 'is-on' : ''}`}
            onClick={() => setAt(i)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') step(lang === 'ar' ? 1 : -1);
              if (e.key === 'ArrowRight') step(lang === 'ar' ? -1 : 1);
              if (e.key === 'Home') step(-at);
              if (e.key === 'End') step(STATIONS.length - 1 - at);
            }}
          >
            <span className="mono micro">{i + 1}</span>
            {t(s.ar)}
          </button>
        ))}
      </div>

      <div className="guide__body" role="tabpanel" id={`panel-${station.id}`} aria-labelledby={`station-${station.id}`} tabIndex={0}>
        <p className="guide__copy">{t(station.copy)}</p>
        <div className="guide__foot">
          <a className="guide__go mono micro" href={station.href}>
            {t('افتح الشاشة')}
          </a>
          <button className="guide__next mono micro" onClick={() => step(1)}>
            {t('المحطة اللي بعدها')} {lang === 'ar' ? '←' : '→'}
          </button>
        </div>
      </div>
    </aside>
  );
}

/** The reading version: every stop written out, so the guide can be read once
 *  instead of clicked through. The panel above is the same copy in the product. */
function GuideStops() {
  const { t, lang } = useLang();
  return (
    <ol className="stops">
      {STATIONS.map((s, i) => (
        <li key={s.id} className="stop">
          <span className="stop__n mono micro">{i + 1}</span>
          <div>
            <h3 className="stop__h">{t(s.ar)}</h3>
            <p className="stop__copy">{t(s.copy)}</p>
            <a className="mono micro stop__go" href={s.href}>
              {t('افتح الشاشة')} {lang === 'ar' ? '←' : '→'}
            </a>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function Guide() {
  const { t } = useLang();
  return (
    <Chrome wide>
      <div className="wk__head">
        <div>
          <p className="mono micro dim">{t('خمس محطات')}</p>
          <h2 className="wk__title">{t('الدليل')}</h2>
        </div>
        <p className="wk__lede">
          {t('كل محطة بتشرح قاعدة واحدة، والقاعدة دي هي اللي شغالة في المحرك. الدليل مكتوب مرة واحدة ومش بيتغير مع كل شاشة.')}
        </p>
      </div>
      <div className="guidepage">
        <GuideStops />
        <div className="guidepage__aside">
          <GuidePanel />
          <p className="pat__note">{t('الدليل بيتحرك معاك')}</p>
        </div>
      </div>
    </Chrome>
  );
}
