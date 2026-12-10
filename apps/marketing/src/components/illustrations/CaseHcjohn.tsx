// CaseHcjohn — a page made of blocks (DESIGN.md §2.5; slice 10).
//
// Original SVG line art drawn in code from the job, not the technology:
// the Living Archive page as its owner sees it in the editor — a title
// block, text lines, an image block and a quote block, stacked as blocks
// rather than written as code. Single-colour ink line drawing on warm
// white; exactly one coral accent (the add-block control: the next block
// the owner adds on their own). This is a drawn representation of what
// was built, not a screenshot — the live site itself is linked from the
// note. Decorative, aria-hidden; the adjacent copy carries the meaning.
export default function CaseHcjohnIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* The page, made of blocks. */}
        <rect x="30" y="24" width="140" height="112" rx="6" />
        {/* Title block. */}
        <rect x="44" y="38" width="112" height="10" rx="3" fill="#29282D" stroke="none" />
        {/* Text blocks. */}
        <path d="M44 62 H156" />
        <path d="M44 76 H140" />
        <path d="M44 90 H156" />
        {/* Image block. */}
        <rect x="44" y="100" width="60" height="24" rx="3" />
        <circle cx="60" cy="108" r="4" />
        <path d="M48 120 L60 110 L70 118 L80 108 L100 120" />
        {/* Quote block, beside the image. */}
        <path d="M118 104 H156" />
        <path d="M118 116 H146" />
      </g>
      {/* One coral accent: the add-block control under the page — its
          plus, in coral, inside an ink circle. */}
      <circle cx="100" cy="148" r="9" fill="none" stroke="#29282D" strokeWidth={5} />
      <path d="M100 143 V153 M95 148 H105" fill="none" stroke="#E75A3D" strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
}
