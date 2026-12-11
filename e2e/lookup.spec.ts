// Status lookup — e2e/lookup.spec.ts
//
// form.lookup-form below the enquiry form: every status value, every error
// state, the client-side format error (no fetch), reference upper-casing,
// and an English pass. All API traffic mocked (e2e/mocks.ts).
// See ~/workspace/lenu/site-upgrade/E2E_PLAN.md §5 (Status lookup row).
import {
  CORRECT_WHATSAPP_NUMBER,
  WHATSAPP_URL,
  WRONG_WHATSAPP_NUMBER,
  expectNoConsoleErrors,
  fillLookup,
  gotoHome,
  test,
  expect,
} from './helpers';
import { mockApi } from './mocks';

/**
 * Allowlist for the mocked-error tests only: Chromium logs each failed
 * fetch as "Failed to load resource: ..." — the browser reporting the
 * mocked 404/429/abort/timeout response, not an app defect. The allowlist
 * stays empty everywhere else (same pattern as e2e/notes.spec.ts).
 */
const FAILED_RESOURCE = [/Failed to load resource/];

const AR = {
  button: 'شوف حالة طلبك',
  checking: 'بنشوف حالة طلبك…',
  status: {
    new: 'وصلنا طلبك',
    qualified: 'بنتواصل معاك',
    proposal: 'بعتنا لك الديمو',
    won: 'تم الاتفاق',
    lost: 'مغلق — لم يتم الاتفاق',
  } as Record<string, string>,
  notfound: 'مفيش طلب مطابق للمرجع ورقم الموبايل دول — اتأكد من البيانات، أو كلّمنا على واتساب.',
  failed: 'مقدرناش نجيب الحالة دلوقتي — حاول تاني، أو كلّمنا على واتساب.',
  timeout: 'التحقق خد وقت أطول من اللازم — النت عندك ممكن يكون ضعيف. حاول تاني، أو كلّمنا على واتساب.',
  ratelimited: 'بتدور كتير في وقت قصير — استنى شوية وحاول تاني، أو كلّمنا على واتساب.',
  format: 'رقم الموبايل مش مظبوط — لازم يبقى رقم مصري 11 رقم، زي 01xxxxxxxxx.',
};

const EN = {
  button: 'Check status',
  checking: 'Checking…',
  status: { qualified: 'We are in touch with you' } as Record<string, string>,
};

const form = (page: Parameters<typeof fillLookup>[0]) => page.locator('form.lookup-form');
const result = (page: Parameters<typeof fillLookup>[0]) =>
  page.locator('.enquiry p[role="status"]');
const alert = (page: Parameters<typeof fillLookup>[0]) =>
  page.locator('.enquiry p[role="alert"]');

/** Count GETs to /v1/public/leads/ (the lookup endpoint). */
function countLeadLookups(page: Parameters<typeof fillLookup>[0]): { count: number } {
  const counter = { count: 0 };
  page.on('request', (req) => {
    if (req.method() === 'GET' && req.url().includes('/v1/public/leads/')) counter.count += 1;
  });
  return counter;
}

/** Collect lookup request URLs. */
function captureLookupUrls(page: Parameters<typeof fillLookup>[0]): string[] {
  const urls: string[] = [];
  page.on('request', (req) => {
    if (req.method() === 'GET' && req.url().includes('/v1/public/leads/')) urls.push(req.url());
  });
  return urls;
}

/** Shared error-state assertions: alert copy + WhatsApp hatch. */
async function expectLookupError(
  page: Parameters<typeof fillLookup>[0],
  copy: string,
): Promise<void> {
  const a = alert(page);
  await expect(a).toBeVisible();
  await expect(a).toContainText(copy);
  const link = a.locator('a[href^="https://wa.me/"]');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute('href', WHATSAPP_URL);
  expect(await page.content()).not.toContain(WRONG_WHATSAPP_NUMBER);
  // The lookup form stays mounted so the visitor can retry.
  await expect(form(page)).toBeVisible();
}

