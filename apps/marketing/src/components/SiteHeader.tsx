import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { sectionIds } from '../lib/navigation';
import type { Copy } from '../lib/copy';
import type { Lang } from '../useLanguage';

// SiteHeader — the sticky site header + mobile menu, extracted from
// App.tsx (PLAN.md §5, App.tsx split step 6). Moved verbatim: the menu
// state, the focus-trap / Escape / close-on-navigation handlers, the
// open-menu effect (scroll lock, focus to first link, resize +
// outside-tap close), and the header JSX. Only the copy, the language
// + setter, the workspace link, and the reduced-motion value arrive as
// props, because those live in App.tsx.
export default function SiteHeader({ c, lang, setLang, link, reducedMotion }: { c: Copy; lang: Lang; setLang: (l: Lang) => void; link: string; reducedMotion: boolean }) {
  // Slice 14 — mobile menu (DESIGN.md §4.2, §7 slice 14). The desktop nav
  // is display:none below 880px, so the menu is the only way to reach the
  // 5 nav items on a phone: button + panel, focus-trapped while open,
  // Escape closes and returns focus to the button, aria-expanded /
  // aria-controls, closes on navigation (and moves focus to the section
  // heading, because the clicked link unmounts with the panel). The panel
  // lists the same 5 items + Notes + Founder + the workspace link; the
  // language switch stays in the bar at all widths (the workspace link
  // hides from the bar below 880px and lives in the menu instead). The
  // menu is conditionally rendered — when closed it is not in the DOM at
  // all, so nothing about it can trap focus or be announced.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);

  function closeMenu() {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }
  function onMenuKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...(menuPanelRef.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  function handleMenuLink(e: MouseEvent<HTMLAnchorElement>, href: string) {
    if (!href.startsWith('#')) {
      // The workspace link navigates away; just close the menu.
      setMenuOpen(false);
      return;
    }
    e.preventDefault();
    setMenuOpen(false);
    const id = href.slice(1);
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    const heading = document.getElementById(id + '-title');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    try {
      history.replaceState(null, '', '#' + id);
    } catch {
      // The URL update is best-effort; the navigation already happened.
    }
  }

  // Slice 14 — while the menu is open, focus starts on its first link and
  // body scroll is locked; tapping outside the panel or the button closes
  // it (focus stays where the tap put it); resizing past the 880px
  // breakpoint closes it too.
  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    menuPanelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    const onResize = () => {
      if (window.innerWidth > 880) setMenuOpen(false);
    };
    const onPointerDown = (ev: PointerEvent) => {
      const panel = menuPanelRef.current;
      const button = menuButtonRef.current;
      if (panel && !panel.contains(ev.target as Node) && button && !button.contains(ev.target as Node)) setMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  return (
    <header className="nav wrap">
      <a href="#home" aria-label="Lenu"><img src="/brand/logo.svg" alt="" width="136" /></a>
      <nav>{c.nav.map((n, i) => <a key={n} href={'#' + sectionIds[i]}>{n}</a>)}</nav>
      <div className="nav-actions">
        <button className="ghost" type="button" lang={lang === 'ar' ? 'en' : 'ar'} aria-label={lang === 'ar' ? 'Switch to English — التبديل إلى الإنجليزية' : 'التبديل إلى العربية — Switch to Arabic'} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'عربي'}</button>
        <a className="small-button" href={link}>{c.sign}</a>
        {/* Slice 14 — mobile menu (DESIGN.md §4.2): the button is
            display:none on desktop and the only nav entry on phones.
            The panel is conditionally rendered; while open, focus is
            trapped inside it (onMenuKeyDown), Escape closes it and
            returns focus here, and any link closes it and moves focus
            to the section heading (handleMenuLink). */}
        <button ref={menuButtonRef} className="menu-button" type="button" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? c.menuClose : c.menuOpen} onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}>
          <span className="menu-icon" aria-hidden="true"><span /><span /><span /></span>
        </button>
      </div>
      {menuOpen ? (
        <div className="mobile-menu" id="mobile-menu" ref={menuPanelRef} onKeyDown={onMenuKeyDown}>
          <nav aria-label={c.menuLabel}>
            <ul>
              {c.nav.map((n, i) => (
                <li key={n}><a href={'#' + sectionIds[i]} onClick={(e) => handleMenuLink(e, '#' + sectionIds[i])}>{n}</a></li>
              ))}
              <li><a href="#notes" onClick={(e) => handleMenuLink(e, '#notes')}>{c.menuNotes}</a></li>
              <li><a href="#founder" onClick={(e) => handleMenuLink(e, '#founder')}>{c.menuFounder}</a></li>
              <li><a href={link} onClick={(e) => handleMenuLink(e, link)}>{c.sign}</a></li>
            </ul>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
