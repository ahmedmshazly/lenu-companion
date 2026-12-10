// Data — scattered dots converging into one line (DESIGN.md §2.5; slice 7).
//
// Original SVG line art drawn in code from the job, not the technology:
// three scattered dots (the numbers as they live today — apart, in
// different places) converging into a single line. Single-colour ink line
// drawing on warm white; exactly one coral accent (the one line itself:
// the numbers, finally together).
// Decorative, aria-hidden; the adjacent copy carries the meaning.
export default function DataIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* The scattered dots. */}
        <circle cx="48" cy="42" r="5" fill="#29282D" stroke="none" />
        <circle cx="100" cy="26" r="5" fill="#29282D" stroke="none" />
        <circle cx="152" cy="46" r="5" fill="#29282D" stroke="none" />
        {/* The paths that bring them together. */}
        <path d="M48 50 Q58 86 84 116" />
        <path d="M100 34 V116" />
        <path d="M152 54 Q142 86 116 116" />
      </g>
      {/* One coral accent: the single line the dots converge into. */}
      <g fill="none" stroke="#E75A3D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M36 116 H164" />
        <path d="M152 110 L164 116 L152 122" />
      </g>
    </svg>
  );
}
