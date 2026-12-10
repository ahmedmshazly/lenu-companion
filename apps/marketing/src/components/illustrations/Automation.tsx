// Automation — a loop that is visibly closed (DESIGN.md §2.5; slice 7).
//
// Original SVG line art drawn in code from the job, not the technology:
// a near-complete circle with the arrowhead closing the gap — the work
// comes back to the owner instead of falling out of the loop. The small
// dot on the loop is the piece of work travelling round it. Single-colour
// ink line drawing on warm white; exactly one coral accent (the arrowhead
// that closes the loop).
// Decorative, aria-hidden; the adjacent copy carries the meaning.
export default function AutomationIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* The loop: 330 degrees of a circle, centre (100, 88), r 48 —
            it stops just short of the top, where the arrowhead closes it. */}
        <path d="M100 40 A48 48 0 1 1 141.6 64" />
        {/* The work, travelling round the loop. */}
        <circle cx="100" cy="136" r="4" fill="#29282D" stroke="none" />
      </g>
      {/* One coral accent: the arrowhead that closes the loop. */}
      <path d="M133 64 L146 52 L149 69 Z" fill="#E75A3D" stroke="none" />
    </svg>
  );
}
