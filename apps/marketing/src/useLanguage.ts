import { useCallback, useState } from 'react';

export type Lang = 'ar' | 'en';

/** localStorage key for the persisted language choice (slice 1). */
export const LANG_STORAGE_KEY = 'lenu-lang';

/**
 * Resolve the initial language. The pre-paint script in `index.html` has
 * already set `document.documentElement.lang` before React mounts, so trust
 * it first — React must never disagree with the painted document (that
 * disagreement is the flicker). The fallback below mirrors the script's
 * priority exactly (`?lang=` > stored preference > Arabic) for any entry
 * point where the script did not run.
 */
function resolveInitialLang(): Lang {
  const docLang = document.documentElement.lang;
  if (docLang === 'en' || docLang === 'ar') return docLang;
  const param = new URLSearchParams(location.search).get('lang');
  if (param === 'en' || param === 'ar') return param;
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'en' || stored === 'ar') return stored;
  } catch {
    // Storage unavailable (e.g. private mode) — fall through to default.
  }
  return 'ar';
}

/**
 * Apply a language change in place: document attributes, persisted choice,
 * and the `?lang=` URL parameter (via `history.replaceState`, which is not
 * a navigation — the visitor stays on the same page and keeps their scroll
 * position, and a copied URL now opens in the language they chose).
 */
function applyLang(lang: Lang): void {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Storage unavailable — the in-memory choice still applies.
  }
  try {
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState(null, '', url);
  } catch {
    // URL update is best-effort; the language change itself already applied.
  }
}

/**
 * Language state for the marketing site. The language is resolved before
 * first paint by the inline script in `index.html`; this hook only reads
 * that already-resolved value and applies later switches in place.
 */
export function useLanguage(): [Lang, (lang: Lang) => void] {
  const [lang, setLangState] = useState<Lang>(resolveInitialLang);
  const setLang = useCallback((next: Lang) => {
    applyLang(next);
    setLangState(next);
  }, []);
  return [lang, setLang];
}
