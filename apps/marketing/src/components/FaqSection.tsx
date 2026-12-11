import type { Copy } from '../lib/copy';

// FaqSection — the FAQ section, extracted from App.tsx (PLAN.md §5,
// App.tsx split step 7). Moved verbatim: only the copy and the WhatsApp
// URL arrive as props, because those live in App.tsx.
export default function FaqSection({ c, whatsapp }: { c: Copy; whatsapp: string }) {
  return (
    <section id="faq" className="wrap section faq" aria-labelledby="faq-title" data-reveal="true">
      {/* Phase Q R2 — the FAQ head is the big-statement one (REVIEW.md
          Pass 2, finding 11): the eyebrow carries no antenna mark,
          and the h2 is one scale up (see .faq h2) — the left column
          is a statement, the answers sit beside it. */}
      <p className="faq-eyebrow">{c.faqEyebrow}</p>
      <h2 id="faq-title">{c.faqTitle}</h2>
      <div>{c.faq.map(([q, a, link], i) => (
        <details key={q} id={i === 2 ? 'faq-kigali' : undefined}>
          <summary>{q}</summary>
          <p>{a}</p>
          {link === 'pricing' ? <p><a href="#pricing">{c.faqPricingLink}</a></p> : null}
          <p className="faq-ask"><a href={whatsapp}>{c.faqAsk}</a></p>
        </details>
      ))}</div>
    </section>
  );
}
