// RTL / language suite — letter-spacing is zeroed under dir=rtl and
// non-zero under dir=ltr; price figures and phone inputs stay dir=ltr.
// See ~/workspace/lenu/site-upgrade/E2E_PLAN.md §5 (Language / RTL).
import { test, expect, gotoHome, expectNoConsoleErrors } from './helpers';
import type { Page } from '@playwright/test';
import { mockApi } from './mocks';

/** Computed letter-spacing of the first element matching the selector. */
async function letterSpacing(page: Page, selector: string): Promise<string> {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`no element matches ${sel}`);
    return getComputedStyle(el).letterSpacing;
  }, selector);
}

/**
 * No tracking under RTL: the stylesheet zeroes letter-spacing with
 * `letter-spacing: 0`, which Chrome serializes in getComputedStyle as
 * "normal" (not "0px"). Either value means the same thing — zero
 * tracking — so accept both.
 */
function expectNoTracking(actual: string, what: string): void {
  expect(['0px', 'normal'], `${what} letter-spacing should be zero`).toContain(actual);
}

test('no letter-spacing under dir=rtl — guide h2, hero h1, section h2s', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  await expect(page.evaluate(() => document.documentElement.dir)).resolves.toBe('rtl');

  // The guide panel is absent from the DOM until opened.
  await expect(page.locator('.lg-panel')).toHaveCount(0);
  await page.locator('button.lg-launch').click();
  await expect(page.locator('.lg-panel')).toBeVisible();
  expectNoTracking(await letterSpacing(page, '.lg-copy h2'), 'guide .lg-copy h2');

  expectNoTracking(await letterSpacing(page, 'section#home h1'), 'hero h1');
  for (const id of ['demos', 'services', 'work', 'process', 'pricing', 'notes', 'faq', 'founder']) {
    const h2 = page.locator(`section#${id} h2`).first();
    await h2.scrollIntoViewIfNeeded();
    expectNoTracking(await letterSpacing(page, `section#${id} h2`), `section #${id} h2`);
  }

  expectNoConsoleErrors(consoleErrors);
});

test('letter-spacing is non-zero under dir=ltr — hero h1 tracks tight', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'en');
  await expect(page.evaluate(() => document.documentElement.dir)).resolves.toBe('ltr');

  const hero = await letterSpacing(page, 'section#home h1');
  expect(hero).not.toBe('0px');
  // The hero tracking is a negative em in the stylesheet, so the computed
  // value is a negative pixel length.
  expect(parseFloat(hero)).toBeLessThan(0);

  expectNoConsoleErrors(consoleErrors);
});

test('price figures stay dir="ltr" in both languages', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const prices = page.locator('section#pricing strong[dir="ltr"]');
  await expect(prices).toHaveCount(3);
  await expect(prices.nth(0)).toHaveText('6,000–12,000');
  await expect(prices.nth(1)).toHaveText('15,000–40,000');
  await expect(prices.nth(2)).toHaveText('حسب النطاق');

  await gotoHome(page, 'en');
  await expect(prices).toHaveCount(3);
  await expect(prices.nth(0)).toHaveText('6,000–12,000');
  await expect(prices.nth(1)).toHaveText('15,000–40,000');
  await expect(prices.nth(2)).toHaveText('By scope');

  expectNoConsoleErrors(consoleErrors);
});

test('phone inputs stay dir="ltr" in both languages', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const enquiryPhone = page.locator('form.enquiry-form input[name="phone"]');
  await expect(enquiryPhone).toHaveAttribute('dir', 'ltr');
  const lookupPhone = page.locator('form.lookup-form input[name="phone"]');
  await expect(lookupPhone).toHaveAttribute('dir', 'ltr');
  // The reference input is a Latin code too.
  await expect(page.locator('form.lookup-form input[name="reference"]')).toHaveAttribute('dir', 'ltr');

  await gotoHome(page, 'en');
  await expect(enquiryPhone).toHaveAttribute('dir', 'ltr');
  await expect(lookupPhone).toHaveAttribute('dir', 'ltr');

  expectNoConsoleErrors(consoleErrors);
});

test('guide panel is absent from the DOM when closed', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  await expect(page.locator('.lg-panel')).toHaveCount(0);
  await page.locator('button.lg-launch').click();
  await expect(page.locator('.lg-panel')).toBeVisible();
  await page.locator('button.lg-close').click();
  await expect(page.locator('.lg-panel')).toHaveCount(0);

  expectNoConsoleErrors(consoleErrors);
});
