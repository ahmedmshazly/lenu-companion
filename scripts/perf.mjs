// node scripts/perf.mjs — what a page actually transfers, against the built output.
// Build first, then: npm -w @lenu/demos run preview -- --port 4182
// Budgets are per page and gzipped transfer bytes, not file sizes on disk.
import { chromium } from 'playwright-core';

const base = process.env.BASE || 'http://localhost:4182';
// Measured on the built output, not the dev server: 358K total, of which 282K is
// Arabic webfonts after the trim to two weights of the three families the
// direction uses. The budget holds that with headroom and fails on a regression,
// not on today's numbers.
const budget = { total: 430 * 1024, js: 100 * 1024, css: 16 * 1024, fonts: 320 * 1024, images: 60 * 1024, largest: 120 * 1024 };
const pages = ['/', '/workspace', '/guide', '/demos/clinic-booking', '/demos/restaurant-ordering', '/demos/furniture-catalogue', '/demos/real-estate-lead-crm'];

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
let failures = 0;

for (const path of pages) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const rows = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((r) => ({
      name: r.name.split('/').pop(),
      type: r.initiatorType,
      bytes: r.transferSize || r.encodedBodySize || 0,
    }))
  );
  await ctx.close();

  const sum = (pred) => rows.filter(pred).reduce((n, r) => n + r.bytes, 0);
  const js = sum((r) => r.name.endsWith('.js'));
  const css = sum((r) => r.name.endsWith('.css'));
  const fonts = sum((r) => r.name.endsWith('.woff2'));
  const images = sum((r) => /\.(png|jpg|jpeg|svg|webp|avif)$/.test(r.name));
  const total = rows.reduce((n, r) => n + r.bytes, 0);
  const largest = rows.reduce((m, r) => (r.bytes > m.bytes ? r : m), { name: '-', bytes: 0 });

  const over = [];
  if (total > budget.total) over.push(`total ${Math.round(total / 1024)}K > ${budget.total / 1024}K`);
  if (js > budget.js) over.push(`js ${Math.round(js / 1024)}K > ${budget.js / 1024}K`);
  if (css > budget.css) over.push(`css ${Math.round(css / 1024)}K > ${budget.css / 1024}K`);
  if (fonts > budget.fonts) over.push(`fonts ${Math.round(fonts / 1024)}K > ${budget.fonts / 1024}K`);
  if (images > budget.images) over.push(`images ${Math.round(images / 1024)}K > ${budget.images / 1024}K`);
  if (largest.bytes > budget.largest) over.push(`one file ${Math.round(largest.bytes / 1024)}K (${largest.name}) > ${budget.largest / 1024}K`);

  failures += over.length;
  console.log(
    `${over.length ? 'FAIL' : 'ok  '} ${path.padEnd(30)} total ${String(Math.round(total / 1024)).padStart(3)}K · js ${Math.round(js / 1024)}K · css ${Math.round(css / 1024)}K · fonts ${Math.round(fonts / 1024)}K · img ${Math.round(images / 1024)}K · ${rows.length} requests`
  );
  for (const o of over) console.log('     - ' + o);
}

await browser.close();
console.log(failures ? `\n${failures} budget overrun(s)` : '\nall pages inside the budget');
process.exit(failures ? 1 : 0);
