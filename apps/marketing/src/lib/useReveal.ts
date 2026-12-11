// useReveal — the ONE site-wide scroll-reveal system (DESIGN.md §3.2;
// RESEARCH_MOTION_ENGINEERING §1.2–§1.3, §1.7; Phase Q R3).
//
// Any element with `data-reveal` fades up once (opacity + 8px
// translate-up, 300ms, enter easing — see motion.css) when it enters
// the viewport, via IntersectionObserver, unobserving after. An
// author-set `data-reveal-delay` (ms) becomes the element's
// --reveal-delay, clamped into the 0–800ms budget.
//
// Reduced motion: the hook does nothing — no `reveal-ready` class, no
// observer — so content simply appears (the hidden state in motion.css
// is scoped to `.reveal-ready` under `prefers-reduced-motion:
// no-preference`). The class is also removed on cleanup, so flipping
// motion off mid-session un-hides everything instantly. With JS (or
// IntersectionObserver) absent, the class is never added and content is
// never hidden: reveals enhance an already-visible default.
//
// View switches (home ↔ note detail ↔ legal) swap the DOM under the
// hook, so a MutationObserver re-scans for newly added [data-reveal]
// elements; the hook itself is view-agnostic and needs no dep.
import { useEffect } from 'react';
import { useReducedMotion } from './useReducedMotion';
import { clampRevealDelay } from './reveal';

export function useReveal(): void {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    if (typeof document === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const root = document.documentElement;
    root.classList.add('reveal-ready');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    const observeEl = (el: Element) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.classList.contains('is-revealed')) return;
      const delay = el.dataset.revealDelay;
      if (delay !== undefined) {
        el.style.setProperty('--reveal-delay', `${clampRevealDelay(Number(delay))}ms`);
      }
      io.observe(el);
    };
    const scan = (scope: ParentNode) => {
      if (scope instanceof Element && scope.matches('[data-reveal]')) observeEl(scope);
      for (const el of scope.querySelectorAll('[data-reveal]')) observeEl(el);
    };
    scan(document);
    const mo = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) scan(node);
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
      root.classList.remove('reveal-ready');
    };
  }, [reduced]);
}
