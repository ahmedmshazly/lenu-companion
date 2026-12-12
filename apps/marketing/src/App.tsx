import CompanionGuide from './CompanionGuide';
import AntennaMark from './components/illustrations/AntennaMark';
import FaqSection from './components/FaqSection';
import FounderSection from './components/FounderSection';
import HeroSection from './components/HeroSection';
import PainSection from './components/PainSection';
import ProcessSection from './components/ProcessSection';
import PricingSection from './components/PricingSection';
import ServicesSection from './components/ServicesSection';
import WorkSection from './components/WorkSection';
import DemosSection from './components/DemosSection';
import NotesSection from './components/NotesSection';
import LegalView from './components/LegalView';
import PostDetailView from './components/PostDetailView';
import ContactSection from './components/ContactSection';
import SiteFooter from './components/SiteFooter';
import SiteHeader from './components/SiteHeader';
import { whatsapp, whatsappNumber } from './lib/whatsapp';
import { useLanguage } from './useLanguage';
import { useReducedMotion, setMotionPreference } from './lib/useReducedMotion';
import { useReveal } from './lib/useReveal';
import { useHeroMascot } from './lib/useHeroMascot';
import { useDemoFlip } from './lib/useDemoFlip';
import { useEnquiry } from './lib/useEnquiry';
import { useNotes } from './lib/useNotes';
import { copy } from './lib/copy';
import { services } from './lib/data';
import { useEffect, useRef, useState } from 'react';

const portal = import.meta.env.VITE_PORTAL_URL || 'https://app.lenu.me';
const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const email = 'ahmed@lenu.me';
const emailHref = 'mailto:ahmed@lenu.me';

// Slice 9 — enquiry validation + the API contract (DESIGN.md §5.6, §7
// slice 9; RESEARCH_CONTENT_COMMERCIAL §§2.3, 3.2). The rebuilt form asks
// four things only. Validation is per field, on blur, in plain Egyptian
// عامية that says what happened and how to fix it — never blaming the
// visitor. Input is never wiped on error: the form is only reset after a
// successful submit.
//
// API contract (apps/api/index.mjs `publicLeadSchema`, strict — read
// before changing this form): `business` (min 2) and `message` (min 10)
// are REQUIRED by the API, and `sector` must be one of the 16 API sectors.
// The API is NOT modified in this slice; the marketing app satisfies the
// contract instead (see submitEnquiry): the business descriptor becomes
// the chosen sector's Arabic label (or "غير محدد"), an empty message
// becomes a system note, and budget is omitted (optional in the API).
// The phone rule is the design's: an Egyptian mobile, 11 digits starting
// 01 — the API's own regex is looser, so the stricter client rule is what
// the visitor sees, and the normalised 01… form is what is sent (and what
// the lookup matches against, so +20/01 spellings of one number agree).

// Enquiry validation lives in ./lib/enquiry-validation — exported and
// behaviourally tested (the module-private copy had zero coverage).

// (App.tsx split step 15: the Comment type lives in
// components/PostDetailView.tsx now, like Post in NotesSection.)

