// useReducedMotion — React hook for the reduced-motion preference.
// DESIGN.md §3.5 / RESEARCH_MOTION_ENGINEERING §1.7: matchMedia with a
// listener, so a mid-session preference flip re-renders (the mascot must
// stop its idle loop the moment the user turns motion off, not on reload).
// Safe before mount (no window on the server path): defaults to false.
//
// Slice 14 — the manual override (DESIGN.md §3.5: a footer "Reduce motion"
// toggle for users who have not set the OS preference). The stored choice
// ('reduce' | 'full' in localStorage under MOTION_STORAGE_KEY) wins over
// the OS setting when present; with no stored choice the OS setting rules.
// setMotionPreference persists the choice and dispatches a
// 'lenu-motion-change' event so every hook instance (App, Mascot) re-reads
// it; the 'storage' listener covers a change made in another tab. App.tsx
// also mirrors the hook value onto a `reduce-motion` class on
// <html>, because the CSS kill-switch in motion.css is a media query and
// cannot see the manual choice on its own.
import { useEffect, useState } from 'react';

/** localStorage key for the persisted manual motion choice (slice 14). */
export const MOTION_STORAGE_KEY = 'lenu-motion';

/** Custom event fired (same document) when the manual choice changes. */
export const MOTION_CHANGE_EVENT = 'lenu-motion-change';

/** The stored manual choice: true = reduce, false = full motion, null = unset. */
function readManualPreference(): boolean | null {
  try {
    const v = localStorage.getItem(MOTION_STORAGE_KEY);
    if (v === 'reduce') return true;
    if (v === 'full') return false;
  } catch {
    // Storage unavailable (e.g. private mode) — fall through to unset.
  }
  return null;
}

/**
 * Persist a manual motion choice. Pass true to reduce motion, false to
 * restore full motion. The choice survives reloads and applies to the
 * whole page (mascot, View Transitions, FLIP, CSS animation) via the
 * hook + the `reduce-motion` class App.tsx mirrors onto <html>.
 */
export function setMotionPreference(reduce: boolean): void {
  try {
    localStorage.setItem(MOTION_STORAGE_KEY, reduce ? 'reduce' : 'full');
  } catch {
    // Storage unavailable — the in-memory change below still applies.
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(MOTION_CHANGE_EVENT));
  }
}

function resolveReduced(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  const manual = readManualPreference();
  if (manual !== null) return manual;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(resolveReduced);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(resolveReduced());
    // The initial state was read above; sync once in case it flipped early.
    onChange();
    mq.addEventListener('change', onChange);
    window.addEventListener(MOTION_CHANGE_EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener(MOTION_CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);

  return reduced;
}
