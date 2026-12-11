// Lenu marketing-site E2E — demos suite (E2E_PLAN.md §5, "Demos").
//
// All 15 real demo slugs load with DEMO-SPECIFIC markers — never just
// HTTP 200, because the marketing SPA fallback returns the homepage HTML
// (200) for ANY slug. Every load test asserts the demo's own <title>, its
// own h1, one more visible marker, and that the marketing homepage hero
// h1 ("التقنية في صفّك.") is ABSENT (verified: no demo file contains that
// string). Demos are never modified; demo pages make no API calls, so no
// mockApi is needed for them (only for the gallery tests, which load the
// homepage first).
//
// Wizards (verified from the demo files themselves):
// - clinic-booking: 6 panels (service -> doctor -> day/time -> details ->
//   confirm -> success); reference format NOUR-<4 digits> (random).
// - lab-booking: 4 panels (branch+analyses -> day/time -> details ->
//   success); reference format LAB-<yyyymm>-<3 digits>. KNOWN QUIRK (demo
//   content, not a test failure): state.tests starts as Set(["cbc"]) —
//   exactly ONE analysis pre-selected (CBC), not all 8. The confirmation
//   therefore lists CBC only, total 120 جنيه. The test asserts the demo's
//   actual behaviour.
import { test, expect, DEMO_SLUGS, gotoHome, expectNoConsoleErrors } from './helpers';
import { mockApi } from './mocks';

const HERO_H1 = 'التقنية في صفّك.';

// The demos load Google Fonts from fonts.googleapis.com / fonts.gstatic.com.
// In this VM that CDN is unreachable (tunnel failure): the failed request
// logs a console error and stalls each page load for seconds. Serve empty
// font CSS locally instead — the pages fall back to system fonts, which is
// exactly their graceful behaviour. This is test-harness hermeticity, not a
// product change, and hides no product defect.
test.beforeEach(async ({ page }) => {
  await page.route('**/fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.route('**/fonts.gstatic.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'font/woff2', body: Buffer.alloc(0) }),
  );
});

type Marker = {
  kind: 'heading' | 'button' | 'text' | 'placeholder';
  name: string | RegExp;
  exact?: boolean;
};

interface DemoMeta {
  title: string;
  heading: RegExp;
  marker: Marker;
}

