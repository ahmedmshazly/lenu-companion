// Enquiry form — e2e/enquiry.spec.ts
//
// Full flow with mocked API: validation, success (+ request-body contract),
// the held focus slice, every error state, retry, and an English pass.
// Servers: API variant on :4173 (mockApi intercepts all /v1/public/**).
// See ~/workspace/lenu/site-upgrade/E2E_PLAN.md §5 (Enquiry row).
import {
  CORRECT_WHATSAPP_NUMBER,
  WHATSAPP_URL,
  WRONG_WHATSAPP_NUMBER,
  expectNoConsoleErrors,
  fillEnquiry,
  gotoHome,
  test,
  expect,
} from './helpers';
import { MOCK_REFERENCE, mockApi } from './mocks';

/**
 * Allowlist for the mocked-error tests only: Chromium logs each failed
 * fetch as "Failed to load resource: ..." — the browser reporting the
 * mocked 429/400/abort/timeout response, not an app defect. The allowlist
 * stays empty everywhere else (same pattern as e2e/notes.spec.ts).
 */
const FAILED_RESOURCE = [/Failed to load resource/];

const AR = {
  send: 'ابعت طلبك — وهنرد عليك على واتساب',
  sending: 'جارٍ الإرسال…',
  nameLabel: 'اسمك',
  phoneLabel: 'رقم موبايلك (واتساب)',
  nameError: 'اكتب اسمك عشان نعرف نرد عليك باسمك.',
  phoneError: 'الرقم ده شكله ناقص — اكتب رقم موبايل مصري 11 رقم، زي 01xxxxxxxxx.',
  successName: 'وصلتنا رسالتك، يا',
  successReply: 'هنرد عليك على واتساب خلال يومي عمل.',
  successRef: 'رقم طلبك:',
  failed:
    'الرسالة ما اتبعتتش — النت عندك ممكن يكون ضعيف. جرّب تاني، أو ابعت لنا على واتساب على طول: 01154684553.',
  timeout:
    'الطلب خد وقت أطول من اللازم وما اتبعتش — النت عندك ممكن يكون ضعيف. جرّب تاني، أو ابعت لنا على واتساب على طول: 01154684553.',
  ratelimited:
    'بعتّ طلبات كتير في وقت قصير — استنى شوية وحاول تاني، أو ابعت لنا على واتساب على طول: 01154684553.',
  invalid: 'البيانات اللي بعتّها ما اتقبلتش — راجع الاسم ورقم الموبايل، وحاول تاني.',
  replyLine: 'أحمد بيرد خلال يومي عمل.',
};

const EN = {
  send: 'Send your enquiry — we’ll reply on WhatsApp',
  sending: 'Sending…',
  nameLabel: 'Your name',
  phoneLabel: 'Your mobile number (WhatsApp)',
  successName: 'Got your message,',
  successReply: 'We will reply on WhatsApp within 2 working days.',
  successRef: 'Your reference number:',
  ratelimited:
    'Too many requests in a short time — wait a little and try again, or message us on WhatsApp right away: 01154684553.',
};

const SECTORS = [
  'clinic',
  'lab',
  'furniture',
  'education',
  'real-estate',
  'automotive',
  'hotel',
  'retail',
  'gym',
  'travel',
  'pharmacy',
  'restaurant',
  'wedding',
  'car-rental',
  'printing',
  'other',
] as const;

const form = (page: Parameters<typeof fillEnquiry>[0]) => page.locator('form.enquiry-form');
const submitButton = (page: Parameters<typeof fillEnquiry>[0]) =>
  form(page).locator('button.primary');

/** Collect POST /v1/public/leads bodies sent during the test. */
function captureLeadBodies(
  page: Parameters<typeof fillEnquiry>[0],
): Record<string, unknown>[] {
  const bodies: Record<string, unknown>[] = [];
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes('/v1/public/leads')) {
      try {
        bodies.push(JSON.parse(req.postData() || '{}'));
      } catch {
        bodies.push({ __unparsed: req.postData() });
      }
    }
  });
  return bodies;
}

/** The wrong number must appear nowhere on the page (rendered or inline). */
async function expectNoWrongNumber(page: Parameters<typeof fillEnquiry>[0]): Promise<void> {
  expect(await page.content()).not.toContain(WRONG_WHATSAPP_NUMBER);
}

/** Shared error-state assertions: alert copy, WhatsApp hatch, input kept. */
async function expectErrorState(
  page: Parameters<typeof fillEnquiry>[0],
  copy: string,
): Promise<void> {
  const alert = page.locator('p[role="alert"]');
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(copy);
  const link = alert.locator('a[href^="https://wa.me/"]');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute('href', WHATSAPP_URL);
  await expect(alert).toContainText(CORRECT_WHATSAPP_NUMBER);
  await expectNoWrongNumber(page);
  // Form stays mounted with the input preserved on every error.
  await expect(form(page)).toBeVisible();
  await expect(form(page).locator('input[name="name"]')).toHaveValue('مختبِر تجريبي');
  await expect(form(page).locator('input[name="phone"]')).toHaveValue('01154684553');
}

