// Mascot.tsx — the Lenu character as a state machine (DESIGN.md §2.3, §7 slice 5;
// RESEARCH_MOTION_ENGINEERING §2.2–§2.3).
//
// The drawing is the shipped `Character` (CompanionGuide.tsx): folded antenna
// with coral tip, coral body, rounded ink visor with two eyes, visor highlight
// curve, signal arcs. It is restructured here into grouped SVG parts with
// correct transform-origins, and driven by state — NOT a looping GIF-style
// animation. Slice 15 wired the guide onto this machine too: the guide
// passes greet/follow/focus/delight/still and Mascot renders them, and the
// guide's old Character is deleted.
//
// States (all seven reachable — see tests/mascot.test.mjs):
//   greet    page load / hero — one-shot rise-in (420ms), antenna perk, then idle
//   follow   pointer moves (desktop) — pupils track the pointer, eased, clamped
//   focus    a contact field / CTA is focused — pupils aim at `lookAt`
//   delight  form submit success — happy-arc eyes, hop ≤6px, sparkle burst
//   oops     form error — worried eyes, antenna droop, head shake ±3°, 2 cycles
//   sleepy   no input ~25–30s — lids half-shut, antenna droop, slow breath only
//   still    prefers-reduced-motion (or an explicit prop) — static neutral pose
//
// Idle behaviour (greet/follow/focus): gentle bob ≤6px + breathing, blink with
// eyes open 92–95% of a randomised 2–6s loop (occasional double-blink, eyes
// staggered ~14ms), antenna as lagging secondary motion (delayed, slightly
// larger amplitude, softer easing — it follows the head, never leads it).
// Pupil tracking: p += (t−p)*0.18 per frame, travel clamped to ~10 SVG units.
// Head tilt ≤3°, antenna lean ≤4°.
//
// Reduced motion: `useReducedMotion()` forces the effective state to `still`
// (static neutral pose, signal arcs hidden, no bob/blink/tracking — the rAF
// loop and blink timers never start), and every mascot animation lives
// inside `@media (prefers-reduced-motion: no-preference)` in motion.css.
// The mascot is decorative: aria-hidden, and every state is always mirrored
// by real text elsewhere (success/error/status copy) — never information
// carried only by the expression.
//
// API (what the hero, slice 4, should use):
//   <Mascot state="greet" />                                   — hero entrance
//   <Mascot state="follow" />                                  — hero, pointer tracking
//   <Mascot state="sleepy" />                                  — hero after ~25–30s idle
//   <Mascot state="focus" lookAt={{x, y}} />                   — enquiry: aim at the
//        focused field's inline-start third (viewport/client coordinates)
//   <Mascot state="delight" /> / <Mascot state="oops" />       — enquiry feedback
//   <Mascot state="still" />                                   — footer motion toggle off
// The parent owns state transitions and the idle timer; this component only
// renders the state it is given. `lookAt` is viewport coordinates; for
// `follow` the pointer is tracked internally (pass trackPointer={false} to
// drive it purely from `lookAt`).
import { useEffect, useRef, type RefObject } from 'react';
import { useReducedMotion } from '../lib/useReducedMotion';

export type MascotState = 'greet' | 'follow' | 'focus' | 'delight' | 'oops' | 'sleepy' | 'still';

/** Viewport (client) coordinates a state should aim the pupils at. */
export type MascotLookAt = { x: number; y: number };

