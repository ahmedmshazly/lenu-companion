// useReducedMotion — React hook for the OS reduced-motion preference.
// DESIGN.md §3.5 / RESEARCH_MOTION_ENGINEERING §1.7: matchMedia with a
// listener, so a mid-session preference flip re-renders (the mascot must
// stop its idle loop the moment the user turns motion off, not on reload).
// Safe before mount (no window on the server path): defaults to false.
import { useEffect, useState } from 'react';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    // The initial state was read above; sync once in case it flipped early.
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
