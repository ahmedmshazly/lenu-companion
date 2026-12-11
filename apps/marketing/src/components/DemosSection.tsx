import type { Ref } from 'react';
import AntennaMark from './illustrations/AntennaMark';
import type { Copy } from '../lib/copy';
import { demos } from '../lib/data';
import { demoWhatsApp } from '../lib/whatsapp';
import type { Lang } from '../useLanguage';

// DemosSection — the demo index as proof, extracted from App.tsx (PLAN.md §5,
// App.tsx split step 9). Moved verbatim: the copy, the language, the
// open-row state and the row toggle arrive as props; the FLIP row-expansion
// logic itself (toggleDemo + the layout effect) stays parent-owned in
// App.tsx, as does the demo data (lib/data.ts).
// Slice 6 — Demo index as proof (DESIGN.md §4.1.4, §7 slice 6;
//     RESEARCH_DESIGN principle 2.2: the work is the menu). The
//     3-column card grid is deleted as a pattern: the 15 demos are
//     a typographic index (Sohag sectors first), each row expanding
//     in place (FLIP) to a one-line preview of what is inside +
//     open + WhatsApp. The clinic booking demo is the featured
//     entry at the top — a framed preview, NOT a rebuilt wizard.
//     The clinic demo is a static page that reads no hash or query
//     (its view switching is click-only: showView on tab buttons),
//     so no deep link into its booking step exists; the featured
//     entry therefore describes the real booking steps honestly
//     and links to the real demo, labelled as such (see
//     featuredNote). Demos themselves are untouched; every link
//     is /demos/<slug>/.

export default function DemosSection({ c, lang, openDemo, onToggleDemo, demoListRef }: {
  c: Copy;
  lang: Lang;
  openDemo: string | null;
  onToggleDemo: (slug: string) => void;
  demoListRef: Ref<HTMLDivElement>;
}) {
  return (
  <section id="demos" className="wrap section" aria-labelledby="demos-title" data-reveal="true">
    <p className="demo-eyebrow"><AntennaMark />{c.demosEyebrow}</p>
    <h2 id="demos-title">{c.demosTitle}</h2>
    <p className="demo-intro">{c.demosIntro}</p>
    <div className="demo-featured">
      <p className="demo-featured-eyebrow">{c.featuredEyebrow}</p>
      <h3 className="demo-featured-title">{c.featuredTitle}</h3>
      <p className="demo-featured-line">{c.featuredLine}</p>
      <p className="demo-featured-note">{c.featuredNote}</p>
      <p className="demo-featured-actions">
        <a className="primary" href="/demos/clinic-booking/">{c.featuredOpen}<span aria-hidden> ↗</span></a>
        <a className="demo-featured-ask" href={demoWhatsApp(demos.find((d) => d.slug === 'clinic-booking') ?? demos[0], lang)}>{c.demoAsk}</a>
      </p>
      <p className="demo-featured-label">{c.demoLabel}</p>
    </div>
    <div className="demo-index" ref={demoListRef}>
      {demos.map((d) => {
        const open = openDemo === d.slug;
        return (
          <article key={d.slug} className="demo-row" data-demo-row={d.slug}>
            <button type="button" className="demo-row-head" aria-expanded={open} aria-controls={'demo-detail-' + d.slug} onClick={() => onToggleDemo(d.slug)}>
              <span className="demo-row-text">
                <span className="demo-row-name">{lang === 'ar' ? d.ar : d.en}<span className="demo-row-go" aria-hidden="true"> ↗</span></span>
                <span className="demo-row-line">{lang === 'ar' ? d.arLine : d.enLine}</span>
                <span className="demo-row-label">{c.demoLabel}</span>
              </span>
              <span className="demo-row-chevron" aria-hidden="true" />
            </button>
            <div className="demo-row-detail" id={'demo-detail-' + d.slug} hidden={!open}>
              <p className="demo-row-inside"><span className="demo-row-inside-label">{c.demoInside} </span>{lang === 'ar' ? d.arInside : d.enInside}</p>
              <p className="demo-row-actions">
                <a className="demo-row-open" href={'/demos/' + d.slug + '/'}>{c.demoOpen}<span aria-hidden> ↗</span></a>
                <a className="demo-row-ask" href={demoWhatsApp(d, lang)}>{c.demoAsk}</a>
              </p>
            </div>
          </article>
        );
      })}
    </div>
  </section>
  );
}