export type MascotProps = {
  state?: MascotState;
  lookAt?: MascotLookAt | null;
  trackPointer?: boolean;
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// Four-point sparkle, drawn centred on the origin; positioned by a parent <g>.
const STAR = 'M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z';

const EYE_OPEN = { left: <circle cx="72" cy="107" r="5" />, right: <circle cx="128" cy="107" r="5" /> };
const EYE_FOCUS = {
  left: <rect x="68" y="94" width="8" height="19" rx="4" />,
  right: <rect x="124" y="94" width="8" height="19" rx="4" />,
};
const EYE_DELIGHT = {
  left: <path d="M61 106Q72 90 83 106" fill="none" />,
  right: <path d="M117 106Q128 90 139 106" fill="none" />,
};
const EYE_OOPS = {
  left: <path d="M63 102Q72 111 81 102" fill="none" />,
  right: <path d="M119 102Q128 111 137 102" fill="none" />,
};
const EYE_SLEEPY = {
  left: <rect x="66" y="103" width="12" height="7" rx="3.5" stroke="none" />,
  right: <rect x="122" y="103" width="12" height="7" rx="3.5" stroke="none" />,
};

const MOUTH: Record<MascotState, string> = {
  greet: 'M87 129Q100 141 113 129',
  follow: 'M87 129Q100 141 113 129',
  focus: 'M93 130H107',
  delight: 'M85 128Q100 144 115 128',
  oops: 'M93 132Q100 127 107 132',
  sleepy: 'M94 131H106',
  still: 'M87 129Q100 141 113 129',
};

function eyesFor(state: MascotState) {
  switch (state) {
    case 'focus':
      return EYE_FOCUS;
    case 'delight':
      return EYE_DELIGHT;
    case 'oops':
      return EYE_OOPS;
    case 'sleepy':
      return EYE_SLEEPY;
    default:
      return EYE_OPEN;
  }
}

// Blink: one fast lid (scaleY 1 → .08 → 1, ~190ms) per eye, the right eye
// ~14ms behind the left. Scheduled on a randomised 2–6s loop with an
// occasional (~15%) double-blink. WAAPI, so no CSS keyframe can go metronomic.
function useBlink(left: RefObject<SVGGElement>, right: RefObject<SVGGElement>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    let alive = true;
    let timer = 0;
    let doubleTimer = 0;
    const blink = (el: SVGGElement | null, delay: number) => {
      if (!el || !el.animate) return;
      el.animate(
        [
          { transform: 'scaleY(1)' },
          { transform: 'scaleY(0.08)', offset: 0.45 },
          { transform: 'scaleY(1)' },
        ],
        { duration: 190, delay, easing: 'ease-in-out' },
      );
    };
    const fire = () => {
      blink(left.current, 0);
      blink(right.current, 14);
      if (Math.random() < 0.15) {
        doubleTimer = window.setTimeout(() => {
          if (!alive) return;
          blink(left.current, 0);
          blink(right.current, 14);
        }, 260);
      }
    };
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!alive) return;
        fire();
        schedule();
      }, 2000 + Math.random() * 4000);
    };
    schedule();
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.clearTimeout(doubleTimer);
    };
  }, [active, left, right]);
}

