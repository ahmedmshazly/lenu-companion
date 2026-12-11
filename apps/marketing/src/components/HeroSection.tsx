import Mascot, { type MascotState } from './Mascot';
import type { Copy } from '../lib/copy';

// HeroSection — the hero (DESIGN.md §2.1, §4.1.1, §5.2, §7 slice 4).
// One idea per first screen: the giant Arabic tagline, enormous,
// starting at the reading edge; the mascot as the single visual
// counterweight, offset — not centred, not boxed. The gradient panel,
// orbit rings and sample card are deleted (§1.2.1): coral-as-a-field
// violated the brand guide's 65/25/10 proportion, and a coloured blob
// behind a mascot could belong to any startup. One primary CTA
// (WhatsApp) + one secondary (see the demos) + one quiet tertiary
// (enquiry from the site) + one proof cue — a single quiet line naming
// checkable real work, not a card, not a statistic. Eyebrow and header
// are untouched in this slice.
//
// Extracted from App.tsx (PLAN.md §5, App.tsx split step 8). Moved
// verbatim: the copy, the parent-owned mascot state (greet → follow →
// sleepy choreography lives in App.tsx) and the WhatsApp URL arrive as
// props.
export default function HeroSection({ c, heroMascot, whatsapp }: { c: Copy; heroMascot: MascotState; whatsapp: string }) {
  return (
    <section id="home" className="hero wrap">
      <div className="hero-copy">
        <span className="eyebrow">{c.eyebrow}</span>
        <h1>{c.title}</h1>
        <p className="lede">{c.sub}</p>
        <div className="actions">
          <a className="primary" href={whatsapp}>{c.cta}<span aria-hidden>↗</span></a>
          <a className="secondary" href="#demos">{c.second}</a>
        </div>
        <p className="hero-tertiary"><a href="#contact">{c.heroTertiary}</a></p>
        <p className="hero-proof">{c.heroProof}</p>
      </div>
      <div className="hero-mascot">
        <Mascot state={heroMascot} />
      </div>
    </section>
  );
}
