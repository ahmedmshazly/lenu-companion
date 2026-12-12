import type { Ref } from 'react';
import type { Copy } from '../lib/copy';

// LegalView — the privacy/terms pages, extracted from App.tsx
// (PLAN.md §5, App.tsx split step 15). Moved verbatim: the copy and
// the open page arrive as props, the heading ref arrives so the
// parent's view-change focus effect still targets this h1; the legal
// state, hash listening and focus/title effects stay parent-owned in
// App.tsx.
export default function LegalView({ c, legal, headingRef }: {
  c: Copy;
  legal: 'privacy' | 'terms';
  headingRef: Ref<HTMLHeadingElement>;
}) {
  return (
    <main className="wrap legal" id="main" tabIndex={-1}>
      <a href="#home">{c.home}</a>
      <h1 ref={headingRef} tabIndex={-1}>{legal === 'privacy' ? c.privacyTitle : c.termsTitle}</h1>
      {(legal === 'privacy' ? c.privacyParas : c.termsParas).map((p) => <p key={p.slice(0, 24)} data-reveal="true">{p}</p>)}
    </main>
  );
}
