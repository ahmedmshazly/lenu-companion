// AntennaMark — the section marker (DESIGN.md §2.4; RESEARCH_DESIGN principle 10).
//
// The antenna fold is the section marker: the same mark, the same size, the
// same coral, in every section. This is the mascot's own folded antenna,
// drawn at exact fidelity — the antenna path from the mascot, translated so
// its bounding box (x 48–91, y 20–62 in the 200 viewBox) sits at the origin
// — not a redrawn approximation. Ink stem + fold, coral tip.
// Rendered at ~24px by `.antenna-mark` (components.css); decorative, aria-hidden.
export default function AntennaMark({ className = '' }: { className?: string }) {
  return (
    <svg
      className={'antenna-mark' + (className ? ' ' + className : '')}
      aria-hidden="true"
      viewBox="0 0 43 42"
      focusable="false"
    >
      <g transform="translate(-48 -20)">
        <path d="M48 62V30Q48 20 58 20H91L75 38H67V62Z" fill="#29282D" />
        <path d="M55 27H76L68 35H55Z" fill="#E75A3D" />
      </g>
    </svg>
  );
}
