// Guide panel + motion preference — e2e/guide.spec.ts
// Covers E2E_PLAN.md §5 "Guide + motion": launcher open/close with focus,
// Escape, WhatsApp + section options, context line following the scroll
// position, no price figures in guide copy, the unified motion preference
// (guide + footer buttons flip one 'lenu-motion' choice), and mascot
// behaviour under reduced vs full motion.
//
// Default context is prefers-reduced-motion: reduce (see
// playwright.config.ts); the full-motion block opts out explicitly.
// All API traffic is mocked (e2e/mocks.ts).
import { test, expect, gotoHome, expectNoConsoleErrors } from './helpers';
import { mockApi } from './mocks';

const LAUNCHER_AR = 'افتح دليل لينو';
const LAUNCHER_EN = 'Open Lenu guide';

/** Open the guide panel and return its locator. */
async function openGuide(page: import('@playwright/test').Page, label: string) {
  await page.getByRole('button', { name: label }).click();
  const panel = page.locator('.lg-panel');
  await expect(panel).toBeVisible();
  return panel;
}

test.describe('guide panel', () => {
  test('launcher opens the panel, focus lands on the close button', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);

    // Located by class, not by accessible name: the name flips to
    // 'إغلاق دليل لينو' once the panel opens.
    const launcher = page.locator('button.lg-launch');
    await expect(launcher).toBeVisible();
    await expect(launcher).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.lg-panel')).toHaveCount(0);
    await expect(page.locator('section.lenu-guide')).toHaveAttribute('aria-label', 'دليل لينو');

    const panel = await openGuide(page, LAUNCHER_AR);
    await expect(launcher).toHaveAttribute('aria-expanded', 'true');
    await expect(launcher).toHaveAttribute('aria-label', 'إغلاق دليل لينو');
    await expect(page.locator('button.lg-close')).toBeFocused();
    await expect(panel).toContainText('Lenu · دليل الموقع');
    await expect(panel).toContainText('مساعدة مبرمجة مسبقاً، وليست دردشة مباشرة');
    await expect(panel.locator('.lg-copy h2')).toHaveText('قبل ما تختار أي حد.');

    expectNoConsoleErrors(consoleErrors);
  });

  test('close button dismisses the panel and returns focus to the launcher', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);

    await openGuide(page, LAUNCHER_AR);
    await page.locator('button.lg-close').click();
    await expect(page.locator('.lg-panel')).toHaveCount(0);
    const launcher = page.locator('button.lg-launch');
    await expect(launcher).toBeFocused();
    await expect(launcher).toHaveAttribute('aria-expanded', 'false');

    expectNoConsoleErrors(consoleErrors);
  });

  test('Escape dismisses the panel and returns focus to the launcher', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);

    await openGuide(page, LAUNCHER_AR);
    await page.keyboard.press('Escape');
    await expect(page.locator('.lg-panel')).toHaveCount(0);
    await expect(page.locator('button.lg-launch')).toBeFocused();

    expectNoConsoleErrors(consoleErrors);
  });

  test('English pass: open/close with English copy', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'en');

    const launcher = page.locator('button.lg-launch');
    await expect(launcher).toBeVisible();
    const panel = await openGuide(page, LAUNCHER_EN);
    await expect(launcher).toHaveAttribute('aria-label', 'Close Lenu guide');
    await expect(page.locator('button.lg-close')).toBeFocused();
    await expect(page.locator('button.lg-close')).toHaveAttribute('aria-label', 'Close help');
    await expect(panel).toContainText('Lenu · Site guide');
    await expect(panel).toContainText('Built-in guidance · not live chat');
    await expect(panel.locator('.lg-copy h2')).toHaveText('Before you choose anyone.');

    await page.locator('button.lg-close').click();
    await expect(page.locator('.lg-panel')).toHaveCount(0);
    await expect(page.locator('button.lg-launch')).toBeFocused();

    expectNoConsoleErrors(consoleErrors);
  });

  test('WhatsApp option carries a prefilled wa.me draft', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'en');

    const panel = await openGuide(page, LAUNCHER_EN);
    const wa = panel.locator('.lg-options a[href^="https://wa.me/201154684553?text="]');
    await expect(wa).toHaveCount(1);
    await expect(wa).toHaveText(/Ask us on WhatsApp/);
    const href = await wa.getAttribute('href');
    expect(href).toContain(encodeURIComponent('Hi, I would like to ask about working with Lenu.'));

    expectNoConsoleErrors(consoleErrors);
  });

  test('section option jumps to the section, closes the panel, returns focus', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'en');

    const panel = await openGuide(page, LAUNCHER_EN);
    await panel.locator('.lg-options button', { hasText: 'See a demo' }).click();
    await expect(page).toHaveURL(/#demos/);
    await expect(page.locator('.lg-panel')).toHaveCount(0);
    await expect(page.locator('button.lg-launch')).toBeFocused();

    expectNoConsoleErrors(consoleErrors);
  });

  test('context line follows the scroll position (pricing, then faq)', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'en');

    const panel = await openGuide(page, LAUNCHER_EN);
    const heading = panel.locator('.lg-copy h2');
    await expect(heading).toHaveText('Before you choose anyone.');

    // Scroll so #pricing's top sits at the top of the viewport: the last
    // section whose top is ≤48% of the viewport height wins.
    await page.evaluate(() => {
      const el = document.getElementById('pricing')!;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 10 });
    });
    await expect(heading).toHaveText('Compare the prices properly.');

    await page.evaluate(() => {
      const el = document.getElementById('faq')!;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 10 });
    });
    await expect(heading).toHaveText('Is your question about your own business?');

    expectNoConsoleErrors(consoleErrors);
  });

  test('guide copy contains no price figures', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'en');

    const panel = await openGuide(page, LAUNCHER_EN);
    const noFigures = async () => {
      const text = await panel.innerText();
      expect(text).not.toMatch(/6,000|12,000|15,000|40,000/);
    };
    await noFigures();
    // The pricing context is the one place a figure could leak in.
    await page.evaluate(() => {
      const el = document.getElementById('pricing')!;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 10 });
    });
    await expect(panel.locator('.lg-copy h2')).toHaveText('Compare the prices properly.');
    await noFigures();

    expectNoConsoleErrors(consoleErrors);
  });

  test('launcher is avatar-only and clickable at phone width', async ({ page, viewport, consoleErrors }) => {
    test.skip(!viewport || viewport.width >= 540, 'phone-width behaviour only');
    await mockApi(page);
    await gotoHome(page);

    // Located by class, not by accessible name: the name flips to
    // 'إغلاق دليل لينو' once the panel opens.
    const launcher = page.locator('button.lg-launch');
    await expect(launcher).toBeVisible();
    // Below 540px the text label hides — avatar only.
    await expect(page.locator('.lg-label')).toBeHidden();
    await expect(page.locator('.lg-avatar')).toBeVisible();

    const panel = await openGuide(page, LAUNCHER_AR);
    await expect(panel).toBeVisible();
    await page.locator('button.lg-close').click();
    await expect(page.locator('.lg-panel')).toHaveCount(0);

    expectNoConsoleErrors(consoleErrors);
  });
});

