// reveal — pure helpers for the one site-wide scroll-reveal system
// (DESIGN.md §3.2; RESEARCH_MOTION_ENGINEERING §1.2; Phase Q R3).
// No React, no DOM: imported by lib/useReveal.ts (the hook) and by the
// test suite, which executes these instead of grepping source.
//
// Tokens: stagger 60ms between siblings in a genuine peer group
// (research 40–80ms), capped at 800ms total for a chain.
export const REVEAL_STAGGER_MS = 60;

/** A stagger chain never exceeds 800ms total (research cap). */
export const REVEAL_STAGGER_MAX_MS = 800;

/** Clamp an author-set reveal delay (ms) into the 0–800ms budget. */
export function clampRevealDelay(ms: number): number {
  if (!Number.isFinite(ms)) return 0;
  return Math.min(REVEAL_STAGGER_MAX_MS, Math.max(0, Math.round(ms)));
}

/** Delay for the nth item (0-based) of a peer group: 60ms steps, capped at 800ms. */
export function staggerDelayMs(index: number): number {
  return clampRevealDelay(index * REVEAL_STAGGER_MS);
}
