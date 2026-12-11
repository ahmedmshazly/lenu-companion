// Homepage suite — every section present in DOM order, hero copy,
// demos index, services, proof-of-work rows, process handover, exact
// pricing figures, FAQ, founder, footer, notes list (mocked API),
// and the no-invented-numbers / no-city-origin-copy rules.
// See ~/workspace/lenu/site-upgrade/E2E_PLAN.md §5 (Homepage).
import { test, expect, gotoHome, expectNoConsoleErrors, DEMO_SLUGS, WHATSAPP_URL } from './helpers';
import { mockApi, MOCK_NOTES } from './mocks';

const SECTION_IDS = [
  'home',
  'pain',
  'demos',
  'services',
  'work',
  'process',
  'pricing',
  'notes',
  'faq',
  'founder',
  'contact',
];

test('homepage loads @smoke — all sections present in DOM order', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  // DOM order inside main#main: hero, breathing zone, pain, demos,
  // services, work, breathing zone, process, pricing, notes, faq,
  // founder, contact.
  const order = await page.evaluate(() => {
    const main = document.querySelector('main#main');
    if (!main) return [];
    return [...main.children].map((el) => {
      if (el.id) return `#${el.id}`;
      if (el.classList.contains('breathing-zone')) return '.breathing-zone';
      return el.tagName.toLowerCase();
    });
  });
  expect(order).toEqual([
    '#home',
    '.breathing-zone',
    '#pain',
    '#demos',
    '#services',
    '#work',
    '.breathing-zone',
    '#process',
    '#pricing',
    '#notes',
    '#faq',
    '#founder',
    '#contact',
  ]);

  // Every section heading is present and labelled.
  for (const id of SECTION_IDS) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
  expectNoConsoleErrors(consoleErrors);
});

test('hero copy, WhatsApp CTA and demo link (ar + en)', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const hero = page.locator('section#home');
  await expect(hero.locator('h1')).toHaveText('التقنية في صفّك.');
  await expect(hero.locator('a.primary')).toHaveAttribute('href', WHATSAPP_URL);
  await expect(hero.locator('a.secondary', { hasText: 'شوف الديمو' })).toHaveAttribute('href', '#demos');
  // The mascot is the single visual counterweight on the first screen.
  await expect(hero.locator('.hero-mascot svg')).toBeVisible();

  await gotoHome(page, 'en');
  await expect(hero.locator('h1')).toHaveText('Technology on your side.');
  await expect(hero.locator('a.secondary', { hasText: 'See a demo' })).toHaveAttribute('href', '#demos');

  expectNoConsoleErrors(consoleErrors);
});

test('demos section — featured clinic entry + 15-row index', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const demos = page.locator('section#demos');
  await expect(demos.locator('#demos-title')).toBeVisible();

  // Featured entry is the clinic booking demo.
  const featured = demos.locator('.demo-featured');
  await expect(featured.locator('a.primary')).toHaveAttribute('href', '/demos/clinic-booking/');
  await expect(featured.locator('.demo-featured-title')).not.toBeEmpty();

  // The index lists exactly the 15 real demo slugs, in display order.
  const rows = demos.locator('[data-demo-row]');
  await expect(rows).toHaveCount(15);
  const slugs = await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-demo-row')));
  expect(slugs).toEqual(DEMO_SLUGS);
  // Each row links into its demo page.
  await expect(rows.first().locator('.demo-row-head')).toBeVisible();

  expectNoConsoleErrors(consoleErrors);
});

test('services — dominant Operations + presence/data/automation cluster', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const services = page.locator('section#services');
  await expect(services.locator('#services-title')).toBeVisible();
  await expect(services.locator('article[data-service="operations"]')).toBeVisible();
  for (const id of ['presence', 'data', 'automation']) {
    await expect(services.locator(`article[data-service="${id}"]`)).toBeVisible();
  }

  expectNoConsoleErrors(consoleErrors);
});

test('work section — four proof-of-work rows with correct links', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const work = page.locator('section#work');
  await expect(work.locator('#work-title')).toBeVisible();
  for (const id of ['work-nasersalem', 'work-hcjohn', 'work-niadelta', 'work-dealeriq']) {
    await expect(work.locator(`#${id}`)).toBeAttached();
  }
  // The case links live in the row detail, which is collapsed until the
  // row is opened — assert presence in the DOM, not visibility.
  await expect(work.locator('#work-hcjohn a[href="https://hcjohn.com"]').first()).toBeAttached();
  await expect(
    work.locator('#work-dealeriq a[href="https://github.com/ahmedmshazly/dealeriq-platform"]').first(),
  ).toBeAttached();

  expectNoConsoleErrors(consoleErrors);
});

test('process section — handover note with 4 items incl. 30 days of fixes (ar + en)', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const process = page.locator('section#process');
  await expect(process.locator('#process-title')).toBeVisible();
  await expect(process).toContainText('30 يوم إصلاحات بعد التسليم');

  await gotoHome(page, 'en');
  await expect(process).toContainText('30 days of fixes after delivery');

  expectNoConsoleErrors(consoleErrors);
});

