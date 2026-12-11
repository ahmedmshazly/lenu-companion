// Lenu marketing-site E2E — performance suite (E2E_PLAN.md §5, "Performance").
//
// Bundle budgets measured from the built apps/marketing/dist: JS gzip
// <= 150 KB, CSS gzip <= 50 KB. Measured values are console.log'd so every
// run records them. Homepage domContentLoaded < 2000 ms on localhost is a
// soft assertion: a failure reports the measured number in the message and
// the budget is NOT raised silently. Cache-Control immutable is asserted
// ONLY against a non-localhost origin (E2E_BASE_URL set to an https URL);
// localhost vite preview sends no such header, so that test skips locally
// — including when the manual-server workaround sets E2E_BASE_URL to a
// localhost URL (2026-12-11: the skip used to check only whether
// E2E_BASE_URL was set, so workaround runs failed this test 3× per run).
// The header itself is curl-verified live on lenu.me after every deploy
// instead. Finally, the two heavy
// files that existed in public/ but were cut from the film (hello-human.mp4,
// film-poster.png) were removed from public/brand/ in the 2026-12-11
// dead-weight refinement slice (272KB, unreferenced; originals preserved at
// brand/motion/) and must not be referenced by the served homepage HTML.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { gzipSync } from 'node:zlib';
import { test, expect, expectNoConsoleErrors } from './helpers';
import { mockApi } from './mocks';

const DIST_DIR = path.resolve('apps/marketing/dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');
const PUBLIC_BRAND_DIR = path.resolve('apps/marketing/public/brand');

const JS_GZIP_BUDGET_BYTES = 150 * 1024;
const CSS_GZIP_BUDGET_BYTES = 50 * 1024;
const DCL_BUDGET_MS = 2000;

// The homepage pulls Google Fonts; in this VM that CDN is unreachable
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

function gzipSizes(dir: string, ext: string): { file: string; bytes: number }[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(ext))
    .map((f) => ({ file: f, bytes: gzipSync(fs.readFileSync(path.join(dir, f))).length }))
    .sort((a, b) => b.bytes - a.bytes);
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

test('perf: JS bundle gzip is within the 150 KB budget', async ({ consoleErrors }) => {
  const files = gzipSizes(ASSETS_DIR, '.js');
  expect(files.length).toBeGreaterThan(0);
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  for (const f of files) console.log(`perf: JS ${f.file} gzip ${formatKb(f.bytes)}`);
  console.log(`perf: JS total gzip ${formatKb(total)} (budget ${formatKb(JS_GZIP_BUDGET_BYTES)})`);
  expect(total, `JS gzip total ${formatKb(total)} exceeds budget ${formatKb(JS_GZIP_BUDGET_BYTES)}`).toBeLessThanOrEqual(
    JS_GZIP_BUDGET_BYTES,
  );
  expectNoConsoleErrors(consoleErrors);
});

test('perf: CSS bundle gzip is within the 50 KB budget', async ({ consoleErrors }) => {
  const files = gzipSizes(ASSETS_DIR, '.css');
  expect(files.length).toBeGreaterThan(0);
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  for (const f of files) console.log(`perf: CSS ${f.file} gzip ${formatKb(f.bytes)}`);
  console.log(`perf: CSS total gzip ${formatKb(total)} (budget ${formatKb(CSS_GZIP_BUDGET_BYTES)})`);
  expect(total, `CSS gzip total ${formatKb(total)} exceeds budget ${formatKb(CSS_GZIP_BUDGET_BYTES)}`).toBeLessThanOrEqual(
    CSS_GZIP_BUDGET_BYTES,
  );
  expectNoConsoleErrors(consoleErrors);
});

test('perf: homepage domContentLoaded is under 2000 ms on localhost', async ({ page, consoleErrors }) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page.locator('main#main')).toBeVisible();
  const dcl = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    return nav.domContentLoadedEventEnd;
  });
  console.log(`perf: homepage domContentLoadedEventEnd ${dcl} ms (budget ${DCL_BUDGET_MS} ms)`);
  expect(
    dcl,
    `homepage domContentLoadedEventEnd measured ${dcl} ms, over the ${DCL_BUDGET_MS} ms budget — recorded, not re-budgeted`,
  ).toBeLessThan(DCL_BUDGET_MS);
  expectNoConsoleErrors(consoleErrors);
});

test('perf: Cache-Control immutable on /assets/* (https origin only)', async ({ page, consoleErrors }) => {
  // Localhost-aware skip: the manual-server workaround sets E2E_BASE_URL to
  // a localhost URL, and vite preview on localhost sends no Cache-Control
  // header at all — asserting there fails 3× per run (once per project)
  // for a header the local server can never send. The header is asserted
  // only against a real (non-localhost) origin, and curl-verified live.
  const baseUrl = process.env.E2E_BASE_URL ?? '';
  let isLocalhost = false;
  try {
    const host = new URL(baseUrl).hostname;
    isLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  } catch {
    isLocalhost = false;
  }
  test.skip(
    !baseUrl || isLocalhost,
    'localhost vite preview sends no Cache-Control header; only asserted against a non-localhost origin (E2E_BASE_URL)',
  );
  const js = fs.readdirSync(ASSETS_DIR).find((f) => f.endsWith('.js'));
  expect(js, 'a built JS asset must exist').toBeTruthy();
  const response = await page.request.get(`/assets/${js}`);
  expect(response.status()).toBe(200);
  const cacheControl = response.headers()['cache-control'] ?? '';
  console.log(`perf: /assets/${js} cache-control: ${cacheControl}`);
  expect(cacheControl).toContain('max-age=31536000');
  expect(cacheControl).toContain('immutable');
  expectNoConsoleErrors(consoleErrors);
});

test('perf: unreferenced heavy assets are not referenced by the homepage', async ({ page, consoleErrors }) => {
  // The cut film files were removed from public/ in the 2026-12-11
  // dead-weight refinement slice and must stay gone.
  for (const file of ['hello-human.mp4', 'film-poster.png']) {
    expect(
      fs.existsSync(path.join(PUBLIC_BRAND_DIR, file)),
      `${file} is present in public/brand/ — the cut film files must stay removed`,
    ).toBe(false);
  }
  const response = await page.request.get('/');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html, 'homepage HTML must not reference hello-human.mp4').not.toContain('hello-human.mp4');
  expect(html, 'homepage HTML must not reference film-poster.png').not.toContain('film-poster.png');
  expectNoConsoleErrors(consoleErrors);
});
