import AntennaMark from './illustrations/AntennaMark';
import { whatsapp, whatsappNumber } from '../lib/whatsapp';
import { useReducedMotion, setMotionPreference } from '../lib/useReducedMotion';
import type { Copy } from '../lib/copy';
import type { Lang } from '../useLanguage';

// SiteFooter — the page footer, extracted from App.tsx (PLAN.md §5,
// App.tsx split step 5). Moved verbatim: the footer reads its own
// WhatsApp constants from lib/whatsapp and the shared motion preference
// from the lib/useReducedMotion hook (the same hook the companion guide
// uses — one stored 'lenu-motion' choice, two toggles). Only the copy,
// the language, and the contact email arrive as props, because those
// live in App.tsx / lib/copy.ts.
export default function SiteFooter({ c, lang, email, emailHref }: { c: Copy; lang: Lang; email: string; emailHref: string }) {
  const reducedMotion = useReducedMotion();
  // Phase Q R2 — the footer is the editorial moment (DESIGN.md §4.1.14;
  // REVIEW.md Pass 2, finding 13): the tagline set large, the
  // antenna-fold mark above it, then one line — one named person + one
  // number + one email — then the legal links and the motion toggle,
  // quiet, underneath. Not the 13px muted flex row it was. All footer
  // content is kept (logo, legal links, founder link, WhatsApp, email,
  // motion toggle, ©); restyled and restructured only.
  return (
    <footer className="wrap footer" data-reveal="true">
        <AntennaMark className="footer-mark" />
        <p className="footer-tagline">{c.foot}</p>
        <p className="footer-contact">{c.founderName} · <a href={whatsapp}>WhatsApp · <span dir="ltr">{whatsappNumber}</span></a> · <a href={emailHref} dir="ltr">{email}</a></p>
        <div className="footer-quiet">
          <img src="/brand/logo.svg" alt="Lenu" width="110" />
          <span className="footer-links">
            <a href="#privacy">{c.privacy}</a> · <a href="#terms">{c.terms}</a> · <a href="https://ahmdmshazly.me">{lang === 'ar' ? 'المؤسس' : 'Founder'}</a> · <a href={whatsapp}>WhatsApp</a> · <a href={emailHref} dir="ltr">{email}</a>
          </span>
          <button className="footer-motion" type="button" aria-pressed={reducedMotion} onClick={() => setMotionPreference(!reducedMotion)}>
            {reducedMotion ? c.motionResume : c.motionPause}
          </button>
          {/* Foundry refinement (PLAN.md §5b): the copyright line is Latin
              text on an Arabic-first (RTL) page — the JSX fragments
              "© ", year, " Lenu" rendered as "©2026Lenu" in the browser.
              One LTR template string guarantees "© 2026 Lenu" with spaces. */}
          <small dir="ltr">{`© ${new Date().getFullYear()} Lenu`}</small>
        </div>
    </footer>
  );
}
