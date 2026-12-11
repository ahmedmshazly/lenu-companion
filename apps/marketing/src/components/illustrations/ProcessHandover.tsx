// ProcessHandover — the handover note as a drawn document (Phase Q R2,
// DESIGN.md §4.1.8; REVIEW.md Pass 2, finding 10). Phase Q found the
// process "artefacts" were descriptions, not artefacts: nothing in the
// section could be inspected. The section is cut to ONE artefact — the
// handover note, the most checkable claim (the client receives the code,
// the data, written guidance, and 30 days of fixes) — and this is the
// drawn document itself: a sheet with its title line, four checked
// rows, and a signature line, in the slice-8 artefact approach (the
// case-note illustrations). Single-colour ink line drawing on warm
// white; exactly one coral accent (the check on the last row — the
// fixes the client does not pay for). This is a drawn representation
// of the note, not a scan — the note's actual words are the checklist
// beside it, in the page's own copy, so they switch language with the
// page. Decorative, aria-hidden; the adjacent copy carries the meaning.
export default function ProcessHandoverIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* The sheet. */}
        <rect x="34" y="14" width="132" height="132" rx="6" />
        {/* Title line. */}
        <rect x="48" y="28" width="76" height="10" rx="3" fill="#29282D" stroke="none" />
        {/* Four checked rows: the four things the client receives. */}
        <path d="M48 56 l5 5 l8 -9" />
        <path d="M70 58 H152" />
        <path d="M48 80 l5 5 l8 -9" />
        <path d="M70 82 H152" />
        <path d="M48 104 l5 5 l8 -9" />
        <path d="M70 106 H152" />
        <path d="M48 128 l5 5 l8 -9" />
        <path d="M70 130 H152" />
      </g>
      {/* One coral accent: the last check is coral — the 30 days of
          fixes, the line that costs the client nothing. */}
      <path d="M48 128 l5 5 l8 -9" fill="none" stroke="#E75A3D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
