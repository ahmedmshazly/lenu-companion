// lib/status.ts — the lookup status label (App.tsx split, step 4, DESIGN §6.1).
// Moved verbatim out of App.tsx. No behaviour change.
// Node ESM rule (step 1): lib siblings are imported with the `.ts`
// extension, so node:test can import this module directly.
import type { Copy } from './copy.ts';

export function statusText(c: Copy, status: string) {
  if (status === 'new') return c.statusNew;
  if (status === 'qualified') return c.statusQualified;
  if (status === 'proposal') return c.statusProposal;
  if (status === 'won') return c.statusWon;
  if (status === 'lost') return c.statusLost;
  return status;
}