test.describe('status lookup', () => {
  test('lookup form renders with reference + phone fields', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const f = form(page);
    await expect(f).toBeVisible();
    const ref = f.locator('input[name="reference"]');
    const phone = f.locator('input[name="phone"]');
    await expect(ref).toBeVisible();
    await expect(phone).toBeVisible();
    await expect(ref).toHaveAttribute('minlength', '9');
    await expect(ref).toHaveAttribute('maxlength', '9');
    await expect(ref).toHaveAttribute('dir', 'ltr');
    await expect(ref).toHaveAttribute('placeholder', 'LN-ABC123');
    await expect(phone).toHaveAttribute('type', 'tel');
    await expect(phone).toHaveAttribute('minlength', '6');
    await expect(phone).toHaveAttribute('maxlength', '20');
    await expect(phone).toHaveAttribute('dir', 'ltr');
    await expect(f.locator('button.secondary')).toHaveText(AR.button);
    expectNoConsoleErrors(consoleErrors);
  });

  for (const [status, copy] of Object.entries(AR.status)) {
    test(`status "${status}" shows its status text`, async ({ page, consoleErrors }) => {
      await mockApi(page, { lookup: { status } });
      await gotoHome(page, 'ar');
      await fillLookup(page, {});
      await form(page).locator('button.secondary').click();
      const r = result(page);
      await expect(r).toBeVisible();
      await expect(r).toHaveText(copy);
      expectNoConsoleErrors(consoleErrors);
    });
  }

  test('status 404 notfound: alert + WhatsApp hatch', async ({ page, consoleErrors }) => {
    await mockApi(page, { lookup: { httpStatus: 404 } });
    await gotoHome(page, 'ar');
    await fillLookup(page, {});
    await form(page).locator('button.secondary').click();
    await expectLookupError(page, AR.notfound);
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('status 429 ratelimited: alert + WhatsApp hatch', async ({ page, consoleErrors }) => {
    await mockApi(page, { lookup: { httpStatus: 429 } });
    await gotoHome(page, 'ar');
    await fillLookup(page, {});
    await form(page).locator('button.secondary').click();
    await expectLookupError(page, AR.ratelimited);
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('status network abort: failed alert + WhatsApp hatch', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page, { lookup: 'abort' });
    await gotoHome(page, 'ar');
    await fillLookup(page, {});
    await form(page).locator('button.secondary').click();
    await expectLookupError(page, AR.failed);
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('status timeout (16 s mock vs 15 s app timeout): checking state then alert', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(90_000);
    await mockApi(page, { lookup: 'timeout' });
    await gotoHome(page, 'ar');
    await fillLookup(page, {});
    const button = form(page).locator('button.secondary');
    await button.click();
    await expect(button).toBeDisabled();
    await expect(button).toHaveText(AR.checking);
    // The app's own timeout fires 15 s after submit — the alert only
    // materialises then, past the default 10 s expect timeout.
    await page.locator('.enquiry p[role="alert"]').waitFor({ state: 'visible', timeout: 30_000 });
    await expectLookupError(page, AR.timeout);
    await expect(button).toBeEnabled();
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('format error: invalid phone shows format error and makes NO fetch', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const counter = countLeadLookups(page);
    // 9-char reference (passes native minLength) + 6-char phone (passes
    // native minLength) that is not a valid Egyptian number.
    await fillLookup(page, { reference: 'LN-4F8K2Q', phone: '123456' });
    await form(page).locator('button.secondary').click();
    const a = alert(page);
    await expect(a).toBeVisible();
    await expect(a).toContainText(AR.format);
    expect(counter.count).toBe(0);
    // The form stays mounted with the input preserved.
    await expect(form(page).locator('input[name="phone"]')).toHaveValue('123456');
    expectNoConsoleErrors(consoleErrors);
  });

  test('reference is uppercased and phone normalised in the request URL', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page, { lookup: { status: 'new' } });
    await gotoHome(page, 'ar');
    const urls = captureLookupUrls(page);
    await fillLookup(page, { reference: 'ln-4f8k2q', phone: '+20 115 468 4553' });
    await form(page).locator('button.secondary').click();
    await expect(result(page)).toBeVisible();
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain('/v1/public/leads/LN-4F8K2Q?phone=01154684553');
    expectNoConsoleErrors(consoleErrors);
  });

  test('status qualified (en): English status text', async ({ page, consoleErrors }) => {
    await mockApi(page, { lookup: { status: 'qualified' } });
    await gotoHome(page, 'en');
    await fillLookup(page, {});
    await expect(form(page).locator('button.secondary')).toHaveText(EN.button);
    await form(page).locator('button.secondary').click();
    const r = result(page);
    await expect(r).toBeVisible();
    await expect(r).toHaveText(EN.status.qualified);
    expectNoConsoleErrors(consoleErrors);
  });

  test('correct WhatsApp number appears in the lookup error text', async ({
    page,
    consoleErrors,
  }) => {
    // The lookup error copy itself has no digits; the hatch link next to it
    // carries the number as a wa.me URL, and the page footer shows it as
    // "+20 115 468 4553" — the wrong number must be absent everywhere.
    await mockApi(page, { lookup: { httpStatus: 404 } });
    await gotoHome(page, 'ar');
    await fillLookup(page, {});
    await form(page).locator('button.secondary').click();
    await expect(alert(page)).toBeVisible();
    await expect(page.locator('body')).toContainText('+20 115 468 4553');
    expect(await page.content()).not.toContain(WRONG_WHATSAPP_NUMBER);
    expect(await page.content()).toContain(CORRECT_WHATSAPP_NUMBER);
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });
});
