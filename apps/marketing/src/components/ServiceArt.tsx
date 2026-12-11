// components/ServiceArt.tsx — the illustration for a service, drawn from its
// job (App.tsx split, step 4, DESIGN §6.1; DESIGN.md §2.5). Moved verbatim
// out of App.tsx. One original SVG per service, in components/illustrations/.
import AutomationIllustration from './illustrations/Automation';
import DataIllustration from './illustrations/Data';
import OperationsIllustration from './illustrations/Operations';
import PresenceIllustration from './illustrations/Presence';
import type { Service } from '../lib/data';

export default function ServiceArt({ id }: { id: Service['id'] }) {
  if (id === 'operations') return <OperationsIllustration />;
  if (id === 'presence') return <PresenceIllustration />;
  if (id === 'data') return <DataIllustration />;
  return <AutomationIllustration />;
}
