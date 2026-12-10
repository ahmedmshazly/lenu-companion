// CaseNiaDelta — scattered sheets converging into one list
// (DESIGN.md §2.5; slice 10).
//
// Original SVG line art drawn in code from the job, not the technology:
// three separate sheets, one per team, with arrows converging into a
// single consolidated list — the consolidation itself as one drawing.
// Single-colour ink line drawing on warm white; exactly one coral accent
// (the check on the consolidated list: the numbers, checked against each
// other). This is a drawn representation of what was built, not a
// screenshot — NiaDelta's data belongs to the organisation and is not
// shown. Decorative, aria-hidden; the adjacent copy carries the meaning.
export default function CaseNiaDeltaIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* Three separate sheets, one per team. */}
        <g transform="rotate(-5 36 42)">
          <rect x="16" y="24" width="40" height="36" rx="4" />
          <path d="M22 40 q4 -3 8 0 t8 0 t8 0" />
        </g>
        <g transform="rotate(4 36 86)">
          <rect x="16" y="68" width="40" height="36" rx="4" />
          <path d="M22 84 q4 -3 8 0 t8 0 t8 0" />
        </g>
        <g transform="rotate(-3 36 130)">
          <rect x="16" y="112" width="40" height="36" rx="4" />
          <path d="M22 128 q4 -3 8 0 t8 0 t8 0" />
        </g>
        {/* The convergence: three arrows into one list. */}
        <path d="M58 42 L116 62" />
        <path d="M108 57 L116 62 L109 67" />
        <path d="M58 86 L116 86" />
        <path d="M108 81 L116 86 L108 91" />
        <path d="M58 130 L116 110" />
        <path d="M109 105 L116 110 L108 115" />
        {/* The one consolidated list. */}
        <rect x="122" y="44" width="60" height="76" rx="6" />
        <path d="M146 64 H174" />
        <path d="M130 88 H174" />
        <path d="M130 108 H160" />
      </g>
      {/* One coral accent: the check on the consolidated list. */}
      <path d="M130 64 l4 4 l8 -9" fill="none" stroke="#E75A3D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
