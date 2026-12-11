import AntennaMark from './illustrations/AntennaMark';
import { engagementWhatsApp } from '../lib/whatsapp';
import type { Copy } from '../lib/copy';
import type { Lang } from '../useLanguage';

// PricingSection — pricing, made legible, extracted from App.tsx
// (PLAN.md §5, App.tsx split step 12). Moved verbatim: the copy and
// language arrive as props; the section has no state of its own.
// Slice 11 — Pricing, made legible (DESIGN.md §7 slice 11, §4.1.9,
// §5.5; RESEARCH_DESIGN principle 8; RESEARCH_CONTENT_COMMERCIAL
// §4). The SaaS-style 3-tier card grid is DELETED as a pattern:
// three engagements named by outcome, each outcome first, then
// description, then price, then what moves it, then what is not
// included, then the CTA. The honesty furniture sits next to the
// prices, not in a footnote: the illustrative label is the first
// line, VAT is named next to every price figure, and the prices
// carry a "last reviewed" date — never a "valid until" date (no
// validity date exists to publish). Care is its own optional line
// per engagement, separated by a hairline. No "Most popular"
// badge (which engagement is most common is unconfirmed,
// DESIGN.md §5.7.9), no monthly toggle, no feature checklist,
// no specificity switch (the two Presence starting prices are
// unconfirmed, §5.7.10). No inclusions list: exact tier
// inclusions are unconfirmed (§5.7.1) and are not guessed. No
// per-tier timeline: unconfirmed (§5.7.4). The CTA is a
// conversation — WhatsApp with a prefilled draft naming the
// engagement, or the enquiry form — never a checkout. The section
// keeps id="pricing" and its nav position.
export default function PricingSection({ c, lang }: {
  c: Copy;
  lang: Lang;
}) {
  return (  <section id="pricing" className="wrap section pricing-section" aria-labelledby="pricing-title" data-reveal="true">
    <p className="pricing-eyebrow"><AntennaMark />{c.pricingEyebrow}</p>
    {/* Phase Q R2 — the pricing head is the inverted one (REVIEW.md
        Pass 2, finding 11): the honesty furniture leads, the h2
        follows it as the lead-in to the engagements — the section
        opens with what the prices ARE (indicative, VAT, last
        reviewed) before it names itself. */}
    <div className="pricing-honesty">
      <p><strong>{c.pricingNote}</strong></p>
      <p>{c.pricingFinal}</p>
      <p>{c.vatNote}</p>
      <p>{c.pricingReviewed}</p>
    </div>
    <h2 id="pricing-title">{c.pricingTitle}</h2>
    <div className="pricing-list">
      {c.engagements.map((e, i) => (
        <article key={e.name} className="pricing-engagement" data-reveal="true" data-reveal-delay={i * 60}>
          <div className="pricing-main">
            <h3>{e.name}</h3>
            <p className="pricing-outcome">{e.outcome}</p>
            <p>{e.description}</p>
            <dl className="pricing-details">
              <div className="pricing-detail">
                <dt>{c.pricingLeversLabel}</dt>
                <dd><ul>{e.levers.map((l) => <li key={l}>{l}</li>)}</ul></dd>
              </div>
              <div className="pricing-detail">
                <dt>{c.pricingExclusionsLabel}</dt>
                <dd><ul>{e.exclusions.map((x) => <li key={x}>{x}</li>)}</ul></dd>
              </div>
            </dl>
          </div>
          <div className="pricing-side">
            <p className="pricing-price"><strong dir="ltr">{e.price}</strong>{e.priceUnit ? <span> {e.priceUnit}</span> : null}</p>
            <p className="pricing-vat">{c.pricingVatShort}</p>
            <p className="pricing-care">{c.pricingCareLabel} <span dir="auto">{e.care}</span></p>
            <p className="pricing-cta"><a className="primary" href={engagementWhatsApp(e, lang)}>{c.pricingCta}<span aria-hidden> ↗</span></a></p>
            <p className="pricing-cta-alt"><a href="#contact">{c.pricingCtaAlt}<span aria-hidden> ↗</span></a></p>
          </div>
        </article>
      ))}
    </div>
    <p className="pricing-care-note">{c.pricingCareNote}</p>
    <div className="pricing-faq">
      <h3>{c.pricingFaqTitle}</h3>
      {c.pricingFaq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </div>
  </section>  );
}
