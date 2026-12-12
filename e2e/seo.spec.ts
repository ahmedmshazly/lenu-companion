// SEO / discoverability suite — title, meta + OG + Twitter tags,
// theme-color, favicon, robots.txt, sitemap.xml, OG image.
// See ~/workspace/lenu/site-upgrade/E2E_PLAN.md §5 (SEO / discoverability).
import { test, expect, gotoHome, expectNoConsoleErrors } from './helpers';
import { mockApi } from './mocks';

test('SEO basics @smoke — title, description, OG and Twitter tags', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  await expect(page).toHaveTitle('Lenu | التقنية في صفّك');

  const meta = async (selector: string) =>
    page.locator(selector).first().getAttribute('content');

  const description = await meta('meta[name="description"]');
  expect(description).toBeTruthy();
  expect(description).toContain('التقنية في صفّك');

  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Lenu | التقنية في صفّك');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://lenu.me/brand/og-mascot.png',
  );
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'ar_EG');
  await expect(page.locator('meta[property="og:locale:alternate"]')).toHaveAttribute('content', 'en_US');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://lenu.me/');

  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    'content',
    'https://lenu.me/brand/og-mascot.png',
  );

  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#29282D');

  expectNoConsoleErrors(consoleErrors);
});

test('favicon + font preloads resolve', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/brand/icon.svg');
  const icon = await page.request.get('/brand/icon.svg');
  expect(icon.status()).toBe(200);

  const preloads = page.locator('link[rel="preload"][as="font"]');
  const count = await preloads.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const href = await preloads.nth(i).getAttribute('href');
    expect(href).toBeTruthy();
    const res = await page.request.get(href!);
    expect(res.status(), `font preload ${href} should resolve`).toBe(200);
  }

  expectNoConsoleErrors(consoleErrors);
});

test('robots.txt allows all and points at the sitemap', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const res = await page.request.get('/robots.txt');
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain('User-agent: *');
  expect(body).toContain('Allow: /');
  expect(body).toContain('Sitemap: https://lenu.me/sitemap.xml');

  expectNoConsoleErrors(consoleErrors);
});

test('sitemap.xml lists exactly one URL — https://lenu.me/', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const res = await page.request.get('/sitemap.xml');
  expect(res.status()).toBe(200);
  const body = await res.text();
  const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toEqual(['https://lenu.me/']);

  expectNoConsoleErrors(consoleErrors);
});

test('OG image returns 200', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');

  const res = await page.request.get('/brand/og-mascot.png');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('image/png');

  expectNoConsoleErrors(consoleErrors);
});

test('document.title follows the language — Arabic default, English on switch, back again', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  await expect(page).toHaveTitle('Lenu | التقنية في صفّك');

  await page.locator('button.ghost').click();
  await expect(page).toHaveTitle('Lenu | Technology on your side');

  await page.locator('button.ghost').click();
  await expect(page).toHaveTitle('Lenu | التقنية في صفّك');

  expectNoConsoleErrors(consoleErrors);
});

test('document.title in English from ?lang=en, and legal close restores it localised', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await page.goto('/?lang=en#privacy');
  await expect(page.locator('main.legal h1')).toHaveText('Privacy');
  await expect(page).toHaveTitle('Privacy — Lenu');

  await page.locator('main.legal a[href="#home"]').click();
  await expect(page).toHaveTitle('Lenu | Technology on your side');

  expectNoConsoleErrors(consoleErrors);
});

test('hreflang alternates present in head and sitemap', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await gotoHome(page, 'ar');
  const cluster: Array<[string, string]> = [
    ['ar', 'https://lenu.me/?lang=ar'],
    ['en', 'https://lenu.me/?lang=en'],
    ['x-default', 'https://lenu.me/'],
  ];
  for (const [lang, href] of cluster) {
    await expect(page.locator(`link[rel="alternate"][hreflang="${lang}"]`)).toHaveAttribute('href', href);
  }
  const res = await page.request.get('/sitemap.xml');
  expect(res.status()).toBe(200);
  const body = await res.text();
  for (const [lang, href] of cluster) {
    expect(body).toContain(`hreflang="${lang}" href="${href}"`);
  }
  expectNoConsoleErrors(consoleErrors);
});

test('canonical is self-referencing per ?lang= version', async ({ page, consoleErrors }) => {
  await mockApi(page);
  const canonical = page.locator('link[rel="canonical"]');
  await page.goto('/');
  await expect(canonical).toHaveCount(1);
  await expect(canonical).toHaveAttribute('href', 'https://lenu.me/');
  await page.goto('/?lang=en');
  await expect(canonical).toHaveAttribute('href', 'https://lenu.me/?lang=en');
  await page.goto('/?lang=ar');
  await expect(canonical).toHaveAttribute('href', 'https://lenu.me/?lang=ar');
  await page.goto('/?lang=fr');
  await expect(canonical).toHaveAttribute('href', 'https://lenu.me/');
  expectNoConsoleErrors(consoleErrors);
});

test('meta/OG localise for ?lang=en, Arabic stays the static default', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await page.goto('/?lang=en');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /technology on your side/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Lenu | Technology on your side');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://lenu.me/?lang=en');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US');
  await expect(page.locator('meta[property="og:locale:alternate"]')).toHaveAttribute('content', 'ar_EG');
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', 'Lenu | Technology on your side');
  await page.goto('/');
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'ar_EG');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://lenu.me/');
  expectNoConsoleErrors(consoleErrors);
});

test('json-ld structured data parses with published facts only', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await page.goto('/');
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(raw ?? '{}');
  expect(data['@context']).toBe('https://schema.org');
  const biz = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'ProfessionalService');
  expect(biz.name).toBe('Lenu');
  expect(biz.telephone).toBe('+201154684553');
  expect(biz.email).toBe('ahmed@lenu.me');
  expect(biz.aggregateRating).toBeUndefined();
  expect(biz.priceRange).toBeUndefined();
  expectNoConsoleErrors(consoleErrors);
});
