// Shared fixtures and helpers for the Lenu marketing-site E2E suite.
// Every spec imports { test, expect } from here, never directly from
// @playwright/test, so the console guard is always on.
import { test as base, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export { expect };

/** Base URL of the no-API variant (VITE_API_URL= empty build). Port follows
 *  E2E_NOAPI_PORT, same as playwright.config.ts. */
export const NOAPI_BASE = `http://localhost:${process.env.E2E_NOAPI_PORT || '4174'}`;

export const WHATSAPP_URL = 'https://wa.me/201154684553';
export const CORRECT_WHATSAPP_NUMBER = '01154684553';
export const WRONG_WHATSAPP_NUMBER = '01554684553';

/** The 15 real demo slugs, in display order (see tests/demo-index.test.mjs). */
export const DEMO_SLUGS = [
  'clinic-booking',
  'lab-booking',
  'pharmacy-inventory',
  'restaurant-ordering',
  'hotel-direct-booking',
  'wedding-hall-booking',
  'travel-booking',
  'furniture-catalogue',
  'retail-hyper-catalogue',
  'gym-membership',
  'automotive-inventory',
  'real-estate-lead-crm',
  'education-enrolment',
  'printing-advertising',
  'car-rental-booking',
];

export type ConsoleErrors = string[];

/**
 * Console guard fixture: every test records pageerror + console 'error'
 * events. Tests assert on them with expectNoConsoleErrors() at the end.
 * The allowlist is per-test and must stay minimal — an entry here means
 * "known benign, with a reason in the comment", never a blanket ignore.
 */
export const test = base.extend<{ consoleErrors: ConsoleErrors }>({
  consoleErrors: async ({ page }, use) => {
    const errors: ConsoleErrors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
    });
    await use(errors);
  },
});

export function expectNoConsoleErrors(
  errors: ConsoleErrors,
  allowlist: RegExp[] = [],
): void {
  const unexpected = errors.filter((e) => !allowlist.some((re) => re.test(e)));
  expect(unexpected, 'unexpected console/page errors').toEqual([]);
}

/** Go to the homepage in the given language (default Arabic). */
export async function gotoHome(page: Page, lang: 'ar' | 'en' = 'ar'): Promise<void> {
  await page.goto(`/?lang=${lang}`);
  await expect(page.locator('main#main')).toBeVisible();
}

/** Fill the enquiry form (name + phone required; sector + message optional). */
export async function fillEnquiry(
  page: Page,
  opts: { name?: string; phone?: string; sector?: string; message?: string } = {},
): Promise<void> {
  const form = page.locator('form.enquiry-form');
  await expect(form).toBeVisible();
  await form.locator('input[name="name"]').fill(opts.name ?? 'مختبِر تجريبي');
  await form.locator('input[name="phone"]').fill(opts.phone ?? '01154684553');
  if (opts.sector) await form.locator('select[name="sector"]').selectOption(opts.sector);
  if (opts.message !== undefined) {
    await form.locator('textarea[name="message"]').fill(opts.message);
  }
}

/** Fill the status-lookup form. Note the lookup inputs carry native
 *  validation (reference minLength=9 maxLength=9, phone minLength=6), so a
 *  "format" error needs a 9-char reference and a 6+-char invalid phone
 *  (e.g. '123456'), otherwise the browser blocks the submit natively. */
export async function fillLookup(
  page: Page,
  opts: { reference?: string; phone?: string } = {},
): Promise<void> {
  const form = page.locator('form.lookup-form');
  await expect(form).toBeVisible();
  await form.locator('input[name="reference"]').fill(opts.reference ?? 'LN-4F8K2Q');
  await form.locator('input[name="phone"]').fill(opts.phone ?? '01154684553');
}
