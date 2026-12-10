// Operations — the paper register becoming one clean list
// (DESIGN.md §2.5; slice 7).
//
// Original SVG line art drawn in code from the job, not the technology:
// a paper register with wavy handwritten lines, folding (the folded
// corner) into a single clean list — the before/after as one drawing.
// Single-colour ink line drawing on warm white; exactly one coral accent
// (the first check on the clean list: the mess, resolved).
// Decorative, aria-hidden; the adjacent copy carries the meaning.
export default function OperationsIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* The paper register, tilted, with a folded corner. */}
        <g transform="rotate(-4 50 90)">
          <rect x="16" y="40" width="66" height="88" rx="6" />
          <path d="M66 40 H82 V56" />
          <path d="M26 60 q6 -4 12 0 t12 0 t12 0 t12 0" />
          <path d="M26 76 q6 -4 12 0 t12 0 t12 0 t12 0" />
          <path d="M26 92 q6 -4 12 0 t12 0 t12 0" />
          <path d="M26 108 q6 -4 12 0 t12 0 t12 0 t12 0" />
        </g>
        {/* The fold: the register becomes the list. */}
        <path d="M90 84 Q110 62 126 74" />
        <path d="M118 70 L126 74 L120 83" />
        {/* The single clean list: three rows, each a check and a line. */}
        <rect x="132" y="34" width="56" height="96" rx="6" />
        <path d="M156 56 H180" />
        <path d="M140 80 l4 4 l8 -9" />
        <path d="M156 80 H180" />
        <path d="M140 104 l4 4 l8 -9" />
        <path d="M156 104 H172" />
      </g>
      {/* One coral accent: the first check on the clean list. */}
      <path d="M140 56 l4 4 l8 -9" fill="none" stroke="#E75A3D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
