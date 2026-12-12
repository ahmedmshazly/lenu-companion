import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Slice 14 — accessibility + phone width + verification (DESIGN.md §7
// slice 14, §4.2, §6.3; RESEARCH_MOTION_ENGINEERING §4). Everything here
// is statically verifiable: the mobile menu, WCAG 2.2 AA (contrast with
// computed ratios, focus-visible rings, skip link, touch targets, input
// font size, alt/aria, heading order, form labels + error announcements),
// focus restore on legal close, tiered reduced motion + the footer
// toggle, the بتاعك/بتوعك word decision, and the 390px structural
// overflow sweep. Rendered checks (390px render, Lighthouse, share
// previews) cannot run here — they are listed in
// LOG_SLICE14_ACCESSIBILITY_PHONE.md for Phase V / the parent.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const notesHook = readFileSync(join(SRC, 'lib/useNotes.ts'), 'utf8');
const hero = readFileSync(join(SRC, 'components/HeroSection.tsx'), 'utf8');
const pain = readFileSync(join(SRC, 'components/PainSection.tsx'), 'utf8');
const demos = readFileSync(join(SRC, 'components/DemosSection.tsx'), 'utf8');
const demoFlip = readFileSync(join(SRC, 'lib/useDemoFlip.ts'), 'utf8');
const caseToggle = readFileSync(join(SRC, 'lib/useCaseToggle.ts'), 'utf8');
const services = readFileSync(join(SRC, 'components/ServicesSection.tsx'), 'utf8');
const footer = readFileSync(join(SRC, 'components/SiteFooter.tsx'), 'utf8');
const header = readFileSync(join(SRC, 'components/SiteHeader.tsx'), 'utf8');
const faq = readFileSync(join(SRC, 'components/FaqSection.tsx'), 'utf8');
const founder = readFileSync(join(SRC, 'components/FounderSection.tsx'), 'utf8');
const workSection = readFileSync(join(SRC, 'components/WorkSection.tsx'), 'utf8');
const processSection = readFileSync(join(SRC, 'components/ProcessSection.tsx'), 'utf8');
const pricingSection = readFileSync(join(SRC, 'components/PricingSection.tsx'), 'utf8');
const notesSection = readFileSync(join(SRC, 'components/NotesSection.tsx'), 'utf8');
const legalView = readFileSync(join(SRC, 'components/LegalView.tsx'), 'utf8');
const postDetail = readFileSync(join(SRC, 'components/PostDetailView.tsx'), 'utf8');
const contact = readFileSync(join(SRC, 'components/ContactSection.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const guide = readFileSync(join(SRC, 'CompanionGuide.tsx'), 'utf8');
const hook = readFileSync(join(SRC, 'lib/useReducedMotion.ts'), 'utf8');
const mascot = readFileSync(join(SRC, 'components/Mascot.tsx'), 'utf8');
const indexHtml = readFileSync(join(SRC, '..', 'index.html'), 'utf8');
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const cssByFile = Object.fromEntries(
  cssFiles.map((f) => [f, readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')]),
);
const css = Object.values(cssByFile).join('\n');
const mainCss = ['tokens.css', 'base.css', 'components.css', 'motion.css']
  .map((f) => cssByFile[f])
  .join('\n');
const companion = cssByFile['companion.css'];

// --- WCAG relative luminance + contrast ratio (W3C formula) ---
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

// Every text/background pair actually used, measured 2026-12-11 (slice 14
// re-verification — the numbers below are computed here, not copied from
// the research table; the one correction found is white-on-action:
// the shipped token is pure white #FFFFFF = 6.01:1, not the 5.72:1
// warm-white figure the research quoted).
const TEXT_PAIRS = [
  // [name, fg, bg, expected ratio (2dp), minimum]
  ['ink on warm (body/headings)', '#29282D', '#FFF8F2', '13.90', 7],
  ['action on warm (links/buttons)', '#B43622', '#FFF8F2', '5.72', 4.5],
  ['muted on warm (secondary text)', '#62575A', '#FFF8F2', '6.59', 4.5],
  ['white on action (primary button text)', '#FFFFFF', '#B43622', '6.01', 4.5],
  ['white on action-hover (primary hover)', '#FFFFFF', '#942918', '8.11', 4.5],
  ['action-hover on warm (guide option text)', '#942918', '#FFF8F2', '7.71', 4.5],
  ['ink on peach (contact block)', '#29282D', '#FBE2D7', '11.81', 7],
  ['action on peach (links on peach)', '#B43622', '#FBE2D7', '4.86', 4.5],
  ['muted on peach (guide header small text)', '#62575A', '#FBE2D7', '5.60', 4.5],
  ['ink on card (form/guide text)', '#29282D', '#FFFDF9', '14.40', 7],
  ['action on card (form links/errors)', '#B43622', '#FFFDF9', '5.92', 4.5],
  ['muted on card (guide copy, form hints)', '#62575A', '#FFFDF9', '6.82', 4.5],
  ['action-hover on card', '#942918', '#FFFDF9', '7.98', 4.5],
  // Non-text (WCAG 1.4.11, 3:1): the input border was 1.65:1/1.71:1 as
  // #CFC2BC — a failure — and was darkened to #9A8B84 in this slice.
  ['input border on warm', '#9A8B84', '#FFF8F2', '3.12', 3],
  ['input border on card', '#9A8B84', '#FFFDF9', '3.23', 3],
];

test('contrast: every text pair used passes AA, with the measured numbers', () => {
  for (const [name, fg, bg, expected, min] of TEXT_PAIRS) {
    const r = ratio(fg, bg);
    assert.equal(r.toFixed(2), expected, `${name}: expected ${expected}:1, computed ${r.toFixed(2)}:1`);
    assert.ok(r >= min, `${name}: ${r.toFixed(2)}:1 is below the ${min}:1 minimum`);
  }
});

test('contrast: the coral trap is pinned — coral fails normal text, so it stays decoration-only', () => {
  assert.equal(ratio('#E75A3D', '#FFF8F2').toFixed(2), '3.37', 'coral on warm must measure 3.37:1');
  assert.ok(ratio('#E75A3D', '#FFF8F2') < 4.5, 'coral on warm must fail AA normal text');
  assert.equal(ratio('#FFFFFF', '#E75A3D').toFixed(2), '3.54', 'white on coral must measure 3.54:1');
  assert.ok(ratio('#FFFFFF', '#E75A3D') < 4.5, 'white text on a coral fill must fail AA');
  assert.equal(ratio('#E75A3D', '#29282D').toFixed(2), '4.13', 'coral on ink must measure 4.13:1');
  // The old input border failed non-text contrast too — it must be gone.
  assert.ok(cssByFile['tokens.css'].includes('--color-input-border:#9a8b84'), 'the input border token must be the 3.12:1 #9a8b84');
  assert.ok(!css.includes('#cfc2bc'), 'the old 1.65:1 input border #cfc2bc must be gone');
});

// --- 1. Mobile menu (DESIGN.md §4.2) ---
test('mobile menu: button + focus-trapped panel, Escape, aria, closes on navigation', () => {
  // Wiring pin (App.tsx split step 6): App.tsx mounts the extracted
  // header with copy + language + setter + workspace link + reduced
  // motion, and the header markup lives in SiteHeader.tsx now.
  assert.ok(app.includes('<SiteHeader c={c} lang={lang} setLang={setLang} link={link} reducedMotion={reducedMotion} />'), 'App.tsx does not mount SiteHeader with copy, lang, setLang, link, reducedMotion');
  assert.ok(!app.includes('className="menu-button"'), 'the menu button markup remains in App.tsx');
  assert.ok(!app.includes('function handleMenuLink'), 'the menu link handler remains in App.tsx');
  // The button: labelled, expanded state, controls the panel.
  assert.ok(header.includes('className="menu-button"'), 'the menu button must exist');
  assert.ok(header.includes('aria-expanded={menuOpen}'), 'the menu button must expose aria-expanded');
  assert.ok(header.includes('aria-controls="mobile-menu"'), 'the menu button must expose aria-controls');
  assert.ok(header.includes('aria-label={menuOpen ? c.menuClose : c.menuOpen}'), 'the menu button must be labelled Open/Close menu');
  assert.ok(header.includes("onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}"), 'the button must toggle the menu');
  assert.ok(copySrc.includes("menuOpen: 'Open menu'"), 'Open menu copy missing (en)');
  assert.ok(copySrc.includes("menuClose: 'Close menu'"), 'Close menu copy missing (en)');
  assert.ok(copySrc.includes("menuOpen: 'افتح القائمة'"), 'Open menu copy missing (ar)');
  assert.ok(copySrc.includes("menuClose: 'أغلق القائمة'"), 'Close menu copy missing (ar)');
  // The panel: conditionally rendered, labelled nav, all 8 destinations.
  assert.ok(header.includes('id="mobile-menu"'), 'the panel must carry id="mobile-menu"');
  assert.ok(header.includes('ref={menuPanelRef}'), 'the panel must be ref-tracked for the trap');
  assert.ok(header.includes('onKeyDown={onMenuKeyDown}'), 'the panel must handle its own keys');
  assert.ok(header.includes('<nav aria-label={c.menuLabel}>'), 'the panel nav must be labelled');
  const panel = header.slice(header.indexOf('id="mobile-menu"'), header.indexOf('</header>'));
  assert.ok(panel.includes('c.nav.map((n, i) => ('), 'the panel must list the same 5 nav items as the desktop nav');
  assert.ok(panel.includes("handleMenuLink(e, '#notes')"), 'the panel must list Notes (DESIGN.md §4.2)');
  assert.ok(panel.includes("handleMenuLink(e, '#founder')"), 'the panel must list Founder (DESIGN.md §4.2)');
  assert.ok(panel.includes('handleMenuLink(e, link)'), 'the panel must list the workspace link (DESIGN.md §4.2)');
  assert.ok(copySrc.includes("menuNotes: 'Notes'"), 'Notes menu label missing (en)');
  assert.ok(copySrc.includes("menuNotes: 'ملاحظات'"), 'Notes menu label missing (ar)');
  assert.ok(copySrc.includes("menuFounder: 'Founder'"), 'Founder menu label missing (en)');
  assert.ok(copySrc.includes("menuFounder: 'المؤسس'"), 'Founder menu label missing (ar)');
  // Focus discipline: focus moves in on open, Escape closes + restores.
  assert.ok(header.includes("menuPanelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus()"), 'opening the menu must move focus to its first link');
  assert.ok(header.includes("e.key === 'Escape'"), 'the menu must close on Escape');
  assert.ok(header.includes('function closeMenu()'), 'closing must go through the focus-restoring close');
  assert.ok(header.includes('menuButtonRef.current?.focus()'), 'closing must return focus to the menu button');
  // The trap: Tab cycles first <-> last.
  assert.ok(header.includes("e.key !== 'Tab'"), 'the trap must only handle Tab');
  assert.ok(header.includes('document.activeElement === first'), 'Shift+Tab on the first link must wrap to the last');
  assert.ok(header.includes('last.focus()'), 'the trap must wrap focus to the last link');
  assert.ok(header.includes('first.focus()'), 'the trap must wrap focus to the first link');
  // Closes on navigation — and focus follows to the section heading,
  // because the clicked link unmounts with the panel.
  assert.ok(header.includes('function handleMenuLink'), 'menu navigation must go through the close handler');
  assert.ok(header.includes('setMenuOpen(false)'), 'navigation must close the menu');
  assert.ok(header.includes("scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })"), 'menu navigation must scroll (instant under reduced motion)');
  assert.ok(header.includes("heading.setAttribute('tabindex', '-1')"), 'menu navigation must make the section heading focusable');
  assert.ok(header.includes('heading.focus({ preventScroll: true })'), 'menu navigation must move focus to the section heading');
  assert.ok(header.includes("history.replaceState(null, '', '#' + id)"), 'menu navigation must update the URL hash');
  // While open: body scroll locked; tap outside closes; resize past
  // 880px closes.
  assert.ok(header.includes("document.body.style.overflow = 'hidden'"), 'the open menu must lock body scroll');
  assert.ok(header.includes("document.addEventListener('pointerdown', onPointerDown)"), 'tapping outside the menu must close it');
  assert.ok(header.includes('window.innerWidth > 880'), 'resizing past the breakpoint must close the menu');
});

test('FAQ + founder sections: mounted from their components (App.tsx split step 7)', () => {
  // Wiring pin (App.tsx split step 7): App.tsx mounts the extracted
  // FAQ + founder sections with copy (+ WhatsApp URL / Kigali opener),
  // and the section markup lives in the components now.
  assert.ok(app.includes('<FaqSection c={c} whatsapp={whatsapp} />'), 'App.tsx does not mount FaqSection with copy + WhatsApp URL');
  assert.ok(app.includes('<FounderSection c={c} onOpenKigaliFaq={openKigaliFaq} />'), 'App.tsx does not mount FounderSection with copy + Kigali opener');
  assert.ok(!app.includes('<section id="faq"'), 'the FAQ section markup remains in App.tsx');
  assert.ok(!app.includes('<section id="founder"'), 'the founder section markup remains in App.tsx');
  assert.ok(faq.includes('<section id="faq"'), 'the FAQ section must exist in FaqSection.tsx');
  assert.ok(founder.includes('<section id="founder"'), 'the founder section must exist in FounderSection.tsx');
});

test('hero + pain sections: mounted from their components (App.tsx split step 8)', () => {
  // Wiring pin (App.tsx split step 8): App.tsx mounts the extracted
  // hero + pain sections with copy (+ parent-owned mascot state and
  // WhatsApp URL for the hero), and the section markup lives in the
  // components now. The mascot choreography lives in lib/useHeroMascot.ts.
  assert.ok(app.includes('<HeroSection c={c} heroMascot={heroMascot} whatsapp={whatsapp} />'), 'App.tsx does not mount HeroSection with copy + mascot state + WhatsApp URL');
  assert.ok(app.includes('<PainSection c={c} />'), 'App.tsx does not mount PainSection with copy');
  assert.ok(!app.includes('<section id="home"'), 'the hero section markup remains in App.tsx');
  assert.ok(!app.includes('<section id="pain"'), 'the pain section markup remains in App.tsx');

test('work + process sections: mounted from their components (App.tsx split step 11)', () => {
  // Wiring pin (App.tsx split step 11): App.tsx mounts the extracted
  // sections and holds no work/process section markup; the row-expansion
  // state (openCase + toggleCase) lives in lib/useCaseToggle, like the
  // demos section's openDemo + toggleDemo (lib/useDemoFlip).
  assert.ok(app.includes('<WorkSection c={c} lang={lang} openCase={openCase} onToggleCase={toggleCase} />'), 'App.tsx does not mount WorkSection with copy + language + open-row state + toggle');
  // (App.tsx split step 14: the contact section lives in ContactSection.tsx now.)
  assert.ok(app.includes('<ContactSection c={c} lang={lang} whatsapp={whatsapp} whatsappNumber={whatsappNumber} email={email} emailHref={emailHref} link={link} enquiry={enquiry} enquiryErrors={enquiryErrors} enquiryFocus={enquiryFocus} enquiryMascotState={enquiryMascotState} enquirySuccessRef={enquirySuccessRef} lookup={lookup} onEnquiryFocus={handleEnquiryFocus} onEnquiryBlur={handleEnquiryBlur} onBlurEnquiryField={blurEnquiryField} onClearEnquiryFieldError={clearEnquiryFieldError} onSubmitEnquiry={submitEnquiry} onSubmitLookup={submitLookup} />'), 'App.tsx does not mount ContactSection with copy + language + links + enquiry/lookup state + handlers');
  assert.ok(!app.includes('<section id="contact"'), 'the contact section markup remains in App.tsx');
  assert.ok(app.includes('<ProcessSection c={c} />'), 'App.tsx does not mount ProcessSection with copy');
  assert.ok(!app.includes('<section id="work"'), 'the work section markup remains in App.tsx');
  assert.ok(!app.includes('<section id="process"'), 'the process section markup remains in App.tsx');
  assert.ok(caseToggle.includes('const [openCase, setOpenCase] = useState<string | null>(null)') && caseToggle.includes('function toggleCase(id: string)') && app.includes('const { openCase, toggleCase } = useCaseToggle();'), 'the case-row state must live in lib/useCaseToggle, mounted by App.tsx');
});
  assert.ok(hero.includes('<section id="home"'), 'the hero section must exist in HeroSection.tsx');
  assert.ok(pain.includes('<section id="pain"'), 'the pain section must exist in PainSection.tsx');
  assert.ok(app.includes('const heroMascot = useHeroMascot();'), 'App.tsx must get the hero mascot state from useHeroMascot');
});

test('mobile menu: CSS hides the desktop nav and shows the button below 880px', () => {
  assert.ok(css.includes('.menu-button{display:none}'), 'the menu button must be hidden on desktop');
  // Direct-child combinator, not a descendant selector: the mobile menu's
  // own <nav> lives inside div.mobile-menu, and `.nav nav` hid it too —
  // the menu opened as an empty strip (P0 found by E2E, 2026-12-11).
  assert.ok(css.includes('.nav>nav{display:none}'), 'the desktop nav must be hidden below 880px');
  assert.ok(!css.includes('.nav nav{display:none}'), 'the old descendant selector hid the mobile menu links too');
  assert.ok(css.includes('.menu-button{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;min-height:44px;min-width:44px'), 'the menu button must be a 44x44 button below 880px');
  assert.ok(css.includes('.mobile-menu{position:absolute;top:100%;inset-inline:0;z-index:20;'), 'the panel must drop down from the header');
  assert.ok(css.includes('.mobile-menu a{display:flex;align-items:center;min-height:44px;'), 'menu links must be 44px-tall rows');
  assert.ok(css.includes('.nav-actions .small-button{display:none}'), 'the workspace link must hide from the bar below 880px (it lives in the menu)');
  assert.ok(css.includes('.nav{position:sticky;top:0}'), 'the header must anchor the absolutely-positioned panel (sticky is a positioned ancestor, and the header is sticky per DESIGN §4.1.0)');
  // The hamburger becomes an x while open; the bars are decoration.
  assert.ok(css.includes('.menu-button[aria-expanded="true"] .menu-icon span:nth-child(2){opacity:0}'), 'the open button must show an x');
  assert.ok(header.includes('<span className="menu-icon" aria-hidden="true">'), 'the hamburger icon must be hidden from assistive tech');
});

// --- 2. Skip link + focus-visible + heading order + alt/aria ---
test('skip link: first in DOM, revealed on focus, targets a focusable main', () => {
  assert.ok(app.includes('<a className="skip" href="#main">'), 'the skip link must be first in the DOM and target #main');
  assert.ok(app.includes('Skip to content') && app.includes('انتقل إلى المحتوى'), 'the skip link must be labelled in both languages');
  assert.ok(css.includes('.skip{position:absolute;top:-100px}'), 'the skip link must be visually hidden until focused');
  assert.ok(css.includes('.skip:focus{top:5px;'), 'the skip link must appear when focused');
  const mains = (app + legalView + postDetail).match(/<main[^>]*tabIndex=\{-1\}/g) || [];
  assert.equal(mains.length, 3, `all three mains (home, legal, post detail) must be focusable skip targets, found ${mains.length}`);
});

test('focus-visible: one consistent ring on every interactive element', () => {
  assert.ok(cssByFile['base.css'].includes('a:focus-visible,button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{'), 'the focus rule must cover links, buttons, summaries AND form controls');
  assert.ok(cssByFile['base.css'].includes('outline:2px solid var(--color-text-action);'), 'the ring must be the 2px action ring (DESIGN.md §6.3)');
  assert.ok(cssByFile['base.css'].includes('outline-offset:2px;'), 'the ring offset must be 2px (DESIGN.md §6.3)');
  // The only outline:none anywhere is the skip-target <main> (not an
  // interactive control); the guide keeps its own 3px ring.
  const withoutMain = css.replace(/main:focus\{outline:none\}/g, '');
  assert.doesNotMatch(withoutMain, /outline\s*:\s*none/, 'outline:none must not appear on any interactive element');
  assert.ok(companion.includes('.lg-launch:focus-visible,.lg-panel button:focus-visible,.lg-panel a:focus-visible{outline:3px solid #b43622;outline-offset:3px}'), 'the guide must keep its own focus ring');
  // The ring colour itself passes non-text contrast (5.72:1, needs 3:1).
  assert.ok(ratio('#B43622', '#FFF8F2') >= 3, 'the focus ring must pass 3:1 against the field');
});

test('headings: one h1 per view, no skipped levels, no h4-h6', () => {
  // (App.tsx split step 8: the home h1 lives in HeroSection.tsx now.
  // App.tsx split step 15: the legal + post-detail h1s live in
  // LegalView.tsx + PostDetailView.tsx now — App.tsx holds no h1.)
  assert.ok(!app.includes('<h1 '), 'no h1 render may remain in App.tsx');
  assert.equal((legalView.match(/<h1 /g) || []).length, 1, 'the legal view must render exactly one h1');
  assert.equal((postDetail.match(/<h1 /g) || []).length, 1, 'the post-detail view must render exactly one h1');
  assert.ok(hero.includes('<h1>{c.title}</h1>'), 'the home h1 must be the tagline');
  assert.ok(legalView.includes('ref={headingRef} tabIndex={-1}'), 'the legal h1 must be the focus target');
  assert.ok(postDetail.includes('ref={headingRef} tabIndex={-1}'), 'the post h1 must be the focus target');
  assert.doesNotMatch(app, /<h[4-6][\s>]/, 'no h4-h6 may appear (levels must not skip)');
  // Every section heading is an h2; sub-sections are h3.
  // (App.tsx split step 7: the FAQ + founder sections live in their
  // components now, so the id check covers App.tsx + both files.
  // App.tsx split step 8: same for the hero + pain sections.
  // App.tsx split step 9: same for the demos section.
  // App.tsx split step 10: same for the services section.
  // App.tsx split step 11: same for the work + process sections.
  // App.tsx split step 12: same for the pricing section.
  // App.tsx split step 13: same for the notes section.)
  const sections = app + hero + pain + demos + services + faq + founder + workSection + processSection + pricingSection + notesSection + contact;
  for (const id of ['demos', 'services', 'work', 'process', 'pricing', 'notes', 'faq', 'founder', 'contact']) {
    assert.ok(sections.includes(`id="${id}"`), `the #${id} section must exist`);
  }
});

test('images and icons: alt text on every image, aria-hidden on every decorative SVG, labels on icon-only controls', () => {
  // (App.tsx split step 6: the header logo lives in SiteHeader.tsx now,
  // so the <img> scan covers App.tsx + the header + the footer.)
  const imgs = [...(app + header + footer + contact).matchAll(/<img[^>]*>/g)].map((m) => m[0]);
  assert.equal(imgs.length, 3, `expected 3 <img> renders, found ${imgs.length}`);
  for (const img of imgs) assert.ok(img.includes('alt='), `<img> without alt: ${img}`);
  // The header logo sits inside a labelled link, so its alt is empty
  // (the name comes from the link); the footer logo and the contact
  // mascot carry theirs (the mascot is decorative, alt="").
  assert.ok(header.includes('<img src="/brand/logo.svg" alt="" width="136" />'), 'the header logo must have an empty alt inside its labelled link');
  assert.ok(footer.includes('<img src="/brand/logo.svg" alt="Lenu" width="110" />'), 'the footer logo must carry alt="Lenu"');
  assert.ok(contact.includes('<img src="/brand/hero-mascot.svg" alt="" />'), 'the contact mascot must be decorative (empty alt)');
  // Every <svg> in the marketing source is decorative and aria-hidden.
  const tsx = [join(SRC, 'CompanionGuide.tsx'), join(SRC, 'components/Mascot.tsx'),
    ...readdirSync(join(SRC, 'components/illustrations')).map((f) => join(SRC, 'components/illustrations', f))];
  for (const f of tsx) {
    const src = readFileSync(f, 'utf8');
    for (const tag of src.matchAll(/<svg[\s\S]*?>/g)) {
      assert.ok(tag[0].includes('aria-hidden'), `${f}: <svg> without aria-hidden: ${tag[0].slice(0, 80)}`);
    }
  }
  // Icon-only controls are labelled; decorative arrows are hidden.
  assert.ok(header.includes('aria-label={menuOpen ? c.menuClose : c.menuOpen}'), 'the menu button must be labelled');
  assert.ok(guide.includes("aria-label={rtl?'إغلاق المساعدة':'Close help'}"), 'the guide close button must be labelled');
  assert.ok(guide.includes("aria-label={open?(rtl?'إغلاق دليل لينو':'Close Lenu guide')"), 'the guide launcher must be labelled');
  // Every ↗ arrow is decorative and hidden: no line containing one may
  // lack aria-hidden (seven bare arrows in link text were wrapped in
  // this slice — a screen reader would otherwise announce "north east
  // arrow" inside the link name). (App.tsx split step 8: the hero +
  // pain arrows live in their components now, so the scan covers
  // App.tsx + both files. App.tsx split step 9: same for the demos
  // arrows.)
  for (const line of (app + hero + pain + demos).split('\n')) {
    if (line.includes('↗')) assert.ok(line.includes('aria-hidden'), `bare ↗ announced to screen readers: ${line.trim().slice(0, 100)}`);
  }
  // The mascot is decorative: aria-hidden, state mirrored by real text.
  assert.ok(mascot.includes('aria-hidden="true"'), 'the mascot must be aria-hidden');
});

// --- 3. Focus restore on legal close (the slice-12 follow-up) ---
test('focus restore: closing a legal page returns focus to the footer link that opened it', () => {
  assert.ok(notesHook.includes('restoreLegalRef'), 'the legal close must remember which page was open');
  assert.ok(notesHook.includes('restoreLegalRef.current = legal;'), 'opening a legal page must record it for restore');
  assert.ok(notesHook.includes("footer a[href=\"#"), 'the restore must target the footer link for that page');
  assert.ok(notesHook.includes('restoreLegalRef.current = null;'), 'the restore must clear after use');
  // The post-detail restore is unchanged (regression pin).
  assert.ok(notesHook.includes("document.querySelector<HTMLButtonElement>('[data-post-slug=\"'"), 'post close must still restore focus to the list row');
  // The language switch must not steal focus: the view-change effect
  // re-runs on copy change only to re-localise document.title, and the
  // titleViewRef guard keeps focus moves to real view changes.
  assert.ok(notesHook.includes('}, [openPost, legal, c]);'), 'the view-change effect must re-run on copy change to re-localise the title');
  assert.ok(notesHook.includes('const viewChanged = titleViewRef.current !== view;'), 'focus moves must be guarded to real view changes');
});

// --- 4. Touch targets + input font size ---
test('touch targets: 44px on primary actions, nav and form controls; 24px floor on secondary inline controls', () => {
  // Nav items were bare text (~20px) — now 44px rows.
  assert.ok(css.includes('.nav nav a{display:inline-flex;align-items:center;min-height:44px}'), 'nav links must be 44px tall');
  // Bar controls: language switch + workspace link + secondary buttons.
  assert.ok(css.includes('min-height:44px;min-width:44px'), 'bar buttons must be at least 44x44');
  // Form controls: 44px tall, 16px font (the iOS zoom guard).
  assert.ok(css.includes('font:inherit;font-size:16px;min-height:44px'), 'inputs must be 16px (no iOS zoom) and 44px tall');
  // The notes Read button is the row's primary action: 44px.
  assert.ok(css.includes('min-height:44px;display:inline-flex;align-items:center'), 'the notes Read button must be 44px tall');
  // Disclosure summaries: 44px via padding (details padding reduced
  // so the row total is unchanged).
  assert.ok(css.includes('summary{cursor:pointer;font-weight:700;padding-block:10px}'), 'summaries must be 44px tall');
  assert.ok(css.includes('details{border-bottom:1px solid var(--color-line);padding:9px 0}'), 'details padding must compensate so rows do not grow');
  // Service + demo row actions are their rows' primary targets.
  assert.ok(css.includes('.service-links a{color:var(--color-text-action);font-weight:700;padding-block:10px}'), 'service links must be 44px tall');
  assert.ok(css.includes('.demo-row-actions a{padding-block:10px}'), 'demo row actions must be 44px tall');
  // Secondary inline controls clear the 24px floor.
  assert.ok(css.includes('.footer a{display:inline-block;padding-block:6px}'), 'footer links must clear the 24px floor');
  assert.ok(css.includes('.faq-ask a{color:var(--color-text-action);display:inline-block;padding-block:2px}'), 'the FAQ ask link must clear the 24px floor');
  // The guide (companion.css): close button and option rows to 44px.
  assert.ok(companion.includes('.lg-close{width:44px;height:44px;min-width:44px;min-height:44px;'), 'the guide close button must be 44x44');
  assert.ok(companion.includes('min-height:44px}'), 'the guide option rows must be 44px tall');
  // The footer motion toggle is a bar control: 44px.
  assert.ok(css.includes('.footer-motion{'), 'the footer motion toggle must be styled');
  assert.ok(css.includes('min-height:44px;min-width:44px}'), 'the footer motion toggle must be at least 44x44');
});

// --- 5. Forms: labels + error announcements ---
test('forms: every control is labelled; errors are announced, never silent', () => {
  // Phase Q R2 — TWO validated enquiry fields (name, phone): the message
  // field is optional and has no error state, so it wires no aria-invalid
  // and no aria-describedby.
  for (const f of ['name', 'phone']) {
    assert.ok(contact.includes(`aria-invalid={enquiryErrors.${f} ? true : undefined}`), `enquiry ${f} must expose aria-invalid`);
    assert.ok(contact.includes(`aria-describedby={enquiryErrors.${f} ? 'enquiry-${f}-error' : undefined}`), `enquiry ${f} must link its error with aria-describedby`);
    assert.ok(contact.includes(`id="enquiry-${f}-error"`), `enquiry ${f} must render its error with a matching id`);
  }
  // Lookup + comment controls are label-wrapped.
  assert.ok(contact.includes('<label>{c.lookupRef}<input'), 'the lookup reference field must be labelled');
  assert.ok(contact.includes('<label>{c.lookupPhone}<input'), 'the lookup phone field must be labelled');
  // (App.tsx split step 15: the comment form lives in PostDetailView.tsx now.)
  assert.ok(postDetail.includes('<label>{c.commentName}<input'), 'the comment name field must be labelled');
  assert.ok(postDetail.includes('<label>{c.commentBody}<textarea'), 'the comment body field must be labelled');
  // Errors use role="alert", successes/results use role="status" — and
  // no aria-live sits on a decorative or animated container.
  assert.ok((app + contact).includes('role="alert"'), 'errors must be announced with role="alert"');
  assert.ok((app + contact).includes('role="status"'), 'successes and results must be announced with role="status"');
  for (const f of cssFiles) {
    const src = readFileSync(join(SRC, f), 'utf8');
    assert.ok(!src.includes('aria-live'), `${f} must not put a live region on a decorative container`);
  }
  assert.ok(!app.includes('aria-live'), 'App.tsx must not put a live region on a decorative container');
});

// --- 6. Reduced motion: tiered, opt-in, with a footer toggle ---
test('reduced motion: OS preference + stored manual choice, footer toggle, class kill-switch', () => {
  // The hook combines the OS setting with the stored manual choice.
  assert.ok(hook.includes("MOTION_STORAGE_KEY = 'lenu-motion'"), 'the manual choice must persist under lenu-motion');
  assert.ok(hook.includes('export function setMotionPreference'), 'a setter must persist the manual choice');
  assert.ok(hook.includes("MOTION_CHANGE_EVENT = 'lenu-motion-change'"), 'a change event must re-render every hook instance');
  assert.ok(hook.includes('readManualPreference'), 'the stored choice must win over the OS setting when present');
  assert.ok(hook.includes("window.matchMedia('(prefers-reduced-motion: reduce)')"), 'the hook must still read the OS setting');
  assert.ok(hook.includes("addEventListener('change'"), 'the hook must listen for mid-session OS flips');
  // The footer toggle: visible pause control, persisted, pressed state.
  // (App.tsx split step 5: the toggle lives in SiteFooter.tsx now.)
  assert.ok(footer.includes('className="footer-motion"'), 'the footer must carry the motion toggle');
  assert.ok(footer.includes('aria-pressed={reducedMotion}'), 'the toggle must expose its pressed state');
  assert.ok(footer.includes('setMotionPreference(!reducedMotion)'), 'the toggle must flip the stored choice');
  assert.ok(copySrc.includes("motionPause: 'Pause motion'"), 'pause copy missing (en)');
  assert.ok(copySrc.includes("motionResume: 'Enable motion'"), 'resume copy missing (en)');
  assert.ok(copySrc.includes("motionPause: 'إيقاف الحركة'"), 'pause copy missing (ar)');
  assert.ok(copySrc.includes("motionResume: 'تشغيل الحركة'"), 'resume copy missing (ar)');
  // The manual choice reaches the CSS: App mirrors it onto <html>,
  // and motion.css kills all animation under that class.
  assert.ok(app.includes("document.documentElement.classList.toggle('reduce-motion', reducedMotion)"), 'App must mirror reduced motion onto <html>');
  assert.ok(cssByFile['motion.css'].includes('.reduce-motion *, .reduce-motion *::before, .reduce-motion *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}'), 'the manual kill-switch must match the OS one');
  assert.ok(cssByFile['motion.css'].includes('@media(prefers-reduced-motion:reduce){'), 'the OS kill-switch must remain');
  // The mascot is stilled by the same hook (its rAF loop and blink
  // timers never start under reduced motion).
  assert.ok(mascot.includes("const effectiveState: MascotState = reduced ? 'still' : state;"), 'the mascot must render its static pose under reduced motion');
  assert.ok(mascot.includes('useReducedMotion()'), 'the mascot must use the hook');
  // View Transitions and FLIP stay gated on the same flag.
  assert.ok(notesHook.includes('!reducedMotion && typeof doc.startViewTransition'), 'View Transitions must stay gated on reduced motion');
  assert.ok(demoFlip.includes('if (list && !reducedMotion)'), 'FLIP must stay gated on reduced motion');
  // The detail fades and the eyes loader are opted in under
  // no-preference, so they default to still.
  assert.ok(css.includes('@media(prefers-reduced-motion:no-preference){'), 'motion must be opted in under no-preference, not opted out under reduce');
  assert.ok(css.includes('@media(prefers-reduced-motion:reduce){.eyes-loader span{animation:none}}'), 'the eyes loader must stop under reduced motion');
});

// --- 7. Arabic: بتاعك / بتوعك ---
test('Arabic: the ownership line uses بتوعك — the form in the design, FAQ and summary table', () => {
  // DESIGN.md §4.1.7, §5.3 and §5.4 all write the plural-antecedent
  // line as "الكود والبيانات بتوعك من أول يوم." — the breathing-zone
  // line in lib/copy.ts said بتاعك, the only inconsistent one.
  assert.ok(copySrc.includes("breathingZone2: 'الكود والبيانات بتوعك من أول يوم.'"), 'breathingZone2 must use بتوعك (DESIGN.md §4.1.7 verbatim)');
  const designPath = join(ROOT, '..', '..', 'site-upgrade', 'hidden_files', 'DESIGN.md');
  if (existsSync(designPath)) {
    const design = readFileSync(designPath, 'utf8');
    assert.ok(design.includes('"الكود والبيانات بتوعك من أول يوم."'), 'the design must agree: بتوعك for the plural antecedent');
  }
  // بتوعك now appears exactly 3 times (breathing zone + 2 FAQ answers);
  // بتاعك appears exactly once — the handover item, where the
  // antecedent is singular ("الكود كامل — بتاعك"), so the singular
  // form is grammatically correct there and is intentionally kept.
  assert.equal((copySrc.match(/بتوعك/g) || []).length, 3, `expected 3 بتوعك (breathing zone + 2 FAQ), found ${(copySrc.match(/بتوعك/g) || []).length}`);
  assert.equal((copySrc.match(/بتاعك/g) || []).length, 1, `expected 1 بتاعك (the singular handover item), found ${(copySrc.match(/بتاعك/g) || []).length}`);
  assert.ok(copySrc.includes("'الكود كامل — بتاعك من أول يوم.'"), 'the single remaining بتاعك must be the singular handover item');
});

// --- 8. Phone width: structural overflow sweep at 390px ---
test('phone width: no structural overflow at 390px — no nowrap, no hidden overflow, no wide fixed widths', () => {
  // Nothing may mask overflow (an overflow-x:hidden would hide a real
  // horizontal-overflow bug from every later check).
  assert.doesNotMatch(mainCss, /overflow-x\s*:/, 'no overflow-x may be set in the main CSS');
  assert.doesNotMatch(mainCss, /white-space\s*:\s*nowrap/, 'no nowrap may appear in the main CSS');
  // Every min-width is either the grid-child guard (0) or a 44px button
  // minimum — nothing forces a wide layout.
  for (const m of mainCss.matchAll(/min-width\s*:\s*([^;}]+)/g)) {
    assert.ok(['0', '44px'].includes(m[1].trim()), `unexpected min-width: ${m[1].trim()}`);
  }
  // No bare fixed width >= 200px anywhere in the marketing CSS (widths
  // are max-widths, min() caps, or small icon/image sizes).
  for (const m of css.matchAll(/(?<![-\w])width\s*:\s*(\d+)px/g)) {
    assert.ok(Number(m[1]) < 200, `fixed width ${m[1]}px could overflow a 390px viewport: ${m[0]}`);
  }
  // Post bodies wrap (pre-wrap), so long plain-text posts cannot force
  // a horizontal scroll.
  assert.ok(css.includes('.pre{white-space:pre-wrap}'), 'post bodies must wrap');
  // The 12-column layouts collapse to one column at the 880px
  // breakpoint, and the two-column grids collapse too.
  for (const rule of [
    '.hero{grid-template-columns:1fr;',
    '.services-layout{grid-template-columns:1fr}',
    '.process-layout{grid-template-columns:1fr}',
    '.pricing-engagement{grid-template-columns:1fr}',
    '.case-detail-grid{grid-template-columns:1fr}',
    '.demo-row-text{grid-template-columns:1fr;',
    '.post-list{grid-template-columns:1fr}',
    '.faq{grid-template-columns:1fr}',
    '.contact-block{grid-template-columns:1fr;',
    '.enquiry-form,.lookup-form,.comment-form{grid-template-columns:1fr}',
    '.pricing-details{grid-template-columns:1fr}',
  ]) {
    assert.ok(css.includes(rule), `phone collapse missing: ${rule}`);
  }
  // The guide panel is capped at the viewport width.
  assert.ok(companion.includes('max-width:calc(100vw - 24px)'), 'the guide must not exceed the viewport');
  assert.ok(companion.includes('width:min(350px,calc(100vw - 24px))'), 'the guide panel must be capped at the viewport');
});

// --- 9. Scroll margin + zoom ---
test('scroll margin: every in-page section target clears the header', () => {
  assert.ok(css.includes('main [id]{scroll-margin-top:calc(var(--space-8) + var(--space-6))}'), 'all section targets must carry scroll-margin-top (96px, above the 91px header)');
  assert.ok(css.includes('.notes,.founder{scroll-margin-top:calc(var(--space-8) + var(--space-6))}'), 'the notes/founder classes must keep the same value');
  assert.ok(!css.includes('.notes,.founder{scroll-margin-top:var(--space-8)}'), 'the old 64px notes/founder-only rule must be replaced by the general one');
});

test('viewport: pinch zoom is not disabled', () => {
  assert.ok(indexHtml.includes('width=device-width, initial-scale=1'), 'the viewport must be device-width');
  assert.doesNotMatch(indexHtml, /maximum-scale|user-scalable\s*=\s*no/, 'zoom must not be disabled');
});
