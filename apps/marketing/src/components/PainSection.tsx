import AntennaMark from './illustrations/AntennaMark';
import type { Copy } from '../lib/copy';

// PainSection — the loss, named (DESIGN.md §4.1.3, §5.3). After the
// hero and before the demos; the breathing zone the IA puts between hero
// and this section is slice 4's, directly above. Three recognitions in
// the owner's words, each ending in the same quiet turn, then the hard
// line and the demo-first turn with a real anchor to #demos. No numbers
// anywhere in this section — the loss is named in words, never counted.
//
// Extracted from App.tsx (PLAN.md §5, App.tsx split step 8). Moved
// verbatim: only the copy arrives as a prop, because it lives in
// App.tsx.
export default function PainSection({ c }: { c: Copy }) {
  return (
    <section id="pain" className="wrap pain" aria-labelledby="pain-title" data-reveal="true">
      <div className="pain-grid">
        <div className="pain-main">
          <p className="pain-eyebrow"><AntennaMark className="pain-mark" />{c.painEyebrow}</p>
          <h2 id="pain-title">{c.painTitle}</h2>
          <ul className="pain-list">
            {c.painItems.map((item) => (
              <li key={item}>
                <p className="pain-line">{item}</p>
                <p className="pain-turn">{c.painTurn}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="pain-aside">
          <p className="pain-close">{c.painClose}</p>
          <p className="pain-demo-first">{c.painDemoFirst}</p>
          <a className="primary" href="#demos">{c.painCta}<span aria-hidden>↗</span></a>
          <p className="quiet">{c.painFree}</p>
        </div>
      </div>
    </section>
  );
}
