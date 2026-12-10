import { SECTORS } from '@lenu/presets/sectors.mjs';
import Shell from './Shell';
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
  return (
    <div className="dm">
      <header className="dm__bar">
        <span className="dm__word">لينو</span>
        <span className="mono micro dim">نماذج · ١٥ نشاطاً · ٤ أنماط</span>
      </header>
      <main className="dm__index">
        <h1>نموذج واحد لكل نوع نشاط</h1>
        <p className="soft">
          كل نموذج يعمل ببيانات تجريبية، وكل نشاط يقرأ من نفس المحرك: الحجز يحمل سعة، والطلب يخصم مخزوناً، والعميل
          يتحرك في مرحلة واحدة كل مرة.
        </p>
        <ul>
          {SECTORS.map((s: any) => (
            <li key={s.slug}>
              <a href={`/demos/${s.slug}`}>
                <span className="dm__sector">{s.ar}</span>
                <span className="mono micro dim">{s.pattern}</span>
                <span className="dm__arrow" aria-hidden="true">←</span>
              </a>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
