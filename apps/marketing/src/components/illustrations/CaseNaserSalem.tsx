// CaseNaserSalem — one ledger, two columns (DESIGN.md §2.5; slice 10).
//
// Original SVG line art drawn in code from the job, not the technology:
// a single ledger whose two columns are sales and stock, with the sale
// on the left deducting from the stock on the right — the curve underneath
// joins the two. Single-colour ink line drawing on warm white; exactly
// one coral accent (the check on the stock column: the deduction recorded).
// This is a drawn representation of what was built, not a screenshot of
// the system — NaserSalem Motors has no public link. Decorative,
// aria-hidden; the adjacent copy carries the meaning.
export default function CaseNaserSalemIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" focusable="false">
      <g fill="none" stroke="#29282D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {/* The single ledger, two columns: sales | stock. */}
        <rect x="20" y="30" width="160" height="100" rx="6" />
        <path d="M100 30 V130" />
        {/* Sales rows. */}
        <path d="M32 52 H88" />
        <path d="M32 74 H88" />
        <path d="M32 96 H88" />
        {/* Stock rows. */}
        <path d="M112 52 H168" />
        <path d="M112 74 H168" />
        <path d="M112 96 H150" />
        {/* The sale deducting from the stock: one curve under the rows. */}
        <path d="M52 112 Q100 126 148 112" />
        <path d="M140 106 L148 112 L138 118" />
      </g>
      {/* One coral accent: the deduction recorded on the stock column. */}
      <path d="M118 52 l4 4 l8 -9" fill="none" stroke="#E75A3D" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
