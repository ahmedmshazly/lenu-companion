import { useLayoutEffect, useRef, useState } from 'react';

// Slice 6 — Demo index FLIP row expansion (DESIGN.md §4.1.4, §7 slice 6;
// RESEARCH_DESIGN principle 2.2: the work is the menu). One row open at a
// time; the open row expands in place. FLIP, transform-only, via WAAPI
// (§3.2): the click handler cancels any running row-shift animation first —
// a cancelled animation snaps the row back to its natural position, so the
// "first" measurement below is always the true layout, never a mid-flight
// transform — then measures every row's top and toggles; a layout effect
// measures the new tops and plays the shift. Interruptible by construction:
// a new click cancels, re-measures, and re-plays. Under reduced motion
// there is no FLIP at all — the row opens instantly.
export function useDemoFlip(reducedMotion: boolean) {
  const [openDemo, setOpenDemo] = useState<string | null>(null);
  const demoListRef = useRef<HTMLDivElement | null>(null);
  const demoFlipFirstRef = useRef(new Map<string, number>());
  const demoFlipAnimsRef = useRef<Animation[]>([]);

  function toggleDemo(slug: string) {
    for (const a of demoFlipAnimsRef.current) a.cancel();
    demoFlipAnimsRef.current = [];
    const list = demoListRef.current;
    if (list && !reducedMotion) {
      const first = new Map<string, number>();
      for (const row of list.querySelectorAll<HTMLElement>('[data-demo-row]')) {
        first.set(row.dataset.demoRow || '', row.getBoundingClientRect().top);
      }
      demoFlipFirstRef.current = first;
    }
    setOpenDemo((cur) => (cur === slug ? null : slug));
  }

  useLayoutEffect(() => {
    const list = demoListRef.current;
    const first = demoFlipFirstRef.current;
    demoFlipFirstRef.current = new Map();
    if (!list || first.size === 0 || reducedMotion) return;
    const anims: Animation[] = [];
    for (const row of list.querySelectorAll<HTMLElement>('[data-demo-row]')) {
      const f = first.get(row.dataset.demoRow || '');
      if (f === undefined) continue;
      const delta = f - row.getBoundingClientRect().top;
      if (delta === 0) continue;
      anims.push(row.animate(
        [{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }],
        { duration: 300, easing: 'cubic-bezier(0,0,0.2,1)' },
      ));
    }
    demoFlipAnimsRef.current = anims;
    return () => { for (const a of anims) a.cancel(); };
  }, [openDemo, reducedMotion]);

  return { openDemo, toggleDemo, demoListRef };
}
