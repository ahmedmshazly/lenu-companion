// components/CaseArtefact.tsx — the artefact for a case note, drawn from the
// work itself (App.tsx split, step 4, DESIGN §6.1; DESIGN.md §2.5; slice 10).
// Moved verbatim out of App.tsx. One original SVG per note, in
// components/illustrations/: a drawn representation of what was built, never
// a screenshot — NaserSalem and NiaDelta have no public artefact to
// screenshot, and the two that do (hcjohn.com, the DealerIQ repo) are linked
// from the note.
import CaseDealeriqIllustration from './illustrations/CaseDealeriq';
import CaseHcjohnIllustration from './illustrations/CaseHcjohn';
import CaseNaserSalemIllustration from './illustrations/CaseNaserSalem';
import CaseNiaDeltaIllustration from './illustrations/CaseNiaDelta';
import type { CaseNote } from '../lib/data';

export default function CaseArtefact({ kind }: { kind: CaseNote['artefact'] }) {
  if (kind === 'nasersalem') return <CaseNaserSalemIllustration />;
  if (kind === 'hcjohn') return <CaseHcjohnIllustration />;
  if (kind === 'niadelta') return <CaseNiaDeltaIllustration />;
  return <CaseDealeriqIllustration />;
}
