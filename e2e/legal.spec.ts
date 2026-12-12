// Legal pages — e2e/legal.spec.ts
// Covers E2E_PLAN.md §5 "Legal": #privacy / #terms open the legal view
// (heading focused, document.title set), paragraphs carry data-reveal and
// become visible, and closing restores focus to the footer link that
// opened the page. Both pages, both languages.
//
// The default project context is prefers-reduced-motion: reduce, so the
// data-reveal paragraphs are visible without scrolling; the test still
// scrolls to the bottom and re-asserts visibility.
import { test, expect, expectNoConsoleErrors } from './helpers';
import { mockApi } from './mocks';

const cases = [
  { lang: 'ar' as const, which: 'privacy' as const, title: 'الخصوصية', back: 'الرئيسية' },
  { lang: 'en' as const, which: 'privacy' as const, title: 'Privacy', back: 'Home' },
  { lang: 'ar' as const, which: 'terms' as const, title: 'الشروط', back: 'الرئيسية' },
  { lang: 'en' as const, which: 'terms' as const, title: 'Terms', back: 'Home' },
];

for (const { lang, which, title, back } of cases) {
  test(`${which} page in ${lang}: opens focused, paragraphs visible, close restores focus`, async ({ page, consoleErrors }) => {
    await mockApi(page);
    await page.goto(`/?lang=${lang}#${which}`);

    const main = page.locator('main.legal');
    await expect(main).toBeVisible();
    const h1 = main.locator('h1');
    await expect(h1).toHaveText(title);
    await expect(h1).toBeFocused();
    await expect(page).toHaveTitle(`${title} — Lenu`);

    // Every legal paragraph carries data-reveal; under reduced motion
    // they are visible without scrolling.
    const paras = main.locator('p[data-reveal]');
    expect(await paras.count()).toBeGreaterThan(0);
    for (const p of await paras.all()) {
      await expect(p).toBeVisible();
    }

    // …and they stay visible after scrolling to the bottom.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    for (const p of await paras.all()) {
      await expect(p).toBeVisible();
    }

    // The back link closes the view and restores focus to the footer
    // link that opened this page.
    await main.locator('a[href="#home"]').click();
    await expect(page.locator('main.legal')).toHaveCount(0);
    await expect(page.locator(`footer a[href="#${which}"]`)).toBeFocused();

    expectNoConsoleErrors(consoleErrors);
  });
}

test('footer links open the legal pages from the homepage', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await page.goto('/?lang=en');

  await expect(page.locator('main#main')).toBeVisible();
  await page.locator('footer a[href="#privacy"]').click();
  await expect(page.locator('main.legal h1')).toHaveText('Privacy');
  await expect(page.locator('main.legal h1')).toBeFocused();

  // Regression: focusing the h1 scrolled it under the sticky header,
  // half-clipping the back link above it. The whole link must land
  // below the header bar.
  const navBox = await page.locator('.nav').boundingBox();
  const backBox = await page.locator('main.legal a[href="#home"]').boundingBox();
  expect(navBox).not.toBeNull();
  expect(backBox).not.toBeNull();
  expect(backBox!.y).toBeGreaterThanOrEqual(navBox!.y + navBox!.height - 1);

  await page.locator('main.legal a[href="#home"]').click();
  await expect(page.locator('footer a[href="#privacy"]')).toBeFocused();

  await page.locator('footer a[href="#terms"]').click();
  await expect(page.locator('main.legal h1')).toHaveText('Terms');
  await expect(page.locator('main.legal h1')).toBeFocused();

  await page.locator('main.legal a[href="#home"]').click();
  await expect(page.locator('footer a[href="#terms"]')).toBeFocused();

  expectNoConsoleErrors(consoleErrors);
});