// Titles copied verbatim from each demo's <title>; headings are the demo's
// own h1; markers are one more stable visible heading/button/placeholder.
const DEMO_META: Record<string, DemoMeta> = {
  'clinic-booking': {
    title: 'عيادة النور لطب الأسنان — نموذج حجز تجريبي من Lenu',
    heading: /عيادة النور لطب الأسنان/,
    marker: { kind: 'button', name: 'احجز موعدك الآن', exact: true },
  },
  'lab-booking': {
    title: 'معمل المثال للتحاليل الطبية — نموذج حجز تجريبي من Lenu',
    heading: /معمل المثال للتحاليل الطبية/,
    // NOTE: the wizard heading "اختر الفرع والتحاليل" lives in the booking
    // view, which is hidden until the "احجز تحليلك" tab is clicked — so it
    // is NOT a load marker. The branches heading is visible on initial load.
    marker: { kind: 'heading', name: /فروع المعمل/ },
  },
  'pharmacy-inventory': {
    title: 'صيدليات النيل التجريبية — مخزون وتوصيل | Lenu',
    heading: /صيدليات النيل التجريبية/,
    marker: { kind: 'heading', name: 'كتالوج الأدوية والمستلزمات' },
  },
  'restaurant-ordering': {
    title: 'مطعم دار الكرم — نموذج تجريبي للطلب أونلاين',
    heading: /دار الكرم/,
    marker: { kind: 'placeholder', name: /دور على صنف/ },
  },
  'hotel-direct-booking': {
    title: 'فندق النيل الذهبي — حجز مباشر (نموذج تجريبي)',
    heading: /فندق النيل الذهبي/,
    marker: { kind: 'button', name: 'دور على غرف' },
  },
  'wedding-hall-booking': {
    title: 'قاعة الياسمين للمناسبات — نموذج حجز تجريبي | Lenu',
    heading: /قاعة الياسمين للمناسبات/,
    marker: { kind: 'heading', name: 'اختر القاعة' },
  },
  'travel-booking': {
    title: 'وكالة النخيل للسياحة والسفر — نموذج حجز رحلات تجريبي | لينو',
    heading: /وكالة النخيل للسياحة والسفر/,
    marker: { kind: 'button', name: 'كل الرحلات' },
  },
  'furniture-catalogue': {
    title: 'كتالوج أثاث سوهاج — نموذج Lenu التجريبي',
    heading: /أثاث بيتك/,
    marker: { kind: 'button', name: 'غرف نوم' },
  },
  'retail-hyper-catalogue': {
    title: 'هايبر ماركت البركة — نموذج تجريبي',
    heading: /هايبر ماركت البركة/,
    marker: { kind: 'button', name: /سلة التسوق/ },
  },
  'gym-membership': {
    title: 'نادي القوة — نموذج عضويات تجريبي | سوهاج',
    heading: /نادي القوة الرياضي/,
    marker: { kind: 'heading', name: 'باقات العضوية' },
  },
  'automotive-inventory': {
    title: 'معرض النيل للسيارات — عرض توضيحي',
    heading: /سيارات مستعملة مختارة بعناية/,
    marker: { kind: 'placeholder', name: /كورولا/ },
  },
  'real-estate-lead-crm': {
    title: 'كمبوند النخيل — سوهاج الجديدة | نموذج Lenu التجريبي',
    heading: /كمبوند النخيل/,
    marker: { kind: 'button', name: 'كل الوحدات' },
  },
  'education-enrolment': {
    title: 'أكاديمية البوصلة — نموذج تسجيل تجريبي | Lenu Demo',
    heading: /أكاديمية البوصلة/,
    marker: { kind: 'button', name: 'إنجليزي', exact: true },
  },
  'printing-advertising': {
    title: 'مطبعة النيل للطباعة والإعلان — نموذج تجريبي | Lenu',
    heading: /مطبعة النيل للطباعة والإعلان/,
    marker: { kind: 'button', name: /اطلب بهذا السعر/ },
  },
  'car-rental-booking': {
    title: 'مكتب النيل لتأجير السيارات — نموذج حجز تجريبي',
    heading: /مكتب النيل لتأجير السيارات/,
    // NOTE: the fleet cards say "احجز الآن". "احجز هذه السيارة" exists
    // only on #calBookBtn inside the display:none calendar overlay, so it
    // is never a visible marker.
    marker: { kind: 'button', name: 'احجز الآن', exact: true },
  },
};

async function assertDemoLoaded(page: import('@playwright/test').Page, slug: string): Promise<void> {
  const meta = DEMO_META[slug];
  await expect(page).toHaveTitle(meta.title);
  await expect(page.getByRole('heading', { name: meta.heading }).first()).toBeVisible();
  const m = meta.marker;
  if (m.kind === 'heading') {
    await expect(page.getByRole('heading', { name: m.name }).first()).toBeVisible();
  } else if (m.kind === 'button') {
    await expect(page.getByRole('button', { name: m.name, exact: m.exact ?? false }).first()).toBeVisible();
  } else if (m.kind === 'text') {
    await expect(page.getByText(m.name).first()).toBeVisible();
  } else {
    await expect(page.getByPlaceholder(m.name).first()).toBeVisible();
  }
  // Negative marker: the SPA fallback would serve the marketing homepage,
  // whose hero h1 is exactly this string. It must not appear on a real demo.
  await expect(page.getByRole('heading', { name: HERO_H1 })).toHaveCount(0);
}

// --- All 15 demos load with real demo content -----------------------------

for (const slug of DEMO_SLUGS) {
  test(slug === 'clinic-booking' ? 'clinic demo loads @smoke' : `${slug} demo loads`, async ({ page, consoleErrors }) => {
    await page.goto(`/demos/${slug}/`);
    await assertDemoLoaded(page, slug);
    expectNoConsoleErrors(consoleErrors);
  });
}

// --- Gallery links ---------------------------------------------------------

