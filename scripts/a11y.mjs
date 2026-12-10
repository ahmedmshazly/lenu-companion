// node scripts/a11y.mjs — keyboard and structure checks against a running demos server.
// Run the server first: npm run dev:demos. Fails loudly, exits non-zero on a violation.
import { chromium } from 'playwright-core';

const base = process.env.BASE || 'http://localhost:5182';
const pages = [
  '/',
  '/workspace',
  '/guide',
  '/demos/clinic-booking',
  '/demos/restaurant-ordering',
  '/demos/furniture-catalogue',
  '/demos/real-estate-lead-crm',
];

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
let failures = 0;

for (const path of pages) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  const report = await page.evaluate(() => {
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };
    const name = (el) => {
      const label = el.getAttribute('aria-label');
      if (label) return label.trim();
      const labelledBy = el.getAttribute('aria-labelledby');
      if (labelledBy) {
        const t = labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
          .trim();
        if (t) return t;
      }
      const text = (el.textContent || '').trim();
      if (text) return text;
      const title = el.getAttribute('title');
      if (title) return title;
      const alt = el.getAttribute('alt');
      return (alt || '').trim();
    };
    const focusable = [...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(
      (el) => visible(el) && !el.disabled
    );
    const unnamed = focusable.filter((el) => !name(el)).map((el) => el.outerHTML.slice(0, 90));
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
      .filter(visible)
      .map((h) => ({ level: Number(h.tagName[1]), text: (h.textContent || '').trim().slice(0, 40) }));
    const skipped = [];
    for (let i = 1; i < headings.length; i++) {
      if (headings[i].level - headings[i - 1].level > 1) skipped.push(`${headings[i - 1].level}->${headings[i].level} at "${headings[i].text}"`);
    }
    const first = focusable[0];
    return {
      main: document.querySelectorAll('main').length,
      header: document.querySelectorAll('header').length,
      h1: document.querySelectorAll('h1').length,
      skip: first ? { tag: first.tagName, href: first.getAttribute('href'), text: (first.textContent || '').trim() } : null,
      unnamed,
      skipped,
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      focusables: focusable.length,
    };
  });

  // keyboard walk: the first six stops must each show a focus ring
  const rings = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    rings.push(
      await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return { tag: 'BODY' };
        const s = getComputedStyle(el);
        return {
          tag: el.tagName,
          outline: `${s.outlineWidth} ${s.outlineStyle}`,
          text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24),
        };
      })
    );
  }
  const noRing = rings.filter((r) => r.tag !== 'BODY' && (r.outline.startsWith('0px') || r.outline.includes('none')));

  const problems = [];
  if (report.main !== 1) problems.push(`expected one <main>, found ${report.main}`);
  if (report.header !== 1) problems.push(`expected one <header>, found ${report.header}`);
  if (report.h1 !== 1) problems.push(`expected one <h1>, found ${report.h1}`);
  if (report.lang !== 'ar' || report.dir !== 'rtl') problems.push(`html lang/dir is ${report.lang}/${report.dir}`);
  if (path !== '/' && report.skip?.href !== '#main') problems.push(`first focusable is ${report.skip?.tag} href=${report.skip?.href}, expected the skip link to #main`);
  if (report.unnamed.length) problems.push(`${report.unnamed.length} focusable(s) without an accessible name: ${report.unnamed[0]}`);
  if (report.skipped.length) problems.push(`heading levels skip: ${report.skipped.join(', ')}`);
  if (noRing.length) problems.push(`${noRing.length} focused element(s) without a visible ring: ${JSON.stringify(noRing[0])}`);

  failures += problems.length;
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${path} · ${report.focusables} focusable · ${rings.length} tab stops · ${report.h1} h1`);
  for (const p of problems) console.log('     - ' + p);
  await ctx.close();
}

await browser.close();
console.log(failures ? `\n${failures} problem(s)` : '\nno keyboard or structure problems found');
process.exit(failures ? 1 : 0);
