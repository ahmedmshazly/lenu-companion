/**
 * The screen-reader pass, through the browser's own accessibility tree.
 *
 * playwright-core here has no `page.accessibility`, so this reads the tree the
 * way assistive technology does: CDP `Accessibility.getFullAXTree`. Every
 * assertion below fails loudly with the node it is about, so a regression is a
 * red line in the terminal and not a quiet note in a report.
 *
 *   node scripts/screenreader.mjs [--port 5182] [--shots DIR]
 *
 * The tree is checked twice per route: once in Arabic, once after switching to
 * English, because a translated interface can lose a control's name.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const PORT = arg('port', '5182');
const SHOTS = arg('shots', '');

const ROUTES = [
  ['/', 'the index of sectors'],
  ['/workspace', 'the workspace'],
  ['/guide', 'the guide'],
  ['/demos/clinic-booking', 'a booking screen'],
  ['/demos/restaurant-ordering', 'an ordering screen'],
  ['/demos/furniture-catalogue', 'a catalogue screen'],
  ['/demos/real-estate-lead-crm', 'a pipeline screen'],
];

const INTERACTIVE = new Set([
  'button',
  'link',
  'textbox',
  'combobox',
  'listbox',
  'tab',
  'checkbox',
  'radio',
  'switch',
  'slider',
  'searchbox',
  'spinbutton',
]);

const ARABIC = /[\u0600-\u06FF]/;
const failures = [];
let checked = 0;

async function tree(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  return nodes.filter((n) => !n.ignored);
}

function props(node) {
  const out = {};
  for (const p of node.properties ?? []) out[p.name] = p.value?.value;
  return out;
}

function audit(nodes, route, lang) {
  const where = `${route} [${lang}]`;
  const interactive = nodes.filter((n) => INTERACTIVE.has(n.role?.value));
  checked += interactive.length;

  for (const n of interactive) {
    const name = (n.name?.value ?? '').trim();
    if (!name) failures.push(`${where}: ${n.role.value} with no accessible name (node ${n.nodeId})`);
    if (lang === 'en' && ARABIC.test(name)) failures.push(`${where}: ${n.role.value} still named in Arabic: ${name}`);
  }

  const headings = nodes.filter((n) => n.role?.value === 'heading');
  if (headings.length === 0) failures.push(`${where}: no heading in the accessibility tree`);
  const levels = headings.map((h) => Number(props(h).level ?? 2));
  if (!levels.includes(1)) failures.push(`${where}: no level-1 heading`);
  for (let i = 1; i < levels.length; i += 1) {
    if (levels[i] - levels[i - 1] > 1) failures.push(`${where}: heading level jumps ${levels[i - 1]} to ${levels[i]}`);
  }

  const tabs = nodes.filter((n) => n.role?.value === 'tab');
  if (tabs.length) {
    const selected = tabs.filter((t) => props(t).selected === true);
    if (selected.length !== 1) failures.push(`${where}: ${selected.length} tabs selected, expected exactly one`);
  }

  const images = nodes.filter((n) => n.role?.value === 'image');
  for (const img of images) {
    const name = (img.name?.value ?? '').trim();
    if (!name) failures.push(`${where}: image with no name and no empty-alt marker`);
  }

  return { interactive: interactive.length, headings: headings.length, tabs: tabs.length };
}

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

if (SHOTS) mkdirSync(SHOTS, { recursive: true });

for (const [route, label] of ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}${route}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(600);

  const ar = audit(await tree(page), route, 'ar');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${route.replace(/\W+/g, '-') || 'root'}-ar.png`, fullPage: true });

  await page.click('.dm__lang');
  await page.waitForTimeout(500);
  const en = audit(await tree(page), route, 'en');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${route.replace(/\W+/g, '-') || 'root'}-en.png`, fullPage: true });

  if (errors.length) failures.push(`${route}: page error ${errors[0]}`);
  console.log(
    `${route.padEnd(32)} ${label.padEnd(24)} ar ${String(ar.interactive).padStart(3)} controls, ` +
      `${ar.headings} headings  en ${String(en.interactive).padStart(3)} controls, ${en.headings} headings`
  );
  await ctx.close();
}

await browser.close();

if (failures.length) {
  console.error(`\nscreenreader: ${failures.length} problem(s) over ${checked} controls`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`\nscreenreader: ok — ${checked} controls named in both languages, headings in order, tabs consistent`);
