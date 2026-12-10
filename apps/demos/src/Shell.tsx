import type { ReactNode } from 'react';
import Chrome from './Chrome';

export default function Shell({ sector, children }: { sector: any; children: ReactNode }) {
  return <Chrome sector={sector}>{children}</Chrome>;
}