export default function App() {
  // Language is resolved before first paint by the inline script in
  // index.html; useLanguage reads that value and applies switches in place.
  const [lang, setLang] = useLanguage();
  const c = copy[lang];
  // Slice 7 — the dominant service (Operations, first in the array) and
  // the supporting cluster of three. The order is the composition: the
  // array order is the page order.
  const dominantService = services[0];
  const clusterServices = services.slice(1);
  const [legal, setLegal] = useState<'privacy' | 'terms' | ''>(location.hash === '#privacy' ? 'privacy' : location.hash === '#terms' ? 'terms' : '');
  const legalHeadingRef = useRef<HTMLHeadingElement | null>(null);
  // Enquiry + lookup state machine lives in lib/useEnquiry.
  const { enquiry, lookup, enquiryErrors, enquiryFocus, enquiryMascotState, enquirySuccessRef, handleEnquiryFocus, handleEnquiryBlur, blurEnquiryField, clearEnquiryFieldError, submitEnquiry, submitLookup } = useEnquiry(apiUrl, c);
  // Slice 10 — case notes: one open row at a time, like the demo index,
  // but with no FLIP (four rows, short list — the row opens in place and
  // the detail fades up 200ms; under reduced motion it opens instantly).
  const [openCase, setOpenCase] = useState<string | null>(null);
  function toggleCase(id: string) {
    setOpenCase((cur) => (cur === id ? null : id));
  }
  const reducedMotion = useReducedMotion();
  // Phase Q R3 — the one site-wide scroll-reveal system (DESIGN §3.2):
  // sections carry data-reveal; the hook observes them once via
  // IntersectionObserver and never hides content under reduced motion.
  useReveal();
  // Slice 6 — demo index FLIP row expansion lives in lib/useDemoFlip
  // (one row open at a time, transform-only, interruptible, no FLIP
  // under reduced motion); App only passes the state to DemosSection.
  const { openDemo, toggleDemo, demoListRef } = useDemoFlip(reducedMotion);
  // Notes + post-detail + comment state machine lives in lib/useNotes.
  const { posts, postsFailed, postDetailLoading, postDetailFailed, openPost, postHeadingRef, vtSlug, commentSent, commentSending, commentError, openPostDetail, closePostDetail, submitComment } = useNotes(apiUrl, reducedMotion, legal, c, legalHeadingRef);

  // (App.tsx split step 6: the header + mobile menu live in
  // components/SiteHeader.tsx now — menu state, focus trap, Escape,
  // close-on-navigation, the open-menu effect, and the header JSX.)

  // Slice 14 — reduced-motion class mirror (DESIGN.md §3.5): the CSS
  // kill-switch is a prefers-reduced-motion media query and cannot see
  // the manual footer-toggle choice, so App mirrors the combined
  // (OS + manual) value onto <html> as `reduce-motion`; motion.css kills
  // all animation under that class.
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  // Slice 4 — hero mascot choreography lives in lib/useHeroMascot
  // (greet → follow → sleepy on idle, wake on input); App only passes
  // the state to HeroSection.
  const heroMascot = useHeroMascot();
  useEffect(() => {
    const f = () => setLegal(location.hash === '#privacy' ? 'privacy' : location.hash === '#terms' ? 'terms' : '');
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const link = portal + '/?lang=' + lang;
  // Slice 9 — the WhatsApp escape hatch with a pre-filled message (the
  // visitor sends it themself; Lenu sends nothing). No reference number is
  // ever put into a WhatsApp message — that needs Ahmed's explicit
  // approval for that specific message, and it is not given here.

  // Slice 12 — the founder section links to the FAQ for the Kigali
  // question instead of repeating it (DESIGN.md §4.1.12, §5.4): the link
  // opens the answer as well as scrolling to it, so the visitor lands on
  // the answer itself, not on a closed question.
  function openKigaliFaq() {
    const el = document.getElementById('faq-kigali') as HTMLDetailsElement | null;
    if (el) el.open = true;
  }

  return (
    <>
      <a className="skip" href="#main">{lang === 'ar' ? 'انتقل إلى المحتوى' : 'Skip to content'}</a>
      <SiteHeader c={c} lang={lang} setLang={setLang} link={link} reducedMotion={reducedMotion} />

      {/* App.tsx split step 15 (PLAN.md §5): the legal view lives in
          components/LegalView.tsx and the note-detail view in
          components/PostDetailView.tsx — same markup, same copy, same
          behaviour; copy + the open post/page + comment state arrive as
          props, the heading refs arrive so the view-change focus effect
          still targets them. The notes/post state, fetch, focus/title
          effect and submit/close handlers live in lib/useNotes. */}
      {legal ? (
        <LegalView c={c} legal={legal} headingRef={legalHeadingRef} />
      ) : openPost ? (
        <PostDetailView c={c} openPost={openPost} headingRef={postHeadingRef} commentSent={commentSent} commentSending={commentSending} commentError={commentError} whatsapp={whatsapp} onClosePostDetail={closePostDetail} onSubmitComment={submitComment} />
      ) : (
        <main id="main" tabIndex={-1}>
          {/* App.tsx split step 8 (PLAN.md §5): the hero lives in
              components/HeroSection.tsx — same markup, same copy, same
              behaviour; the mascot state stays parent-owned in App.tsx. */}
          <HeroSection c={c} heroMascot={heroMascot} whatsapp={whatsapp} />

          {/* Slice 4 — Breathing zone (DESIGN.md §4.1.2, §5.3): near-empty
              warm white, one line — the demo-first promise, alone, in
              large type. The antenna mark above it is the divider into
              the next section (§2.4). No button, no paragraph, nothing
              else competes. */}
          <div className="breathing-zone wrap" data-reveal="true">
            <AntennaMark className="breathing-mark" />
            <p className="breathing-line">{c.breathingZone}</p>
          </div>

          {/* App.tsx split step 8 (PLAN.md §5): the pain section lives in
              components/PainSection.tsx — same markup, same copy. */}
          <PainSection c={c} />

          {/* App.tsx split step 9 (PLAN.md §5): the demos section lives in
              components/DemosSection.tsx — same markup, same copy, same
              behaviour; copy + language + the open-row state arrive as
              props. The FLIP row-expansion logic lives in
              lib/useDemoFlip. */}
          <DemosSection c={c} lang={lang} openDemo={openDemo} onToggleDemo={toggleDemo} demoListRef={demoListRef} />

          <ServicesSection c={c} lang={lang} dominantService={dominantService} clusterServices={clusterServices} whatsapp={whatsapp} />

          <WorkSection c={c} lang={lang} openCase={openCase} onToggleCase={toggleCase} />

          {/* Slice 12.5 — Breathing zone, ownership (DESIGN.md §4.1.7):
              the second breathing zone, between work and process: one
              line, large, alone — the ownership promise. Same
              breathing-zone markup as slice 4's zone above the pain
              section; no button, no paragraph, nothing else competes. */}
          <div className="breathing-zone wrap" data-reveal="true">
            <AntennaMark className="breathing-mark" />
            <p className="breathing-line">{c.breathingZone2}</p>
          </div>

          <ProcessSection c={c} />

          <PricingSection c={c} lang={lang} />

          {/* App.tsx split step 13 (PLAN.md §5): the notes section lives in
              components/NotesSection.tsx — same markup, same copy, same
              behaviour; copy + language + the posts state + the detail-open
              handler arrive as props. (App.tsx split step 15: the
              post-detail view itself lives in
              components/PostDetailView.tsx now.) */}
          <NotesSection c={c} lang={lang} posts={posts} postsFailed={postsFailed} postDetailLoading={postDetailLoading} postDetailFailed={postDetailFailed} vtSlug={vtSlug} whatsapp={whatsapp} whatsappNumber={whatsappNumber} onOpenPostDetail={openPostDetail} />

          {/* Slice 12 — FAQ rewritten, unspoken questions first (DESIGN.md
              §5.4; RESEARCH_CONTENT_COMMERCIAL §6). 16 questions in the
              order the owner asks them: one person or a company, seeing
              work before paying, Kigali (answered here once, in full, with
              dates — the founder section links here, the pricing section
              does not repeat it), then breakage, support cost, ownership,
              leaving, staff in Arabic, language, payment, paying before
              seeing, timeline, and the three price questions. First
              sentence answers directly; at most 2–4 short sentences; then
              a WhatsApp link. The three price questions answer in one or
              two sentences and link to the pricing section, where the
              fuller answers already live — linked, not duplicated. */}
          {/* App.tsx split step 7 (PLAN.md §5): the FAQ section lives in
              components/FaqSection.tsx — same markup, same copy, same
              behaviour; copy + WhatsApp URL arrive as props. */}
          <FaqSection c={c} whatsapp={whatsapp} />

          {/* App.tsx split step 7 (PLAN.md §5): the founder section lives
              in components/FounderSection.tsx — same markup, same copy,
              same behaviour; copy + the Kigali-link opener arrive as
              props. */}
          <FounderSection c={c} onOpenKigaliFaq={openKigaliFaq} />

          {/* App.tsx split step 14 (PLAN.md §5): the contact section lives in
              components/ContactSection.tsx — same markup, same copy, same
              behaviour; copy + language + links + the enquiry/lookup state,
              mascot state, success-panel ref and submit/focus handlers
              arrive as props. The enquiry/lookup state and handlers stay
              parent-owned in App.tsx. */}
          <ContactSection c={c} lang={lang} whatsapp={whatsapp} whatsappNumber={whatsappNumber} email={email} emailHref={emailHref} link={link} enquiry={enquiry} enquiryErrors={enquiryErrors} enquiryFocus={enquiryFocus} enquiryMascotState={enquiryMascotState} enquirySuccessRef={enquirySuccessRef} lookup={lookup} onEnquiryFocus={handleEnquiryFocus} onEnquiryBlur={handleEnquiryBlur} onBlurEnquiryField={blurEnquiryField} onClearEnquiryFieldError={clearEnquiryFieldError} onSubmitEnquiry={submitEnquiry} onSubmitLookup={submitLookup} />
        </main>
      )}

      {/* App.tsx split step 5 (PLAN.md §5): the footer lives in
          components/SiteFooter.tsx — same markup, same copy, same
          behaviour; it reads WhatsApp + motion from the shared libs. */}
      <SiteFooter c={c} lang={lang} email={email} emailHref={emailHref} />
      <CompanionGuide lang={lang} context={legal ? 'legal' : 'home'} whatsappUrl={whatsapp} observe />
    </>
  );
}
