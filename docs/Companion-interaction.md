# Persistent Companion: behavior and animation system
The Companion is an interactive site guide, not a live AI chat. It is always available in the public marketing site and the portal (including sign-in), anchored at the logical bottom-end. In RTL it moves to the left. The small mascot remains visible; the guide never opens itself, blocks access, sends messages, collects data, or plays audio. Visitors choose to open it. Context is calculated from visible marketing sections; the portal supplies the active workspace tab. Context-specific bilingual content and actions are bundled locally. Actions navigate only to actual sections or the configured client workspace. The portal's navigation respects visible tabs; no privilege is granted by the companion.

## State choreography
- Welcome: slow breathing/float, occasional blink, soft signal arc. Finite rather than perpetual movement.
- Focus: narrower eyes, level mouth, no bouncing; pricing, quotations and tasks.
- Calm: neutral face, no celebratory movement; legal, invoices and serious support.
- Delight: brief nod after choosing a navigation action. Never confetti for a financial obligation.
- Blink: independent expression and reusable motion export.
- Standalone animations in `brand/mascot/animated`: greeting, idle, thinking, success, listening, farewell, reassurance, blink. Each is an editable SVG and rendered silent GIF. SVG respects reduced-motion, GIF does not; never autoplay GIFs on site.
- Sound: only the explicit brand-film video controls trigger audio. No notification sounds. The sonic identity is an original synthesized motif, not a sampled track.

## Accessibility and persistence
Open button exposes aria-expanded and aria-controls; panel is a non-modal region, close receives focus, Escape closes it and returns focus. Controls have keyboard focus styles; mobile panel is viewport bounded. The motion toggle persists locally (no tracking, one preference per site origin). System reduced-motion is respected. The marketing and portal are different origins, so each stores its own preference. Print hides the guide. UI motion uses finite repeats. Mobile uses a compact avatar. Preserve user control and test that fixed controls never obscure form fields or actions at zoom and small viewports.

## Maintenance
Canonical source is `shared/companion/`. Copies in both Vite apps intentionally keep each deployable with independent project roots; run `node scripts/sync-companion.mjs` after editing. Marketing text and portal status guidance are versioned source, not generated AI responses. Before launch, test keyboard, screen readers, mobile safe areas, zoom 200%, RTL, scrolling, navigation, reduced-motion, and all contextual messages. Add deeper guidance only where actual functionality exists. Consider a first-use optional tour after real usability testing, without unsolicited popups. Any future AI-backed assistant must be separately configured, labeled and privacy-reviewed.
