import { SECTORS } from '@lenu/presets/sectors.mjs';
import Chrome from './Chrome';
import { useLang, nm } from './i18n';
import Shell from './Shell';
import Workspace from './Workspace';
import Guide from './Guide';
import Booking from './patterns/Booking';
import Ordering from './patterns/Ordering';
import Catalogue from './patterns/Catalogue';
import Pipeline from './patterns/Pipeline';

function currentSlug(): string | null {
  const fromPath = location.pathname.match(/\/demos\/([a-z0-9-]+)/);
  if (fromPath?.[1]) return fromPath[1];
  return new URLSearchParams(location.search).get('sector');
}

export default function App() {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/workspace') return <Workspace />;
  if (path === '/guide') return <Guide />;

  const slug = currentSlug();
  const sector = SECTORS.find((s: any) => s.slug === slug);
  if (!sector) return <Index />;
  return (
    <Shell sector={sector}>
      {sector.pattern === 'booking' && <Booking sector={sector} />}
      {sector.pattern === 'ordering' && <Ordering sector={sector} />}
      {sector.pattern === 'catalogue' && <Catalogue sector={sector} />}
      {sector.pattern === 'pipeline' && <Pipeline sector={sector} />}
    </Shell>
  );
}

function Index() {
  const { t, lang } = useLang();
  return (
    <Chrome wide>
      <div className="wk__head">
        <div>
          <p className="mono micro dim">{t('نماذج · ١٥ نشاطاً · ٤ أنماط')}</p>
          <h2 className="wk__title">{t('نموذج واحد لكل نوع نشاط')}</h2>
        </div>
        <p className="wk__lede">
          {t(
            'كل نموذج يعمل ببيانات تجريبية، وكل نشاط يقرأ من نفس المحرك: الحجز يحمل سعة، والطلب يخصم مخزوناً، والعميل يتحرك في مرحلة واحدة كل مرة.'
          )}
        </p>
      </div>

      <p className="idx__cta">
        <a className="btn" href="/workspace">
          {t('افتح المكتب')}
        </a>
      </p>

      <ul className="idx">
        {SECTORS.map((s: any) => (
          <li key={s.slug}>
            <a href={`/demos/${s.slug}`}>
              <span className="dm__sector">{nm(s, lang)}</span>
              <span className="mono micro dim">
                {t(
                  s.pattern === 'booking'
                    ? 'حجز بمواعيد'
                    : s.pattern === 'ordering'
                      ? 'طلبات'
                      : s.pattern === 'catalogue'
                        ? 'كتالوج ومخزون'
                        : 'متابعة عملاء'
                )}
              </span>
              <span className="dm__arrow" aria-hidden="true">
                {lang === 'ar' ? '←' : '→'}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Chrome>
  );
}
