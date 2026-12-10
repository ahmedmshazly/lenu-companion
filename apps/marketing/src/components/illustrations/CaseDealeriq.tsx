// CaseDealeriq — the ledger first, the forecast after
// (DESIGN.md §2.5; slice 10).
//
// Original SVG line art drawn in code from the job, not the technology:
// the dealership ledger on the left, and on the right a line chart whose
// solid part is what happened and whose dashed part is the forecast —
// with the anomaly circled where the line dips. Single-colour ink line
// drawing on warm white; exactly one coral accent (the circled dip: the
// anomaly the alert fires on). This is a drawn representation of the demo,
// not a screenshot — DealerIQ runs on synthetic data, labelled on the
// note. Decorative, aria-hidden; the adjacent copy carries the meaning.
export default function CaseDealeriqIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* The ledger: orders and inventory in one place. */}
        <rect x="16" y="40" width="76" height="84" rx="6" />
        <path d="M26 60 H82" />
        <path d="M26 80 H82" />
        <path d="M26 100 H70" />
        {/* The chart: axes, what happened, and the forecast (dashed). */}
        <path d="M104 124 V48" />
        <path d="M104 124 H184" />
        <path d="M108 108 L128 96 L148 100 L164 82" />
        <path d="M164 82 L184 66" strokeDasharray="6 5" />
      </g>
      {/* One coral accent: the circled dip — the anomaly. */}
      <circle cx="148" cy="100" r="8" fill="none" stroke="#E75A3D" strokeWidth={5} />
    </svg>
  );
}
