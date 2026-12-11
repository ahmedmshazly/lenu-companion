import AntennaMark from './illustrations/AntennaMark';
import ProcessHandoverIllustration from './illustrations/ProcessHandover';
import type { Copy } from '../lib/copy';

// ProcessSection — process as one artefact, extracted from App.tsx
// (PLAN.md §5, App.tsx split step 11). Moved verbatim: the copy arrives
// as a prop; the section has no state of its own.
// Phase Q R2 — Process as ONE artefact (DESIGN.md §4.1.8;
//     REVIEW.md Pass 2, finding 10). The three "artefacts" were
//     descriptions, not artefacts: the intake checklist was four
//     questions in a list, the before/after two paragraphs, the
//     handover note four claims — nothing inspectable. The
//     section is cut to the single strongest artefact, the
//     handover note (the most checkable claim: what the client
//     receives on delivery day), drawn in code as a real document
//     (components/illustrations/ProcessHandover.tsx, the slice-8
//     artefact approach) with its actual words as the checklist
//     beside it. One inspectable thing beats three described
//     ones. The intake questions and the before/after description
//     are deleted with the cut artefacts — their copy keys are
//     gone, not parked.
export default function ProcessSection({ c }: {
  c: Copy;
}) {
  return (
  <section id="process" className="wrap section process" aria-labelledby="process-title" data-reveal="true">
    <p className="process-eyebrow"><AntennaMark />{c.processEyebrow}</p>
    <h2 id="process-title">{c.processTitle}</h2>
    <p className="process-intro">{c.processIntro}</p>
    <div className="process-layout">
      <article className="process-artefact process-handover">
        <p className="process-kicker">{c.processHandoverKicker}</p>
        <h3>{c.processHandoverTitle}</h3>
        <figure className="process-document">
          <ProcessHandoverIllustration />
        </figure>
        <ul className="process-checklist">
          {c.processHandoverItems.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <p className="process-caption"><span>{c.processCaptionLabel}</span> {c.processHandoverCaption}</p>
      </article>
    </div>
    <p className="process-close"><a href="#demos">{c.processClose}</a></p>
  </section>
  );
}
