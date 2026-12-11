import AntennaMark from './illustrations/AntennaMark';
import ServiceArt from './ServiceArt';
import type { Copy } from '../lib/copy';
import type { Service } from '../lib/data';
import type { Lang } from '../useLanguage';

// ServicesSection — services as sector thinking, extracted from App.tsx
// (PLAN.md §5, App.tsx split step 10). Moved verbatim: the copy, the
// language, the dominant + cluster services and the WhatsApp URL arrive as
// props; the services data itself lives in lib/data.ts.
// Slice 7 — Services as sector thinking (DESIGN.md §4.1.5, §7 slice 7;
//     RESEARCH_DESIGN synthesis principles 2 and 7). The 4-equal-card
//     grid is deleted as a pattern: one dominant service (Operations,
//     7/12 at the reading edge) + a supporting cluster of three on 4/12,
//     separated by hairline rules — no card borders, no backgrounds, no
//     shadows. Each service is named for the job it does, with a sector
//     example and "what you get", an original SVG illustration drawn in
//     code from the job (components/illustrations/), and real links: its
//     matching demo and the case note that proves it. No service is a
//     dead end — the decorative arrow that linked nowhere is gone. The
//     dominant service also links to the demo gallery (#demos).

export default function ServicesSection({ c, lang, dominantService, clusterServices, whatsapp }: {
  c: Copy;
  lang: Lang;
  dominantService: Service;
  clusterServices: Service[];
  whatsapp: string;
}) {
  return (
  <section id="services" className="wrap section" aria-labelledby="services-title" data-reveal="true">
    <p className="services-eyebrow"><AntennaMark />{c.servicesEyebrow}</p>
    <h2 id="services-title">{c.servicesTitle}</h2>
    <p className="services-intro">{c.servicesIntro}</p>
    <div className="services-layout">
      <article className="service-dominant" data-service={dominantService.id}>
        <div className="service-dominant-art"><ServiceArt id={dominantService.id} /></div>
        <p className="service-kicker">{c.servicesDominantKicker}</p>
        <h3>{lang === 'ar' ? dominantService.ar.name : dominantService.en.name}</h3>
        <p className="service-job">{lang === 'ar' ? dominantService.ar.job : dominantService.en.job}</p>
        <p className="service-get"><span>{c.servicesGetLabel}</span> {lang === 'ar' ? dominantService.ar.get : dominantService.en.get}</p>
        <p className="service-example"><span>{c.servicesExampleLabel}</span> {lang === 'ar' ? dominantService.ar.example : dominantService.en.example}</p>
        <p className="service-links">
          <a href={'/demos/' + dominantService.demo + '/'}>{c.servicesDemo}<span aria-hidden> ↗</span></a>
          <a href="#demos">{c.servicesAllDemos}<span aria-hidden> ↗</span></a>
          <a href={'#' + dominantService.caseNote}>{c.servicesCase}<span aria-hidden> ↗</span></a>
        </p>
      </article>
      <div className="services-cluster">
        {clusterServices.map((s) => {
          const t = lang === 'ar' ? s.ar : s.en;
          return (
            <article key={s.id} className="service-cluster-item" data-service={s.id}>
              <div className="service-cluster-art"><ServiceArt id={s.id} /></div>
              <div className="service-cluster-text">
                <h3>{t.name}</h3>
                <p className="service-job">{t.job}</p>
                <p className="service-get"><span>{c.servicesGetLabel}</span> {t.get}</p>
                <p className="service-example"><span>{c.servicesExampleLabel}</span> {t.example}</p>
                <p className="service-links">
                  <a href={'/demos/' + s.demo + '/'}>{c.servicesDemo}<span aria-hidden> ↗</span></a>
                  <a href={'#' + s.caseNote}>{c.servicesCase}<span aria-hidden> ↗</span></a>
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
    <p className="services-close"><a href={whatsapp}>{c.servicesClose}</a></p>
  </section>
  );
}
