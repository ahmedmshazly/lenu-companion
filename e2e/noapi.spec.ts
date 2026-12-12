// No-API variant — e2e/noapi.spec.ts
//
// The build with VITE_API_URL unset (served on :4174): the enquiry form
// shows its honest no-API card and the lookup shows its no-API state.
// No fetch to /v1/public/leads is attempted in either branch.
// The notes section shows its unavailable state in this variant
// (nothing to load) — never an eternal loading line.
import {
  NOAPI_BASE,
  WHATSAPP_URL,
  WRONG_WHATSAPP_NUMBER,
  expectNoConsoleErrors,
  fillEnquiry,
  fillLookup,
  test,
  expect,
} from './helpers';

async function gotoNoApi(page: Parameters<typeof fillEnquiry>[0]): Promise<void> {
  await page.goto(NOAPI_BASE + '/?lang=ar');
  await expect(page.locator('main#main')).toBeVisible();
}

/** Count POSTs to /v1/public/leads — must stay 0 in the no-API variant. */
function countLeadPosts(page: Parameters<typeof fillEnquiry>[0]): { count: number } {
  const counter = { count: 0 };
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes('/v1/public/leads')) counter.count += 1;
  });
  return counter;
}

/** Count GETs to /v1/public/leads/ — must stay 0 in the no-API variant. */
function countLeadLookups(page: Parameters<typeof fillEnquiry>[0]): { count: number } {
  const counter = { count: 0 };
  page.on('request', (req) => {
    if (req.method() === 'GET' && req.url().includes('/v1/public/leads/')) counter.count += 1;
  });
  return counter;
}

test.describe('no-API variant', () => {
  test('enquiry submit shows the no-API card, form replaced, no fetch', async ({
    page,
    consoleErrors,
  }) => {
    await gotoNoApi(page);
    const posts = countLeadPosts(page);
    await fillEnquiry(page, {});
    await page.locator('form.enquiry-form button.primary').click();

    const card = page.locator('div.enquiry-noapi[role="alert"]');
    await expect(card).toBeVisible();
    await expect(card).toContainText('الفورم مش شغالة دلوقتي — ابعت لنا على واتساب على طول، وقولنا عايز إيه.');
    const link = card.locator('a[href^="https://wa.me/"]');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', expect.stringContaining(WHATSAPP_URL));
    await expect(link).toContainText('+20 115 468 4553');
    // The form is replaced, not kept.
    await expect(page.locator('form.enquiry-form')).toHaveCount(0);
    // No fetch was attempted.
    expect(posts.count).toBe(0);
    expect(await page.content()).not.toContain(WRONG_WHATSAPP_NUMBER);
    expectNoConsoleErrors(consoleErrors);
  });

  test('lookup submit shows the no-API alert, no fetch', async ({
    page,
    consoleErrors,
  }) => {
    await gotoNoApi(page);
    const lookups = countLeadLookups(page);
    await fillLookup(page, {});
    await page.locator('form.lookup-form button.secondary').click();

    const alert = page.locator('.enquiry p[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(
      'متابعة الحالة مش شغالة دلوقتي — ابعت لنا على واتساب على طول، وقولنا رقم المرجع.',
    );
    const link = alert.locator('a[href^="https://wa.me/"]');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', WHATSAPP_URL);
    // No fetch was attempted.
    expect(lookups.count).toBe(0);
    // The lookup form stays mounted so the visitor can retry later.
    await expect(page.locator('form.lookup-form')).toBeVisible();
    expect(await page.content()).not.toContain(WRONG_WHATSAPP_NUMBER);
    expectNoConsoleErrors(consoleErrors);
  });

  test('notes show unavailable, not eternal loading', async ({ page, consoleErrors }) => {
    await gotoNoApi(page);
    const notes = page.locator('section#notes');
    await expect(notes.locator('.notes-state[role="alert"]')).toContainText(
      'الملاحظات مش متاحة دلوقتي — كلّمنا واتساب.',
    );
    await expect(notes).not.toContainText('جارٍ تحميل الملاحظات…');
    await expect(notes.locator('a[href^="https://wa.me/"]')).toHaveCount(1);
    expectNoConsoleErrors(consoleErrors);
  });
});
