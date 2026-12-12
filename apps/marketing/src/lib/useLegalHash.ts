import { useEffect, useRef, useState } from 'react';

// Legal pages are hash-routed (#privacy / #terms): the open page is
// derived from location.hash on first paint and kept in sync on every
// hashchange. The heading ref travels with it so the view-change focus
// effect in lib/useNotes can target the legal heading.
export function useLegalHash() {
  const [legal, setLegal] = useState<'privacy' | 'terms' | ''>(location.hash === '#privacy' ? 'privacy' : location.hash === '#terms' ? 'terms' : '');
  const legalHeadingRef = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    const f = () => setLegal(location.hash === '#privacy' ? 'privacy' : location.hash === '#terms' ? 'terms' : '');
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return { legal, legalHeadingRef };
}
