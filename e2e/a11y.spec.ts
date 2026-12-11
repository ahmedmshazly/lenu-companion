// Lenu marketing-site E2E — accessibility suite (E2E_PLAN.md §5, "Accessibility").
//
// axe-core WCAG 2.2 AA (tags wcag2a / wcag2aa / wcag22aa) on: homepage in
// Arabic, homepage in English, the legal #privacy page, a note detail
// (mocked API), the enquiry success state (mocked submit) and the enquiry
// error state (mocked 429). Plus keyboard spot checks on all projects.
//
// ALLOWLIST — starts EMPTY. An entry may only be added for a violation
// verified to be a false positive or a pre-existing issue with a documented
// reason; every entry is reported back. Currently: none.
import { AxeBuilder } from '@axe-core/playwright';
import { test, expect, gotoHome, fillEnquiry, expectNoConsoleErrors } from './helpers';
import { mockApi, MOCK_REFERENCE, MOCK_NOTES } from './mocks';

interface AllowlistEntry {
  id: string;
  reason: string;
}

const AXE_ALLOWLIST: AllowlistEntry[] = [];

// The homepage also pulls Google Fonts; in this VM that CDN is unreachable
// (tunnel failure), which logs a console error and stalls page load. Serve
// empty font CSS locally instead — the page falls back to system fonts,
// which is exactly its graceful behaviour. Test-harness hermeticity, not a
// product change; hides no product defect.
test.beforeEach(async ({ page }) => {
  await page.route('**/fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.route('**/fonts.gstatic.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'font/woff2', body: Buffer.alloc(0) }),
  );
});

async function expectNoAxeViolations(
  page: import('@playwright/test').Page,
  context: string,
): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze();
  const unexpected = results.violations.filter(
    (v) => !AXE_ALLOWLIST.some((a) => a.id === v.id),
  );
  expect(
    unexpected.map((v) => ({
      id: v.id,
      impact: v.impact,
      description: v.description,
      nodes: v.nodes.map((n) => n.html),
    })),
    `axe violations on ${context}`,
  ).toEqual([]);
}

function axeOnlyOnDesktop(): void {
  test.skip(
    test.info().project.name !== 'desktop',
    'axe runs on desktop only to keep runtime sane',
  );
}

test('axe: homepage in Arabic has no WCAG 2.2 AA violations', async ({ page, consoleErrors }) => {
  axeOnlyOnDesktop();
  await mockApi(page);
  await gotoHome(page, 'ar');
  await expectNoAxeViolations(page, 'homepage (ar)');
  expectNoConsoleErrors(consoleErrors);
});

test('axe: homepage in English has no WCAG 2.2 AA violations', async ({ page, consoleErrors }) => {
  axeOnlyOnDesktop();
  await mockApi(page);
  await gotoHome(page, 'en');
  await expectNoAxeViolations(page, 'homepage (en)');
  expectNoConsoleErrors(consoleErrors);
});

test('axe: legal #privacy page has no WCAG 2.2 AA violations', async ({ page, consoleErrors }) => {
  axeOnlyOnDesktop();
  await mockApi(page);
  await page.goto('/#privacy');
  await expect(page.getByRole('heading', { name: 'الخصوصية' })).toBeVisible();
  await expectNoAxeViolations(page, 'legal #privacy');
  expectNoConsoleErrors(consoleErrors);
});

test('axe: note detail has no WCAG 2.2 AA violations', async ({ page, consoleErrors }) => {
  axeOnlyOnDesktop();
  await mockApi(page);
  await gotoHome(page, 'ar');
  await page.locator('button[data-post-slug]').first().click();
  await expect(page.getByRole('heading', { name: MOCK_NOTES[0].title })).toBeVisible();
  await expectNoAxeViolations(page, 'note detail');
  expectNoConsoleErrors(consoleErrors);
});

// NOTE (2026-12-11, verified): this test currently FAILS on the shipped
// build, through no fault of the test. The mocked POST returns 200 with
// {reference: 'LN-4F8K2Q'}, but the app still shows the 'failed' alert and
// never renders .enquiry-success. Root cause in apps/marketing/src/App.tsx
// submitEnquiry: after `await fetchJson(...)` it calls
// `e.currentTarget.reset()` — but currentTarget is null after the await
// (standard DOM/React behaviour), so reset() throws TypeError, the catch
// maps it to error='failed', and the success state is overwritten. The
// shipped dist bundle contains the same `currentTarget.reset()` call
// (React 18.3.1). The test is kept as specified; it goes green once the
// app captures the form element before the await. Same pattern exists in
// submitComment (second `currentTarget.reset()` in dist) — unverified.
test('axe: enquiry success state has no WCAG 2.2 AA violations', async ({ page, consoleErrors }) => {
  axeOnlyOnDesktop();
  await mockApi(page);
  await gotoHome(page, 'ar');
  await fillEnquiry(page);
  await page.locator('form.enquiry-form button.primary').click();
  const success = page.locator('.enquiry-success');
  await expect(success).toBeVisible();
  await expect(success).toContainText(MOCK_REFERENCE);
  await expectNoAxeViolations(page, 'enquiry success');
  expectNoConsoleErrors(consoleErrors);
});

test('axe: enquiry error state (429) has no WCAG 2.2 AA violations', async ({ page, consoleErrors }) => {
  axeOnlyOnDesktop();
  await mockApi(page, { leads: { status: 429 } });
  await gotoHome(page, 'ar');
  await fillEnquiry(page);
  await page.locator('form.enquiry-form button.primary').click();
  const alert = page.locator('form.enquiry-form [role="alert"]');
  await expect(alert).toBeVisible();
  await expect(alert).toContainText('01154684553');
  await expectNoAxeViolations(page, 'enquiry error (429)');
  // Console allowlist (one entry, verified benign): Chromium itself logs
  // any non-2xx fetch response as "Failed to load resource: ... 429".
  // That log is the intentionally-mocked 429 response, not an app defect
  // — the app handles the 429 correctly and shows the ratelimited alert.
  expectNoConsoleErrors(consoleErrors, [
    /Failed to load resource: the server responded with a status of 429/,
  ]);
});

// --- Keyboard spot checks (all projects) ------------------------------------

test('keyboard: Tab from a fresh load focuses the skip link first', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  await page.keyboard.press('Tab');
  await expect(page.locator('a.skip')).toBeFocused();
  expectNoConsoleErrors(consoleErrors);
});

test('keyboard: Tab-walk of the first 5 stops lands on visible elements', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus'), `Tab stop ${i + 1} should be a visible element`).toBeVisible();
  }
  expectNoConsoleErrors(consoleErrors);
});

test('keyboard: no element has tabindex > 0 on the homepage', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  const positiveTabindex = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[tabindex]'))
      .filter((el) => Number(el.getAttribute('tabindex')) > 0)
      .map((el) => el.outerHTML.slice(0, 120)),
  );
  expect(positiveTabindex, 'elements with tabindex > 0').toEqual([]);
  expectNoConsoleErrors(consoleErrors);
});