test.describe('enquiry form', () => {
  test('@smoke enquiry form renders with 4 fields', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const f = form(page);
    await expect(f).toBeVisible();
    await expect(f).toHaveAttribute('noValidate', '');
    await expect(f.locator('input[name="name"]')).toBeVisible();
    await expect(f.locator('input[name="phone"]')).toBeVisible();
    await expect(f.locator('select[name="sector"]')).toBeVisible();
    await expect(f.locator('textarea[name="message"]')).toBeVisible();

    // Labels (Arabic).
    await expect(f.locator('label', { hasText: AR.nameLabel })).toBeVisible();
    await expect(f.locator('label', { hasText: AR.phoneLabel })).toBeVisible();
    // Phone input stays LTR.
    await expect(f.locator('input[name="phone"]')).toHaveAttribute('dir', 'ltr');
    await expect(f.locator('input[name="phone"]')).toHaveAttribute('type', 'tel');
    // Message has no validation: no required attribute.
    await expect(f.locator('textarea[name="message"]')).not.toHaveAttribute('required', '');
    await expect(f.locator('textarea[name="message"]')).toHaveAttribute('maxlength', '1000');

    // Sector: placeholder option + all 16 sectors.
    const options = f.locator('select[name="sector"] option');
    await expect(options).toHaveCount(17);
    for (const sector of SECTORS) {
      await expect(f.locator(`select[name="sector"] option[value="${sector}"]`)).toHaveCount(1);
    }

    // Submit button + reply line + WhatsApp escape hatch.
    await expect(submitButton(page)).toHaveText(AR.send);
    await expect(f.locator('.enquiry-reply')).toContainText(AR.replyLine);
    const hatch = f.locator('.enquiry-whatsapp a[href^="https://wa.me/"]');
    await expect(hatch).toHaveCount(1);
    await expect(hatch).toHaveAttribute('href', expect.stringContaining(WHATSAPP_URL));
    await expect(hatch).toContainText('+20 115 468 4553');
    expectNoConsoleErrors(consoleErrors);
  });

  test('name shorter than 2 chars errors on blur and clears on change', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const f = form(page);
    const name = f.locator('input[name="name"]');
    await name.fill('A');
    await name.press('Tab'); // blur
    const error = page.locator('#enquiry-name-error');
    await expect(error).toBeVisible();
    await expect(error).toHaveText(AR.nameError);
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    // Error clears on change.
    await name.fill('مختبِر تجريبي');
    await expect(error).toHaveCount(0);
    await expect(name).not.toHaveAttribute('aria-invalid', 'true');
    expectNoConsoleErrors(consoleErrors);
  });

  test('invalid phone errors on blur', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const f = form(page);
    const phone = f.locator('input[name="phone"]');
    await phone.fill('12345678901');
    await phone.press('Tab'); // blur
    const error = page.locator('#enquiry-phone-error');
    await expect(error).toBeVisible();
    await expect(error).toHaveText(AR.phoneError);
    await expect(phone).toHaveAttribute('aria-invalid', 'true');
    // Error clears on change.
    await phone.fill('01154684553');
    await expect(error).toHaveCount(0);
    expectNoConsoleErrors(consoleErrors);
  });

  test('Arabic-Indic digits are a valid phone on blur', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const f = form(page);
    const phone = f.locator('input[name="phone"]');
    await phone.fill('٠١١٥٤٦٨٤٥٥٣');
    await phone.press('Tab'); // blur
    await expect(page.locator('#enquiry-phone-error')).toHaveCount(0);
    await expect(phone).not.toHaveAttribute('aria-invalid', 'true');
    expectNoConsoleErrors(consoleErrors);
  });

  test('invalid name blocks submit (no request is sent)', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const bodies = captureLeadBodies(page);
    const f = form(page);
    await f.locator('input[name="name"]').fill('A');
    await f.locator('input[name="phone"]').fill('01154684553');
    await submitButton(page).click();
    await expect(page.locator('#enquiry-name-error')).toBeVisible();
    await expect(page.locator('div.enquiry-success')).toHaveCount(0);
    expect(bodies).toEqual([]);
    expectNoConsoleErrors(consoleErrors);
  });

  test('success (ar): form unmounts, reference shown, request body contract', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const bodies = captureLeadBodies(page);
    await fillEnquiry(page, {
      name: 'مختبِر تجريبي',
      phone: '+20 115 468 4553',
      sector: 'clinic',
      message: '',
    });
    await submitButton(page).click();

    // Request body contract first (the POST goes out before the UI
    // settles): normalised phone, Arabic sector label, empty message
    // padded to the system note, website honeypot empty.
    await expect.poll(() => bodies.length, { timeout: 10_000 }).toBe(1);
    expect(bodies[0]).toEqual({
      name: 'مختبِر تجريبي',
      business: 'عيادة',
      phone: '01154684553',
      sector: 'clinic',
      message: 'طلب من الموقع — بدون تفاصيل إضافية.',
      website: '',
    });

    const success = page.locator('div.enquiry-success[role="status"]');
    await expect(success).toBeVisible();
    await expect(success).toContainText(`${AR.successName} مختبِر تجريبي.`);
    await expect(success).toContainText(AR.successReply);
    const ref = success.locator('.enquiry-success-ref strong');
    await expect(ref).toHaveText(MOCK_REFERENCE);
    await expect(ref).toHaveAttribute('dir', 'ltr');
    expect(MOCK_REFERENCE).toMatch(/^LN-[A-Z2-9]{6}$/);
    // WhatsApp link on the success panel.
    const link = success.locator('a[href^="https://wa.me/"]');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', WHATSAPP_URL);
    // Form unmounts on success only.
    await expect(form(page)).toHaveCount(0);
    await expectNoWrongNumber(page);
    expectNoConsoleErrors(consoleErrors);
  });

  test('short message (<10 chars) is sent verbatim with the system note appended', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const bodies = captureLeadBodies(page);
    await fillEnquiry(page, { message: 'قصير' });
    await submitButton(page).click();
    await expect.poll(() => bodies.length, { timeout: 10_000 }).toBe(1);
    expect(bodies[0]?.message).toBe('قصير — طلب من الموقع.');
    await expect(page.locator('div.enquiry-success')).toBeVisible();
    expectNoConsoleErrors(consoleErrors);
  });

  test('long message (≥10 chars) is sent verbatim', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const bodies = captureLeadBodies(page);
    await fillEnquiry(page, { message: 'عايز نظام مخزون لصيدليتي في سوهاج.' });
    await submitButton(page).click();
    await expect.poll(() => bodies.length, { timeout: 10_000 }).toBe(1);
    expect(bodies[0]?.message).toBe('عايز نظام مخزون لصيدليتي في سوهاج.');
    await expect(page.locator('div.enquiry-success')).toBeVisible();
    expectNoConsoleErrors(consoleErrors);
  });

  test('Arabic-Indic phone is normalised to 01154684553 in the request', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const bodies = captureLeadBodies(page);
    await fillEnquiry(page, { phone: '٠١١٥٤٦٨٤٥٥٣' });
    await submitButton(page).click();
    await expect.poll(() => bodies.length, { timeout: 10_000 }).toBe(1);
    expect(bodies[0]?.phone).toBe('01154684553');
    await expect(page.locator('div.enquiry-success')).toBeVisible();
    expectNoConsoleErrors(consoleErrors);
  });

  test('unpicked sector is sent as other with business غير محدد', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page);
    await gotoHome(page, 'ar');
    const bodies = captureLeadBodies(page);
    await fillEnquiry(page, {}); // no sector picked
    await submitButton(page).click();
    await expect.poll(() => bodies.length, { timeout: 10_000 }).toBe(1);
    expect(bodies[0]?.sector).toBe('other');
    expect(bodies[0]?.business).toBe('غير محدد');
    await expect(page.locator('div.enquiry-success')).toBeVisible();
    expectNoConsoleErrors(consoleErrors);
  });

  test('FOCUS: success panel receives focus (held slice — expected to fail)', async ({
    page,
    consoleErrors,
  }) => {
    // Held slice held-enquiry-focus (commit 115377b) is NOT in this build:
    // the success panel has no tabIndex and focus stays on <body>.
    // This test is written exactly as specified and is EXPECTED TO FAIL
    // until that slice lands — do not weaken it.
    await mockApi(page);
    await gotoHome(page, 'ar');
    await fillEnquiry(page, {});
    await submitButton(page).click();
    const success = page.locator('div.enquiry-success[role="status"]');
    await expect(success).toBeVisible();
    const focus = await page.evaluate(() => {
      const panel = document.querySelector('.enquiry-success');
      return {
        activeIsPanel: document.activeElement === panel,
        activeTag: document.activeElement?.tagName ?? null,
        tabIndex: panel?.getAttribute('tabindex'),
      };
    });
    // Soft assertions so one run reports BOTH halves of the contract.
    expect.soft(focus.activeIsPanel, `activeElement is <${focus.activeTag}>`).toBe(true);
    expect.soft(focus.tabIndex, 'success panel tabIndex').toBe('-1');
    expectNoConsoleErrors(consoleErrors);
  });

  test('error 429 ratelimited: alert + WhatsApp hatch, input preserved', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page, { leads: { status: 429 } });
    await gotoHome(page, 'ar');
    await fillEnquiry(page, {});
    await submitButton(page).click();
    await expectErrorState(page, AR.ratelimited);
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('error 400 invalid: alert copy, input preserved, WhatsApp link present', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page, { leads: { status: 400 } });
    await gotoHome(page, 'ar');
    await fillEnquiry(page, {});
    await submitButton(page).click();
    const alert = page.locator('p[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(AR.invalid);
    // Correction (2026-12-11): the app renders a WhatsApp link in ALL
    // four enquiry error alerts, including invalid (App.tsx renders
    // <a href={whatsapp}> in each) — the earlier "no link" claim was
    // wrong (a testability-map error, not an app defect).
    await expect(alert.locator(`a[href="${WHATSAPP_URL}"]`)).toHaveCount(1);
    await expectNoWrongNumber(page);
    await expect(form(page)).toBeVisible();
    await expect(form(page).locator('input[name="name"]')).toHaveValue('مختبِر تجريبي');
    await expect(form(page).locator('input[name="phone"]')).toHaveValue('01154684553');
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('error network abort: failed alert + WhatsApp hatch, input preserved', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page, { leads: 'abort' });
    await gotoHome(page, 'ar');
    await fillEnquiry(page, {});
    await submitButton(page).click();
    await expectErrorState(page, AR.failed);
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('error timeout (21 s mock vs 20 s app timeout): sending state then alert', async ({
    page,
    consoleErrors,
  }) => {
    test.setTimeout(90_000);
    await mockApi(page, { leads: 'timeout' });
    await gotoHome(page, 'ar');
    await fillEnquiry(page, {});
    await submitButton(page).click();
    // While sending: button disabled with the sending label.
    await expect(submitButton(page)).toBeDisabled();
    await expect(submitButton(page)).toHaveText(AR.sending);
    // The app's own timeout fires 20 s after submit — the alert only
    // materialises then, past the default 10 s expect timeout.
    await page.locator('p[role="alert"]').waitFor({ state: 'visible', timeout: 30_000 });
    await expectErrorState(page, AR.timeout);
    await expect(submitButton(page)).toBeEnabled();
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('retry: 429 once, then success with default mocks', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page, { leads: { status: 429 } });
    await gotoHome(page, 'ar');
    await fillEnquiry(page, {});
    await submitButton(page).click();
    await expect(page.locator('p[role="alert"]')).toContainText(AR.ratelimited);
    // Input kept; re-install the success mock and resubmit.
    await expect(form(page).locator('input[name="name"]')).toHaveValue('مختبِر تجريبي');
    await page.unroute('**/v1/public/**');
    await mockApi(page);
    await submitButton(page).click();
    const success = page.locator('div.enquiry-success[role="status"]');
    await expect(success).toBeVisible();
    await expect(success.locator('.enquiry-success-ref strong')).toHaveText(MOCK_REFERENCE);
    await expect(form(page)).toHaveCount(0);
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('success (en): English copy on the success panel', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page);
    await gotoHome(page, 'en');
    const bodies = captureLeadBodies(page);
    await fillEnquiry(page, { name: 'Test User', phone: '01154684553' });
    await submitButton(page).click();
    await expect.poll(() => bodies.length, { timeout: 10_000 }).toBe(1);
    expect(bodies[0]?.phone).toBe('01154684553');
    const success = page.locator('div.enquiry-success[role="status"]');
    await expect(success).toBeVisible();
    await expect(success).toContainText(`${EN.successName} Test User.`);
    await expect(success).toContainText(EN.successReply);
    await expect(success.locator('.enquiry-success-ref')).toContainText(EN.successRef);
    await expect(success.locator('.enquiry-success-ref strong')).toHaveText(MOCK_REFERENCE);
    await expect(form(page)).toHaveCount(0);
    expectNoConsoleErrors(consoleErrors);
  });

  test('error 429 (en): English ratelimited copy + WhatsApp hatch', async ({
    page,
    consoleErrors,
  }) => {
    await mockApi(page, { leads: { status: 429 } });
    await gotoHome(page, 'en');
    await fillEnquiry(page, { name: 'Test User', phone: '01154684553' });
    await submitButton(page).click();
    const alert = page.locator('p[role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(EN.ratelimited);
    const link = alert.locator('a[href^="https://wa.me/"]');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', WHATSAPP_URL);
    await expectNoWrongNumber(page);
    await expect(form(page)).toBeVisible();
    await expect(form(page).locator('input[name="name"]')).toHaveValue('Test User');
    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });
});
