import { useState } from 'react';

// Slice 10 — case notes: one open row at a time, like the demo index,
// but with no FLIP (four rows, short list — the row opens in place and
// the detail fades up 200ms; under reduced motion it opens instantly).
export function useCaseToggle() {
  const [openCase, setOpenCase] = useState<string | null>(null);
  function toggleCase(id: string) {
    setOpenCase((cur) => (cur === id ? null : id));
  }
  return { openCase, toggleCase };
}
