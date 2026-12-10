import type { ReactNode } from 'react';
import { SECTORS } from '@lenu/presets/sectors.mjs';
import { useLang } from './i18n';

export const PATTERN_AR: Record<string, string> = {
  booking: 'حجز بمواعيد',
  ordering: 'طلبات',
  catalogue: 'كتالوج ومخزون',
  pipeline: 'متابعة عملاء',
};

export const PATTERN_EN: Record<string, string> = {
  booking: 'Appointments',
  ordering: 'Orders',
  catalogue: 'Catalogue and stock',
  pipeline: 'Leads',
};

/**
 * One bar for the whole product: the wordmark, the three surfaces, the sector
 * switcher when a sector is in view, and the language toggle. Arabic is the
 * default; English is one press away and the direction flips with it.
 */
export default function Chrome({
  sector,
  children,
  wide = false,
}: {
  sector?: any;
  children: ReactNode;
  wide?: boolean;
}) {
  const { lang, setLang, t } = useLang();
  const here = location.pathname;
  const pattern = sector ? (lang === 'en' ? PATTERN_EN[sector.pattern] : PATTERN_AR[sector.pattern]) : '';
  /* a language is named in its own language, so this label is never translated */
  const otherLang = lang === 'ar' ? 'English' : 'العربية';

  return (
    <div className={`dm ${wide ? 'dm--wide' : ''}`}>
      <a className="skip-link" href="#main">
        {t('تخطَّ إلى المحتوى')}
      </a>
      <header className="dm__bar">
        <a className="dm__word" href="/" aria-label={t('الأنشطة')}>
          {t('لينو')}
        </a>
        <nav className="dm__nav" aria-label={t('الأنشطة')}>
          <a href="/workspace" className={here === '/workspace' ? 'is-on' : ''}>
            {t('المكتب')}
          </a>
          <a href="/" className={here === '/' || here.startsWith('/demos') ? 'is-on' : ''}>
            {t('الأنشطة')}
          </a>
          <a href="/guide" className={here === '/guide' ? 'is-on' : ''}>
            {t('الدليل')}
          </a>
        </nav>
        {sector && (
          <>
            <span className="dm__sector-name">{lang === 'en' ? sector.en : sector.ar}</span>
            <span className="mono micro dm__pattern">{pattern}</span>
          </>
        )}

        <div className="dm__tools">
          {sector && (
            <label className="dm__switch mono micro">
              {t('غيّر النشاط')}
              <select
                value={sector.slug}
                onChange={(e) => {
                  location.href = `/demos/${e.target.value}`;
                }}
              >
                {SECTORS.map((s: any) => (
                  <option key={s.slug} value={s.slug}>
                    {lang === 'en' ? s.en : s.ar}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            className="dm__lang mono micro"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            aria-label={t('اللغة')}
          >
            {otherLang}
          </button>
        </div>
      </header>
      <h1 className="sr-only">{sector ? `${lang === 'en' ? sector.en : sector.ar} — ${pattern}` : t('الأنشطة')}</h1>
      <div className="dm__notice mono micro">
        {t('نموذج مستقل من لينو · بيانات تجريبية · لا يوجد نشاط حقيقي خلف هذه الشاشة')}
      </div>
      <main className="dm__main" id="main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
