import AntennaMark from './illustrations/AntennaMark';
import type { Copy } from '../lib/copy';

// FounderSection — the founder section, extracted from App.tsx (PLAN.md
// §5, App.tsx split step 7). Moved verbatim: only the copy and the
// Kigali-link opener arrive as props, because those live in App.tsx.
//
// Slice 12 — Founder, rebuilt (DESIGN.md §4.1.12, §5.3, §7 slice
// 12). Ahmed, one person, plainly: name, role (data engineer),
// MSc candidate at Carnegie Mellon University Africa,
// graduating May 2027, published paper with its link, portfolio
// link. Continuity as structure — documented code, data with
// the client, a written handover note, 30 days of fixes — not
// as reassurance. The Kigali semester is NOT restated here:
// the link below opens the FAQ answer, where it is answered
// once, in full, with dates. No city-origin claim.
export default function FounderSection({ c, onOpenKigaliFaq }: { c: Copy; onOpenKigaliFaq: () => void }) {
  return (
    <section id="founder" className="wrap section founder" aria-labelledby="founder-title" data-reveal="true">
      <p className="founder-eyebrow"><AntennaMark />{c.founderEyebrow}</p>
      <h2 id="founder-title">{c.founderTitle}</h2>
      <div className="founder-grid">
        <div className="founder-main">
          <h3>{c.founderName} · {c.founderRole}</h3>
          <p>{c.founderText}</p>
          <p>{c.founderContinuity}</p>
          <p className="founder-kigali"><a href="#faq-kigali" onClick={onOpenKigaliFaq}>{c.founderKigaliLink}</a></p>
        </div>
        <p className="founder-links">
          <a href="https://ahmdmshazly.me">{c.founderPortfolio}<span aria-hidden> ↗</span></a>
          <a href="https://doi.org/10.5281/zenodo.20712838">{c.founderPaper}<span aria-hidden> ↗</span></a>
        </p>
      </div>
    </section>
  );
}