test('gallery: expanding the clinic row reveals its demo link and opens the clinic demo', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  const row = page.locator('article[data-demo-row="clinic-booking"]');
  await row.scrollIntoViewIfNeeded();
  const head = row.locator('button.demo-row-head');
  await expect(head).toHaveAttribute('aria-expanded', 'false');
  await expect(head).toHaveAttribute('aria-controls', 'demo-detail-clinic-booking');
  await head.click();
  await expect(head).toHaveAttribute('aria-expanded', 'true');
  const detail = page.locator('#demo-detail-clinic-booking');
  await expect(detail).toBeVisible();
  const link = detail.locator('a.demo-row-open');
  await expect(link).toHaveAttribute('href', '/demos/clinic-booking/');
  await expect(link).toContainText(/افتح النموذج/);
  await Promise.all([
    page.waitForURL('**/demos/clinic-booking/'),
    link.click(),
  ]);
  await assertDemoLoaded(page, 'clinic-booking');
  expectNoConsoleErrors(consoleErrors);
});

test('gallery: featured entry links to the clinic demo', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  const link = page.getByRole('link', { name: 'افتح ديمو العيادة' });
  await link.scrollIntoViewIfNeeded();
  await expect(link).toHaveAttribute('href', '/demos/clinic-booking/');
  await Promise.all([
    page.waitForURL('**/demos/clinic-booking/'),
    link.click(),
  ]);
  await assertDemoLoaded(page, 'clinic-booking');
  expectNoConsoleErrors(consoleErrors);
});

// --- Clinic wizard end to end ----------------------------------------------

test('clinic wizard end to end: booking completes with a NOUR- reference', async ({ page, consoleErrors }) => {
  await page.goto('/demos/clinic-booking/');
  await assertDemoLoaded(page, 'clinic-booking');

  // Step 1: service.
  await page.getByRole('tab', { name: 'احجز موعدك', exact: true }).click();
  await page.locator('#svc-opts .opt').first().click();
  const next1 = page.locator('.step-panel[data-step="1"] [data-next]');
  await expect(next1).toBeEnabled();
  await next1.click();

  // Step 2: doctor.
  await page.locator('#doc-opts .opt').first().click();
  const next2 = page.locator('.step-panel[data-step="2"] [data-next]');
  await expect(next2).toBeEnabled();
  await next2.click();

  // Step 3: day + time (first enabled day, first enabled slot).
  await page.locator('.step-panel[data-step="3"] .day-btn:not([disabled])').first().click();
  await page.locator('.step-panel[data-step="3"] .slot-btn:not([disabled])').first().click();
  const next3 = page.locator('.step-panel[data-step="3"] [data-next]');
  await expect(next3).toBeEnabled();
  await next3.click();

  // Step 4: patient details (synthetic data only).
  await page.locator('#in-name').fill('محمد أحمد علي');
  await page.locator('#in-phone').fill('01154684553');
  await page.locator('.step-panel[data-step="4"] [data-next]').click();

  // Step 5: review + confirm.
  await expect(page.getByRole('heading', { name: 'تأكيد الحجز عبر واتساب' })).toBeVisible();
  await expect(page.locator('#summary-dl')).toContainText('محمد أحمد علي');
  await page.locator('#confirm-btn').click();

  // Step 6: success with a synthetic booking reference, format NOUR-<4 digits>.
  await expect(page.getByRole('heading', { name: 'تم تأكيد حجزك بنجاح' })).toBeVisible();
  await expect(page.locator('#ref-code')).toHaveText(/^NOUR-\d{4}$/);
  expectNoConsoleErrors(consoleErrors);
});

// --- Lab wizard end to end ---------------------------------------------------