// Pupil tracking (follow/focus): eased per frame, p += (t−p)*0.18, travel
// clamped to ~10 SVG units; head tilt ≤3°, antenna lean ≤4°. The target is
// the `lookAt` prop when given, else the last pointer position (follow).
// While tracking, the `msc-tracking` class disables the pose transitions so
// the per-frame updates are not smoothed twice; on stop, the class is
// removed and the inline transforms are cleared, so the CSS transition
// eases the pupils/head/antenna back to neutral.
function usePupilTracking(
  svg: RefObject<SVGSVGElement>,
  pupils: RefObject<SVGGElement>,
  head: RefObject<SVGGElement>,
  active: boolean,
  lookAt: MascotLookAt | null | undefined,
  trackPointer: boolean,
) {
  useEffect(() => {
    if (!active) return;
    const svgEl = svg.current;
    const pupilsEl = pupils.current;
    const headEl = head.current;
    if (!svgEl || !pupilsEl || !headEl) return;
    let pointer: MascotLookAt | null = null;
    const onPointer = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
    };
    if (trackPointer) window.addEventListener('pointermove', onPointer, { passive: true });
    svgEl.classList.add('msc-tracking');
    let raf = 0;
    let cx = 0;
    let cy = 0;
    let tilt = 0;
    let lean = 0;
    const step = () => {
      const target = lookAt ?? pointer;
      const rect = svgEl.getBoundingClientRect();
      if (target && rect.width > 0) {
        const scale = rect.width / 200;
        const eyeX = rect.left + 100 * scale;
        const eyeY = rect.top + 107 * scale;
        const tx = clamp((target.x - eyeX) / scale, -10, 10);
        const ty = clamp((target.y - eyeY) / scale, -7, 7);
        cx += (tx - cx) * 0.18;
        cy += (ty - cy) * 0.18;
        tilt += (clamp(cx * 0.3, -3, 3) - tilt) * 0.18;
        lean += (clamp(cx * 0.4, -4, 4) - lean) * 0.18;
      } else {
        cx *= 0.82;
        cy *= 0.82;
        tilt *= 0.82;
        lean *= 0.82;
      }
      pupilsEl.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px)`;
      headEl.style.transform = `rotate(${tilt.toFixed(2)}deg)`;
      svgEl.style.setProperty('--msc-lean', `${lean.toFixed(2)}deg`);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      if (trackPointer) window.removeEventListener('pointermove', onPointer);
      svgEl.classList.remove('msc-tracking');
      pupilsEl.style.transform = '';
      headEl.style.transform = '';
      svgEl.style.removeProperty('--msc-lean');
    };
  }, [active, lookAt, trackPointer, svg, pupils, head]);
}

export default function Mascot({ state = 'greet', lookAt = null, trackPointer = true }: MascotProps) {
  const reduced = useReducedMotion();
  // Under reduced motion the mascot is always the static neutral pose —
  // whatever state the parent asked for. The rAF loop and blink timers
  // below are gated on the same flag, so they never even start.
  const effectiveState: MascotState = reduced ? 'still' : state;
  const svgRef = useRef<SVGSVGElement>(null);
  const pupilsRef = useRef<SVGGElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const leftBlinkRef = useRef<SVGGElement>(null);
  const rightBlinkRef = useRef<SVGGElement>(null);

  const blinkActive =
    !reduced && (effectiveState === 'greet' || effectiveState === 'follow' || effectiveState === 'focus');
  const trackingActive = !reduced && (effectiveState === 'follow' || effectiveState === 'focus');
  useBlink(leftBlinkRef, rightBlinkRef, blinkActive);
  usePupilTracking(svgRef, pupilsRef, headRef, trackingActive, lookAt, trackPointer);

  const eyes = eyesFor(effectiveState);
  return (
    <svg
      ref={svgRef}
      className={'mascot-svg msc-state-' + effectiveState}
      aria-hidden="true"
      viewBox="0 0 200 200"
      focusable="false"
    >
      {/* Ground shadow: OUTSIDE the body group, so it can narrow in
          opposition to the breath (RESEARCH_MOTION_ENGINEERING §2.1). */}
      <ellipse className="msc-shadow" cx="100" cy="181" rx="60" ry="7" fill="#29282D" opacity=".10" />
      <g className="msc-body">
        {/* Antenna: lean (JS/CSS-var, per-state pose) wraps sway (idle
            secondary motion, delayed behind the head). Pivot at the stem
            base, set in motion.css via transform-box: view-box. */}
        <g className="msc-antenna-lean">
          <g className="msc-antenna-sway">
            <path d="M48 62V30Q48 20 58 20H91L75 38H67V62Z" fill="#29282D" />
            <path d="M55 27H76L68 35H55Z" fill="#E75A3D" />
            <g className="msc-signal" fill="none" stroke="#B43622" strokeWidth="4" strokeLinecap="round">
              <path d="M98 29Q111 15 125 29" />
              <path d="M90 19Q111 -2 132 19" />
            </g>
          </g>
        </g>
        <rect x="20" y="59" width="160" height="115" rx="43" fill="#E75A3D" />
        <g className="msc-head" ref={headRef}>
          <path d="M43 80Q59 65 85 65H114" stroke="#FBB8A2" strokeWidth="4" strokeLinecap="round" fill="none" />
          <rect x="34" y="74" width="132" height="84" rx="30" fill="#29282D" />
          {/* Eyes: fill/stroke live in motion.css (.msc-eyes); the per-state
              shapes override them with their own attributes where needed
              (fill="none" arcs, stroke="none" sleepy bars). */}
          <g className="msc-eyes">
            {/* Tracking translates both pupils together; each eye blinks
                on its own group, so blink and tracking never fight. */}
            <g className="msc-pupils" ref={pupilsRef}>
              <g className="msc-eye-blink" ref={leftBlinkRef}>
                {eyes.left}
              </g>
              <g className="msc-eye-blink" ref={rightBlinkRef}>
                {eyes.right}
              </g>
            </g>
          </g>
          <path d={MOUTH[effectiveState]} stroke="#FFF8F2" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        </g>
        {/* Sparkle burst (#fx): visible only in delight, via motion.css. */}
        <g className="msc-fx" aria-hidden="true">
          <g transform="translate(26 44)">
            <g className="msc-spark">
              <path d={STAR} fill="#E75A3D" />
            </g>
          </g>
          <g transform="translate(174 40)">
            <g className="msc-spark">
              <path d={STAR} fill="#E75A3D" />
            </g>
          </g>
          <g transform="translate(182 118)">
            <g className="msc-spark">
              <path d={STAR} fill="#29282D" />
            </g>
          </g>
          <g transform="translate(18 116)">
            <g className="msc-spark">
              <path d={STAR} fill="#B43622" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
