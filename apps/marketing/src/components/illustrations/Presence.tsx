// Presence — the shopfront illustration (DESIGN.md §2.5; slice 7).
//
// Original SVG line art drawn in code from the job, not the technology:
// a shopfront with a visor-shaped awning (the visor curve is the radius
// language, §2.4) and an open speech bubble above it — enquiries arriving,
// not disappearing. Single-colour ink line drawing on warm white; exactly
// one coral accent (the dot in the bubble: a new enquiry arriving).
// Decorative, aria-hidden; the adjacent copy carries the meaning.
export default function PresenceIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* Visor-shaped awning: the top curve, the scalloped lower edge,
            and the fold stripes hanging from the curve. */}
        <path d="M22 58 Q100 20 178 58" />
        <path d="M22 58 V70 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 q6.5 8 13 0 V58" />
        <path d="M52 46 V64 M82 40 V64 M118 40 V64 M148 46 V64" />
        {/* Shopfront: door with a visor arch, two windows. */}
        <rect x="36" y="86" width="128" height="58" rx="6" />
        <path d="M90 144 V114 a10 10 0 0 1 20 0 V144" />
        <rect x="48" y="102" width="26" height="22" rx="4" />
        <rect x="126" y="102" width="26" height="22" rx="4" />
        {/* Open speech bubble, tail pointing down toward the shop. */}
        <path d="M128 8 h56 a12 12 0 0 1 12 12 v10 a12 12 0 0 1 -12 12 h-28 l-16 12 4 -12 h-16 a12 12 0 0 1 -12 -12 v-10 a12 12 0 0 1 12 -12 Z" fill="#FFF8F2" />
        <path d="M138 20 H174" />
        <path d="M138 29 H162" />
      </g>
      {/* One coral accent: the new enquiry in the bubble. */}
      <circle cx="172" cy="29" r="3.5" fill="#E75A3D" />
    </svg>
  );
}