test('lab wizard end to end: booking completes with CBC at 120 EGP', async ({ page, consoleErrors }) => {
  await page.goto('/demos/lab-booking/');
  await assertDemoLoaded(page, 'lab-booking');

  await page.getByRole('tab', { name: 'احجز تحليلك', exact: true }).click();

  // Step 1: the demo pre-selects exactly ONE analysis (CBC) — verified in
  // the file (state.tests starts as Set(["cbc"])), not all 8. Record the
  // actual behaviour; the confirmation therefore lists CBC only.
  const selected = page.locator('#testPicker .check-row.selected');
  await expect(selected).toHaveCount(1);
  await expect(selected.first()).toContainText('CBC');
  await page.locator('#toStep2').click();

  // Step 2: day + time (first enabled day, first enabled slot).
  await expect(page.getByRole('heading', { name: 'اختر اليوم والموعد' })).toBeVisible();
  await page.locator('#dayRow .day-btn:not([disabled])').first().click();
  await page.locator('#slotGrid .slot-btn:not([disabled])').first().click();
  await page.locator('#toStep3').click();

  // Step 3: patient details (synthetic data only).
  await page.locator('#patientName').fill('أحمد محمد علي');
  await page.locator('#patientPhone').fill('01154684553');
  await page.locator('#toStep4').click();

  // Step 4: success — reference LAB-<yyyymm>-<3 digits>, CBC + 120 جنيه.
  await expect(page.getByRole('heading', { name: 'تم الحجز بنجاح (تجريبي)' })).toBeVisible();
  await expect(page.locator('#bookingRef')).toHaveText(/^LAB-\d{6}-\d{3}$/);
  await expect(page.locator('#bookingSummary')).toContainText('صورة دم كاملة (CBC)');
  await expect(page.locator('#bookingSummary')).toContainText('120 جنيه');
  expectNoConsoleErrors(consoleErrors);
});

// --- The other 13 demos: primary interaction each ---------------------------

test('pharmacy demo: searching filters the catalogue', async ({ page, consoleErrors }) => {
  await page.goto('/demos/pharmacy-inventory/');
  await assertDemoLoaded(page, 'pharmacy-inventory');
  const cards = page.locator('#productGrid article.prod');
  const before = await cards.count();
  expect(before).toBeGreaterThan(1);
  await page.locator('#searchInput').fill('باراسيتامول');
  const after = await cards.count();
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  await expect(cards.first()).toContainText('باراسيتامول');
  await expect(page.locator('#noResults')).toBeHidden();
  expectNoConsoleErrors(consoleErrors);
});

test('restaurant demo: adding a dish updates the cart count', async ({ page, consoleErrors }) => {
  await page.goto('/demos/restaurant-ordering/');
  await assertDemoLoaded(page, 'restaurant-ordering');
  await expect(page.locator('#cartCount')).toHaveText('0');
  await page.locator('button.add-btn').first().click();
  await expect(page.locator('#cartCount')).toHaveText('1');
  await expect(page.locator('#fabText')).toContainText('السلة: 1 صنف');
  expectNoConsoleErrors(consoleErrors);
});

test('hotel demo: searching by dates then opening room details', async ({ page, consoleErrors }) => {
  await page.goto('/demos/hotel-direct-booking/');
  await assertDemoLoaded(page, 'hotel-direct-booking');
  const inDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const outDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.locator('#checkin').fill(inDate);
  await page.locator('#checkout').fill(outDate);
  await page.getByRole('button', { name: 'دور على غرف' }).click();
  await expect(page.locator('#searchMsg')).toContainText('ليلة');
  await expect(page.locator('#roomsGrid article.room-card').first()).toBeVisible();
  await page.getByRole('button', { name: 'التفاصيل' }).first().click();
  await expect(page.locator('#detailSection')).toBeVisible();
  expectNoConsoleErrors(consoleErrors);
});

test('wedding demo: picking a hall advances the wizard to the date step', async ({ page, consoleErrors }) => {
  await page.goto('/demos/wedding-hall-booking/');
  await assertDemoLoaded(page, 'wedding-hall-booking');
  await page.locator('#wizHalls [data-wiz-hall]').first().click();
  await expect(page.locator('#wizHalls [data-wiz-hall].sel')).toHaveCount(1);
  await page.locator('#toStep2').click();
  const step2 = page.locator('.wstep[data-step="2"]');
  await expect(step2).toBeVisible();
  await expect(step2.getByRole('heading', { name: /اختر التاريخ/ })).toBeVisible();
  expect(await page.locator('#wizDays button').count()).toBeGreaterThan(0);
  expectNoConsoleErrors(consoleErrors);
});

test('travel demo: filtering by domestic trips shrinks the list', async ({ page, consoleErrors }) => {
  await page.goto('/demos/travel-booking/');
  await assertDemoLoaded(page, 'travel-booking');
  const trips = page.locator('#tripGrid .trip');
  const before = await trips.count();
  expect(before).toBeGreaterThan(1);
  await page.locator('button[data-cat="domestic"]').click();
  const after = await trips.count();
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  await expect(page.locator('button[data-cat="domestic"]')).toHaveAttribute('aria-pressed', 'true');
  expectNoConsoleErrors(consoleErrors);
});