test.describe('motion preference', () => {
  test('guide + footer buttons flip one lenu-motion choice, persisted across reload', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);

    // Default context is reduced motion (OS preference): both buttons
    // start pressed, html carries the class, no manual choice stored yet.
    await expect(page.locator('html')).toHaveClass(/reduce-motion/);
    const footerBtn = page.locator('button.footer-motion');
    await expect(footerBtn).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('lenu-motion'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('lenu-guide-motion'))).toBeNull();

    // Pause from the guide flips the footer too.
    await openGuide(page, LAUNCHER_AR);
    const guideBtn = page.locator('button.lg-motion');
    await expect(guideBtn).toHaveAttribute('aria-pressed', 'true');
    await guideBtn.click();
    await expect(guideBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(footerBtn).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => localStorage.getItem('lenu-motion'))).toBe('full');
    await expect(page.locator('html')).not.toHaveClass(/reduce-motion/);
    // The old key must never appear.
    expect(await page.evaluate(() => localStorage.getItem('lenu-guide-motion'))).toBeNull();

    // Re-enable from the footer flips the guide too. The panel is closed
    // first: it is fixed over the footer and intercepts pointer events
    // on narrow viewports (observed at 390px — the footer button is not
    // clickable while the panel is open there).
    await page.locator('button.lg-close').click();
    await expect(page.locator('.lg-panel')).toHaveCount(0);
    await footerBtn.click();
    await expect(footerBtn).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('lenu-motion'))).toBe('reduce');
    await expect(page.locator('html')).toHaveClass(/reduce-motion/);
    await openGuide(page, LAUNCHER_AR);
    await expect(guideBtn).toHaveAttribute('aria-pressed', 'true');

    // The choice survives a reload.
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/reduce-motion/);
    await expect(page.locator('button.footer-motion')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('lenu-motion'))).toBe('reduce');
    expect(await page.evaluate(() => localStorage.getItem('lenu-guide-motion'))).toBeNull();

    expectNoConsoleErrors(consoleErrors);
  });

  test('under reduced motion the mascot is forced still and content is visible without scrolling', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);

    await expect(page.locator('html')).toHaveClass(/reduce-motion/);
    const heroMascot = page.locator('.hero-mascot svg.mascot-svg');
    await expect(heroMascot).toHaveClass(/msc-state-still/);
    // Scroll-reveal hiding is off: a section far down the page is
    // already visible without scrolling to it.
    await expect(page.locator('#pricing')).toBeVisible();
    const pricingHeading = page.locator('#pricing h2');
    await expect(pricingHeading).toBeVisible();

    expectNoConsoleErrors(consoleErrors);
  });
});

test.describe('full motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('mascot animates under full motion (non-still states)', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);

    await expect(page.locator('html')).not.toHaveClass(/reduce-motion/);
    const heroMascot = page.locator('.hero-mascot svg.mascot-svg');
    // A non-still state after load: greet briefly, then follow (the
    // mascot settles on follow once mounted — observed, not assumed).
    // Never asserted as the sole proof of anything; the text assertions
    // above carry the behaviour.
    await expect(heroMascot).toHaveClass(/msc-state-(greet|follow)/);

    // The panel mascot delights while the guide is open.
    await openGuide(page, LAUNCHER_AR);
    const panelMascot = page.locator('.lg-panel svg.mascot-svg');
    await expect(panelMascot).toHaveClass(/msc-state-delight/);

    expectNoConsoleErrors(consoleErrors);
  });
});
