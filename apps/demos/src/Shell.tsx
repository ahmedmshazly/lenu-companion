import type { ReactNode } from 'react';
import { SECTORS } from '@lenu/presets/sectors.mjs';

const PATTERN_AR: Record<string, string> = {
  booking: 'حجز بمواعيد',
  ordering: 'طلبات',
  catalogue: 'كتالوج ومخزون',
  pipeline: 'متابعة عملاء',
};

export default function Shell({ sector, children }: { sector: any; children: ReactNode }) {
  return (
    <div className="dm">
      <a className="skip-link" href="#main">
        تخطَّ إلى المحتوى
      </a>
      <header className="dm__bar">
        <span className="dm__word">لينو</span>
        <span className="dm__sector-name">{sector.ar}</span>
        <span className="mono micro dm__pattern">{PATTERN_AR[sector.pattern]}</span>
        <label className="dm__switch mono micro">
          غيّر النشاط
          <select
            value={sector.slug}
            onChange={(e) => {
              location.href = `/demos/${e.target.value}`;
            }}
          >
            {SECTORS.map((s: any) => (
              <option key={s.slug} value={s.slug}>
                {s.ar}
              </option>
            ))}
          </select>
        </label>
      </header>
      <h1 className="sr-only">
        {sector.ar} — {PATTERN_AR[sector.pattern]}
      </h1>
      <div className="dm__notice mono micro">
        نموذج مستقل من لينو · بيانات تجريبية · لا يوجد نشاط حقيقي خلف هذه الشاشة
      </div>
      <main className="dm__main" id="main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