test('furniture demo: picking a category filters the catalogue', async ({ page, consoleErrors }) => {
  await page.goto('/demos/furniture-catalogue/');
  await assertDemoLoaded(page, 'furniture-catalogue');
  const items = page.locator('#grid > *');
  const before = await items.count();
  expect(before).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'غرف نوم' }).click();
  const after = await items.count();
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  expectNoConsoleErrors(consoleErrors);
});

test('retail demo: searching filters the products', async ({ page, consoleErrors }) => {
  await page.goto('/demos/retail-hyper-catalogue/');
  await assertDemoLoaded(page, 'retail-hyper-catalogue');
  const cards = page.locator('#grid article.card');
  const before = await cards.count();
  expect(before).toBeGreaterThan(1);
  await page.locator('#search').fill('أرز');
  const after = await cards.count();
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  await expect(cards.first()).toContainText('أرز');
  expectNoConsoleErrors(consoleErrors);
});

test('gym demo: issuing a membership shows a GYM- reference', async ({ page, consoleErrors }) => {
  await page.goto('/demos/gym-membership/');
  await assertDemoLoaded(page, 'gym-membership');
  await expect(page.locator('#waResult')).toBeHidden();
  await page.locator('#inName').fill('أحمد محمد علي');
  await page.locator('#inPhone').fill('01154684553');
  await page.getByRole('button', { name: 'إصدار العضوية' }).click();
  await expect(page.locator('#waResult')).toBeVisible();
  await expect(page.locator('#waText')).toContainText('رقم العضوية');
  await expect(page.locator('#waText')).toContainText(/GYM-2026-\d{4}/);
  expectNoConsoleErrors(consoleErrors);
});

test('automotive demo: searching filters the inventory', async ({ page, consoleErrors }) => {
  await page.goto('/demos/automotive-inventory/');
  await assertDemoLoaded(page, 'automotive-inventory');
  const cars = page.locator('#carGrid .car-card');
  const before = await cars.count();
  expect(before).toBeGreaterThan(1);
  await page.locator('#fSearch').fill('كورولا');
  const after = await cars.count();
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  await expect(cars.first()).toContainText('كورولا');
  expectNoConsoleErrors(consoleErrors);
});

test('real-estate demo: filtering by flats shrinks the units list', async ({ page, consoleErrors }) => {
  await page.goto('/demos/real-estate-lead-crm/');
  await assertDemoLoaded(page, 'real-estate-lead-crm');
  const units = page.locator('#unitGrid .unit');
  const before = await units.count();
  expect(before).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'شقق', exact: true }).click();
  const after = await units.count();
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  expectNoConsoleErrors(consoleErrors);
});

test('education demo: filtering by English shrinks the course list', async ({ page, consoleErrors }) => {
  await page.goto('/demos/education-enrolment/');
  await assertDemoLoaded(page, 'education-enrolment');
  const courses = page.locator('#courseGrid > *');
  const before = await courses.count();
  expect(before).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'إنجليزي', exact: true }).click();
  const after = await courses.count();
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  expectNoConsoleErrors(consoleErrors);
});

test('printing demo: changing the calculator product updates the total', async ({ page, consoleErrors }) => {
  await page.goto('/demos/printing-advertising/');
  await assertDemoLoaded(page, 'printing-advertising');
  const total = page.locator('#calcTotal');
  await expect(total).not.toHaveText('—');
  const before = (await total.textContent()) ?? '';
  expect(before).toMatch(/\d/);
  await page.locator('#calcProduct').selectOption({ index: 1 });
  await expect(total).not.toHaveText(before);
  await expect(total).toHaveText(/\d/);
  expectNoConsoleErrors(consoleErrors);
});

test('car-rental demo: searching filters the fleet', async ({ page, consoleErrors }) => {
  await page.goto('/demos/car-rental-booking/');
  await assertDemoLoaded(page, 'car-rental-booking');
  const cars = page.locator('#fleet article.car');
  const before = await cars.count();
  expect(before).toBeGreaterThan(1);
  await page.locator('#q').fill('إلنترا');
  const after = await cars.count();
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  await expect(cars.first()).toContainText('إلنترا');
  expectNoConsoleErrors(consoleErrors);
});
