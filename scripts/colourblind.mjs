/**
 * Do the red and green states survive colour blindness?
 *
 * The screens mark a state with colour and with a word. This measures the colour
 * half: it simulates deuteranopia, protanopia and tritanopia over the real page,
 * screenshots it, and compares the two state colours after the simulation. It
 * also asserts that every state element carries a word, which is the mitigation
 * that does not depend on anyone's eyes.
 *
 *   node scripts/colourblind.mjs [--port 5182] [--shots DIR]
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > -1 ? process.argv[i + 1] : d;
};
const PORT = arg('port', '5182');
const SHOTS = arg('shots', '');

// Machado et al. 2009, severity 1.0, applied as a linear-RGB matrix.
const MATRICES = {
  normal: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  deuteranopia: [0.367, 0.861, -0.228, 0.28, 0.673, 0.047, -0.012, 0.043, 0.969],
  protanopia: [0.152, 1.053, -0.205, 0.115, 0.786, 0.099, -0.004, -0.048, 1.052],
  tritanopia: [1.256, -0.077, -0.179, -0.078, 0.931, 0.148, 0.005, 0.691, 0.304],
};

const PAGES = [
  ['/demos/furniture-catalogue', '.stock__flag, .stock__item.is-low'],
  ['/demos/real-estate-lead-crm', '.leads__stage'],
  ['/workspace', '.need__kind'],
  ['/demos/clinic-booking', '.slot.is-full, .day__free.is-full'],
];

const hex = (c) => {
  const v = c.trim();
  const m = v.startsWith('#')
    ? v.length === 4
      ? [...v.slice(1)].map((ch) => parseInt(ch + ch, 16))
      : [v.slice(1, 3), v.slice(3, 5), v.slice(5, 7)].map((h) => parseInt(h, 16))
    : (v.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
  if (m.length < 3 || m.some((n) => !Number.isFinite(n))) throw new Error(`cannot read a colour from ${v}`);
  return m.map((n) => n / 255);
};
const toLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const simulate = (rgb, m) => {
  const [r, g, b] = rgb.map(toLin);
  const out = [
    m[0] * r + m[1] * g + m[2] * b,
    m[3] * r + m[4] * g + m[5] * b,
    m[6] * r + m[7] * g + m[8] * b,
  ];
  return out.map((v) => Math.max(0, Math.min(1, v)));
};
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const failures = [];
const report = [];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

for (const [route, selector] of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${PORT}${route}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(500);

  // the two colours the screens use for state, read from the live page
  const colours = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    return { red: cs.getPropertyValue('--red').trim(), green: cs.getPropertyValue('--green').trim(), amber: cs.getPropertyValue('--amber').trim() };
  });

  const words = await page.evaluate((sel) => {
    return [...document.querySelectorAll(sel)].map((el) => ({
      text: (el.textContent ?? '').trim(),
      cls: el.className,
    }));
  }, selector);
  const wordless = words.filter((w) => !w.text);
  if (wordless.length) failures.push(`${route}: ${wordless.length} state element(s) with no word: ${wordless[0].cls}`);

  const red = hex(colours.red);
  const green = hex(colours.green);
  const line = [];
  for (const [name, m] of Object.entries(MATRICES)) {
    const d = distance(simulate(red, m), simulate(green, m));
    if (!Number.isFinite(d)) failures.push(`${route}: could not measure the colours (red ${colours.red}, green ${colours.green})`);
    line.push(`${name} ${d.toFixed(3)}`);
    if (name !== 'normal' && d < 0.05) failures.push(`${route}: red and green collapse under ${name} (distance ${d.toFixed(3)})`);
  }
  report.push(`${route.padEnd(34)} ${line.join(' · ')} · ${words.length} state elements, all with words`);

  if (SHOTS) {
    for (const [name, m] of Object.entries(MATRICES)) {
      await page.evaluate(
        ({ matrix, id }) => {
          let svg = document.getElementById('cvd-svg');
          if (!svg) {
            svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.id = 'cvd-svg';
            svg.setAttribute('width', '0');
            svg.setAttribute('height', '0');
            svg.style.position = 'absolute';
            document.body.appendChild(svg);
          }
          svg.innerHTML = `<filter id="${id}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${matrix.join(' ')}" /></filter>`;
          document.documentElement.style.filter = `url(#${id})`;
        },
        { matrix: m, id: 'cvd' }
      );
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${SHOTS}/${route.replace(/\W+/g, '-') || 'root'}-${name}.png`, fullPage: true });
    }
    await page.evaluate(() => {
      document.documentElement.style.filter = '';
    });
  }
  await ctx.close();
}

await browser.close();
console.log(report.join('\n'));
console.log('\ndistance between the red and green state colours after each simulation (0 = identical)');
if (failures.length) {
  console.error(`\ncolourblind: ${failures.length} problem(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('colourblind: ok — every state survives all three simulations and carries a word');