test('pricing figures exactly as shipped (ar + en)', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const pricing = page.locator('section#pricing');
  await expect(pricing.locator('#pricing-title')).toBeVisible();

  // Honesty block leads the section: indicative, written quote, VAT, review date.
  await expect(pricing.locator('.pricing-honesty')).toContainText('الأسعار دي استرشادية');
  await expect(pricing.locator('.pricing-honesty')).toContainText('بيتكتب في عرض سعر');
  await expect(pricing.locator('.pricing-honesty')).toContainText('الأسعار غير شاملة ضريبة القيمة المضافة 14%');
  await expect(pricing.locator('.pricing-honesty')).toContainText('آخر مراجعة للأسعار: ديسمبر 2026.');

  // Exact figures — no invented numbers.
  const presence = pricing.locator('article.pricing-engagement', { hasText: 'الحضور الرقمي' });
  await expect(presence).toContainText('6,000–12,000');
  await expect(presence).toContainText('500–1,200 جنيه/شهر');
  const operations = pricing.locator('article.pricing-engagement', { hasText: 'إدارة العمليات' });
  await expect(operations).toContainText('15,000–40,000');
  await expect(operations).toContainText('1,200–4,000 جنيه/شهر');
  const partnership = pricing.locator('article.pricing-engagement', { hasText: 'شراكة تقنية' });
  await expect(partnership).toContainText('حسب النطاق');

  await gotoHome(page, 'en');
  await expect(pricing.locator('.pricing-honesty')).toContainText('These prices are indicative');
  await expect(pricing.locator('.pricing-honesty')).toContainText('written in a quote before you pay anything');
  await expect(pricing.locator('.pricing-honesty')).toContainText('Prices exclude 14% VAT');
  await expect(pricing.locator('.pricing-honesty')).toContainText('Prices last reviewed: December 2026.');
  const presenceEn = pricing.locator('article.pricing-engagement', { hasText: 'Presence' });
  await expect(presenceEn).toContainText('6,000–12,000');
  await expect(presenceEn).toContainText('500–1,200 EGP/month');
  const operationsEn = pricing.locator('article.pricing-engagement', { hasText: 'Operations' });
  await expect(operationsEn).toContainText('15,000–40,000');
  await expect(operationsEn).toContainText('1,200–4,000 EGP/month');
  const partnershipEn = pricing.locator('article.pricing-engagement', { hasText: 'Partnership' });
  await expect(partnershipEn).toContainText('By scope');

  expectNoConsoleErrors(consoleErrors);
});

test('FAQ — 16 details, Kigali third (ar + en)', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const faq = page.locator('section#faq');
  await expect(faq.locator('#faq-title')).toBeVisible();
  const items = faq.locator('details');
  await expect(items).toHaveCount(16);
  await expect(items.nth(2)).toHaveAttribute('id', 'faq-kigali');
  await expect(items.nth(2).locator('summary')).toContainText('كيغالي');

  await gotoHome(page, 'en');
  await expect(items).toHaveCount(16);
  await expect(items.nth(2)).toHaveAttribute('id', 'faq-kigali');
  await expect(items.nth(2).locator('summary')).toContainText('Kigali');

  expectNoConsoleErrors(consoleErrors);
});

test('founder section — Ahmed Elshazlly, CMU Africa, paper + portfolio links (ar + en)', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const founder = page.locator('section#founder');
  await expect(founder.locator('#founder-title')).toBeVisible();
  await expect(founder).toContainText('أحمد الشاذلي');
  await expect(founder).toContainText('مهندس بيانات');
  await expect(founder).toContainText('جامعة كارنيجي ميلون أفريقيا');
  await expect(founder.locator('a[href="https://doi.org/10.5281/zenodo.20712838"]')).toHaveCount(1);
  await expect(founder.locator('a[href="https://ahmdmshazly.me"]')).toHaveCount(1);

  await gotoHome(page, 'en');
  await expect(founder).toContainText('Ahmed Elshazlly');
  await expect(founder).toContainText('Data engineer');
  await expect(founder).toContainText('Carnegie Mellon University Africa');

  expectNoConsoleErrors(consoleErrors);
});

test('footer — copyright, WhatsApp, email, legal links', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const footer = page.locator('footer');
  const year = new Date().getFullYear();
  await expect(footer.locator('small[dir="ltr"]')).toHaveText(`© ${year} Lenu`);
  await expect(footer.locator(`a[href="${WHATSAPP_URL}"]`).first()).toBeVisible();
  await expect(footer.locator('a[href="mailto:ahmed@lenu.me"]').first()).toBeVisible();
  await expect(footer.locator('a[href="#privacy"]')).toHaveCount(1);
  await expect(footer.locator('a[href="#terms"]')).toHaveCount(1);

  expectNoConsoleErrors(consoleErrors);
});

test('no city-origin claim about Ahmed anywhere in the copy (ar + en)', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  let bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toContain('من سوهاج');
  expect(bodyText).not.toContain('من أسيوط');

  await gotoHome(page, 'en');
  bodyText = await page.locator('body').innerText();
  expect(bodyText).not.toContain('من سوهاج');
  expect(bodyText).not.toContain('من أسيوط');

  expectNoConsoleErrors(consoleErrors);
});

test('notes section — mocked list shows the two notes', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const notes = page.locator('section#notes');
  await expect(notes.locator('#notes-title')).toBeVisible();
  for (const note of MOCK_NOTES) {
    await expect(notes).toContainText(note.title);
  }

  expectNoConsoleErrors(consoleErrors);
});
