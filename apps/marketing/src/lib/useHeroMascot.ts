import { useEffect, useState } from 'react';
import { type MascotState } from '../components/Mascot';

// Slice 4 — hero mascot choreography (DESIGN.md §2.3, §7 slice 4).
// The parent owns every transition and the idle timer; Mascot only
// renders the state it is given. greet is the entrance (420ms rise-in);
// follow takes over once the entrance lands; after ~28s without input
// the mascot gets sleepy, and any input wakes it back to follow and
// restarts the timer. Under reduced motion Mascot forces `still`
// internally, so these transitions change nothing there — the hero
// never depends on animation to be readable.
export function useHeroMascot(): MascotState {
  const [heroMascot, setHeroMascot] = useState<MascotState>('greet');
  useEffect(() => {
    const enter = window.setTimeout(() => setHeroMascot('follow'), 500);
    return () => window.clearTimeout(enter);
  }, []);
  useEffect(() => {
    let idle = 0;
    const arm = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => setHeroMascot('sleepy'), 28000);
    };
    const wake = () => {
      setHeroMascot((s) => (s === 'sleepy' ? 'follow' : s));
      arm();
    };
    arm();
    const events = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'];
    for (const e of events) window.addEventListener(e, wake, { passive: true });
    return () => {
      window.clearTimeout(idle);
      for (const e of events) window.removeEventListener(e, wake);
    };
  }, []);
  return heroMascot;
}
