import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Slice 13 — discoverability + performance (DESIGN.md §7 slice 13, §2.5,
// §4.1.13, §4.2; RESEARCH_MOTION_ENGINEERING §3.4, §5.2).
// OG/social art, font weight discipline, CSP /demos/** rule order,
// sitemap/robots, 5-item nav mirroring page order, brand film inside
// contact. Static source checks. Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const PUBLIC = join(ROOT, 'apps/marketing/public');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const faqSection = readFileSync(join(SRC, 'components/FaqSection.tsx'), 'utf8');
const founderSection = readFileSync(join(SRC, 'components/FounderSection.tsx'), 'utf8');
const contactSection = readFileSync(join(SRC, 'components/ContactSection.tsx'), 'utf8');
const demosSection = readFileSync(join(SRC, 'components/DemosSection.tsx'), 'utf8');
const servicesSection = readFileSync(join(SRC, 'components/ServicesSection.tsx'), 'utf8');
const workSection = readFileSync(join(SRC, 'components/WorkSection.tsx'), 'utf8');
const pricingSection = readFileSync(join(SRC, 'components/PricingSection.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const navSrc = readFileSync(join(SRC, 'lib/navigation.ts'), 'utf8');
const indexHtml = readFileSync(join(ROOT, 'apps/marketing/index.html'), 'utf8');
const firebase = JSON.parse(readFileSync(join(ROOT, 'firebase.json'), 'utf8'));
const cssFiles = readdirSync(SRC).filter((f) => f.endsWith('.css'));
const css = cssFiles
  .map((f) => readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');
const cssByFile = Object.fromEntries(
  cssFiles.map((f) => [f, readFileSync(join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')]),
);

// --- 1. CSP: the /demos/** rule is LAST in the marketing headers array ---
// (Rule-ordering bug fixed at 289a52e — do not regress it. Firebase applies
// the first matching rule, so the lax demos rule must come after the strict
// **/*.html and ** rules. The /assets/** immutable-cache rule sits between
// **/*.html and ** so it wins for hashed assets under either matching
// semantics, and carries the same strict CSP as **.)

test('CSP /demos/** rule is last in the marketing headers array', () => {
  const marketing = firebase.hosting.find((h) => h.target === 'marketing');
  assert.ok(marketing, 'marketing hosting target not found in firebase.json');
  const sources = marketing.headers.map((r) => r.source);
  assert.deepEqual(sources, ['**/*.html', '/assets/**', '**', '/demos/**'], `marketing header sources out of order: ${sources.join(', ')}`);
  const last = marketing.headers[marketing.headers.length - 1];
  assert.equal(last.source, '/demos/**', 'the last marketing header rule is not /demos/**');
  const lastCsp = last.headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.ok(lastCsp.includes("script-src 'self' 'unsafe-inline'"), 'demos CSP rule is not the lax demos rule');
  // The strict rules before it carry the inline-script hash; the demos rule
  // must not.
  for (const rule of marketing.headers.slice(0, -1)) {
    const csp = rule.headers.find((h) => h.key === 'Content-Security-Policy').value;
    assert.ok(csp.includes('sha256-ShQ28urAzjcyzVSN//vzx7yD9mR61VUUUe/YtMC1XM0='), `strict rule ${rule.source} lost the inline-script hash`);
  }
  assert.ok(!lastCsp.includes('sha256-'), 'demos CSP rule must not carry the inline-script hash');
});

// --- 1b. Performance: hashed /assets/** are cached immutably for a year ---
// (Performance-budget slice, 2026-12-11: the JS bundle was re-downloaded
// every hour — Firebase's default max-age=3600 — because no Cache-Control
// rule covered it. Vite emits content-hashed names into /assets (a new
// hash per build), so a year-long immutable cache is safe: HTML stays
// max-age=0 and always points at the current hash. The rule must mirror
// the ** rule's strict CSP, or the phase-q-r1 hash test fails.)

test('immutable cache for /assets/** (hashed Vite output, one year)', () => {
  const marketing = firebase.hosting.find((h) => h.target === 'marketing');
  assert.ok(marketing, 'marketing hosting target not found in firebase.json');
  const assets = marketing.headers.find((r) => r.source === '/assets/**');
  assert.ok(assets, 'no /assets/** header rule in firebase.json');
  const cc = assets.headers.find((h) => h.key === 'Cache-Control');
  assert.ok(cc, '/assets/** rule carries no Cache-Control');
  assert.equal(cc.value, 'public, max-age=31536000, immutable', '/assets/** Cache-Control is not the one-year immutable value');
  const catchAll = marketing.headers.find((r) => r.source === '**');
  const assetsCsp = assets.headers.find((h) => h.key === 'Content-Security-Policy').value;
  const catchAllCsp = catchAll.headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.equal(assetsCsp, catchAllCsp, '/assets/** CSP must mirror the ** rule exactly');
  const html = marketing.headers.find((r) => r.source === '**/*.html');
  const htmlCc = html.headers.find((h) => h.key === 'Cache-Control').value;
  assert.ok(htmlCc.includes('max-age=0'), 'HTML must stay max-age=0 so new deploys are picked up immediately');
});

// --- 2. OG/social art: original mascot art, correct meta ---

test('OG + Twitter meta point at the original mascot art (1200x630 PNG)', () => {
  const og = 'https://lenu.me/brand/og-mascot.png';
  assert.ok(indexHtml.includes(`<meta property="og:image" content="${og}">`), 'og:image must be the mascot art');
  assert.ok(indexHtml.includes('<meta property="og:image:width" content="1200">'), 'og:image:width must be 1200');
  assert.ok(indexHtml.includes('<meta property="og:image:height" content="630">'), 'og:image:height must be 630');
  assert.ok(indexHtml.includes('<meta property="og:image:type" content="image/png">'), 'og:image:type must be image/png');
  assert.ok(indexHtml.includes('<meta property="og:image:alt"'), 'og:image:alt must be present');
  assert.ok(indexHtml.includes(`<meta name="twitter:image" content="${og}">`), 'twitter:image must be the mascot art');
  assert.ok(indexHtml.includes('<meta name="twitter:image:alt"'), 'twitter:image:alt must be present');
  assert.ok(indexHtml.includes('<meta name="twitter:card" content="summary_large_image">'), 'twitter:card must be summary_large_image');
  assert.ok(indexHtml.includes('<meta property="og:title"'), 'og:title must be present');
  assert.ok(indexHtml.includes('<meta property="og:description"'), 'og:description must be present');
  assert.ok(indexHtml.includes('<meta property="og:locale" content="ar_EG">'), 'og:locale must be ar_EG (Arabic-first)');
  assert.ok(indexHtml.includes('<meta property="og:locale:alternate" content="en_US">'), 'og:locale:alternate must be en_US');
  assert.ok(indexHtml.includes('<meta property="og:url" content="https://lenu.me/">'), 'og:url must be https://lenu.me/');
  assert.ok(!indexHtml.includes('film-poster'), 'the film poster must not be referenced as social art anywhere in index.html');
});

test('OG art files exist: PNG is really 1200x630, SVG source reuses the mascot', () => {
  const pngPath = join(PUBLIC, 'brand/og-mascot.png');
  assert.ok(existsSync(pngPath), 'public/brand/og-mascot.png missing');
  const png = readFileSync(pngPath);
  assert.ok(png.length > 10000 && png.length < 150000, `og-mascot.png size ${png.length} is outside 10–150 KB`);
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'og-mascot.png is not a PNG');
  assert.equal(png.toString('ascii', 12, 16), 'IHDR', 'og-mascot.png has no IHDR chunk');
  assert.equal(png.readUInt32BE(16), 1200, 'og-mascot.png width is not 1200');
  assert.equal(png.readUInt32BE(20), 630, 'og-mascot.png height is not 630');
  const svg = readFileSync(join(PUBLIC, 'brand/og-mascot.svg'), 'utf8');
  assert.ok(svg.includes('viewBox="0 0 1200 630"'), 'og-mascot.svg must be a 1200x630 canvas');
  // Mascot paths verbatim from brand/hero-mascot.svg (antenna fold + visor).
  assert.ok(svg.includes('M48 62V30Q48 20 58 20H91L75 38H67V62Z'), 'og-mascot.svg must reuse the mascot antenna path');
  assert.ok(svg.includes('M87 129Q100 141 113 129'), 'og-mascot.svg must reuse the mascot smile path');
  assert.ok(svg.includes('التقنية'), 'og-mascot.svg must carry the tagline');
  assert.ok(svg.includes('lenu.me'), 'og-mascot.svg must carry lenu.me');
});

// --- 3. Font weight discipline: only real weights, no synthesis ---

test('font discipline: two variable woff2 faces, every used weight real, no faux bold/italic', () => {
  const tokens = cssByFile['tokens.css'];
  const faces = [...tokens.matchAll(/@font-face\{([^}]*)\}/g)].map((m) => m[1]);
  assert.equal(faces.length, 2, `expected exactly 2 @font-face rules, found ${faces.length}`);
  for (const face of faces) {
    assert.ok(face.includes('format("woff2")'), '@font-face must be woff2');
    assert.ok(face.includes('font-weight:400 800'), '@font-face must declare the full variable range 400 800');
    assert.ok(face.includes('font-style:normal'), '@font-face must be normal style only');
    assert.ok(face.includes('font-display:swap'), '@font-face must use font-display:swap');
  }
  assert.ok(tokens.includes('src:url(/fonts/noto-sans.woff2)'), 'Latin face must load /fonts/noto-sans.woff2');
  assert.ok(tokens.includes('src:url(/fonts/noto-sans-arabic.woff2)'), 'Arabic face must load /fonts/noto-sans-arabic.woff2');
  for (const f of ['noto-sans.woff2', 'noto-sans-arabic.woff2']) {
    assert.ok(existsSync(join(PUBLIC, 'fonts', f)), `public/fonts/${f} missing`);
  }
  // Every font-weight used anywhere in the CSS must sit inside the declared
  // variable range, so the browser never synthesises a weight.
  const used = new Set();
  for (const [file, text] of Object.entries(cssByFile)) {
    for (const line of text.split('\n')) {
      if (line.includes('@font-face')) continue;
      for (const m of line.matchAll(/font-weight:\s*(\d+)/g)) used.add(Number(m[1]));
    }
  }
  assert.ok(used.size > 0, 'no font-weight declarations found in the CSS');
  for (const w of used) {
    assert.ok(w >= 400 && w <= 800, `used font-weight ${w} is outside the 400–800 variable range`);
  }
  assert.ok(cssByFile['base.css'].includes('font-synthesis:none'), 'base.css must set font-synthesis:none');
  assert.ok(!/font-style\s*:\s*italic/.test(css), 'no italic anywhere in the CSS (no faux italic)');
  assert.ok(!/font-style\s*:\s*italic/.test(app), 'no italic anywhere in App.tsx');
  assert.ok(!/font-style\s*:\s*oblique/.test(css), 'no oblique anywhere in the CSS');
});

// --- 4. Font preloads: at most 2, both woff2, both crossorigin ---

test('font preloads: exactly the two woff2 files, no more', () => {
  const preloads = [...indexHtml.matchAll(/<link rel="preload"[^>]*>/g)].map((m) => m[0]);
  assert.equal(preloads.length, 2, `expected exactly 2 preloads, found ${preloads.length}`);
  for (const p of preloads) {
    assert.ok(p.includes('as="font"'), `preload is not as="font": ${p}`);
    assert.ok(p.includes('type="font/woff2"'), `preload is not woff2: ${p}`);
    assert.ok(p.includes('crossorigin'), `preload lacks crossorigin: ${p}`);
  }
  assert.ok(preloads.some((p) => p.includes('/fonts/noto-sans-arabic.woff2')), 'Arabic font must be preloaded');
  assert.ok(preloads.some((p) => p.includes('/fonts/noto-sans.woff2')), 'Latin font must be preloaded');
});

// --- 5. Sitemap / robots ---

test('sitemap lists only real routes; robots points at it', () => {
  const sitemap = readFileSync(join(PUBLIC, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('<urlset'), 'sitemap.xml has no urlset');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, ['https://lenu.me/'], `sitemap must list exactly the homepage, found: ${locs.join(', ')}`);
  for (const loc of locs) {
    assert.ok(loc.startsWith('https://lenu.me/'), `sitemap loc has the wrong host: ${loc}`);
    assert.ok(!loc.includes('#'), `sitemap must list pages, not anchors: ${loc}`);
  }
  assert.ok(!locs.some((l) => l.includes('/demos/')), 'sitemap must not list demo URLs (intentional exclusion)');
  assert.ok(sitemap.includes('intentionally NOT listed'), 'sitemap must document why demos are excluded');
  const robots = readFileSync(join(PUBLIC, 'robots.txt'), 'utf8');
  assert.ok(robots.includes('User-agent: *'), 'robots.txt must have a User-agent rule');
  assert.ok(robots.includes('Allow: /'), 'robots.txt must allow crawling');
  assert.ok(robots.includes('Sitemap: https://lenu.me/sitemap.xml'), 'robots.txt must point at the sitemap');
  assert.ok(existsSync(join(ROOT, 'apps/marketing/index.html')), 'homepage entry (index.html) must exist');
});

// --- 5b. Hreflang alternates (2026-12-12 refinement) ---
// The page is bilingual via ?lang= (read pre-paint in index.html), but
// nothing told search engines the ar/en versions exist. The head and the
// sitemap now carry the same three-alternate cluster; x-default is the
// bare homepage (Arabic default).

test('hreflang alternates: ar/en/x-default in head and sitemap, identical cluster', () => {
  const cluster = [
    ['ar', 'https://lenu.me/?lang=ar'],
    ['en', 'https://lenu.me/?lang=en'],
    ['x-default', 'https://lenu.me/'],
  ];
  for (const [lang, href] of cluster) {
    assert.ok(indexHtml.includes(`<link rel="alternate" hreflang="${lang}" href="${href}">`), `index.html missing hreflang ${lang}`);
  }
  const sitemap = readFileSync(join(PUBLIC, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'), 'sitemap missing xhtml namespace');
  for (const [lang, href] of cluster) {
    assert.ok(sitemap.includes(`<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`), `sitemap missing hreflang ${lang}`);
  }
});

// --- 5c. Self-referencing canonical (2026-12-12 refinement) ---
// Hreflang needs each language version to canonicalise to itself. The
// static link is the bare homepage (Arabic default / x-default); the
// pre-paint script repoints it only from an explicit ?lang=ar|en in the
// URL — never from the stored language, which is a visitor preference,
// not the identity of the URL being indexed.

test('canonical: static bare homepage, pre-paint script follows ?lang= only', () => {
  const links = indexHtml.match(/<link rel="canonical"[^>]*>/g) || [];
  assert.deepEqual(links, ['<link rel="canonical" href="https://lenu.me/">'], 'exactly one static canonical, the bare homepage');
  assert.ok(
    indexHtml.includes(`var c=document.querySelector('link[rel="canonical"]');if(c&&(q==='en'||q==='ar'))c.href='https://lenu.me/?lang='+q;`),
    'pre-paint script does not repoint the canonical from ?lang=',
  );
});

// --- 5d. English meta/OG for ?lang=en (2026-12-12 refinement) ---
// The static head is Arabic (default). The explicit English version must
// describe itself in English to rendering crawlers, so the pre-paint
// script swaps description/OG/Twitter/locale/og:url only when
// ?lang=en is in the URL (same identity rule as the canonical).

test('meta: pre-paint script localises description/OG/Twitter for ?lang=en only', () => {
  assert.ok(indexHtml.includes("if(q==='en'){var m=["), 'pre-paint script has no ?lang=en meta swap');
  for (const frag of [
    `'meta[name="description"]','Lenu — technology on your side.`,
    `'meta[property="og:title"]','Lenu | Technology on your side'`,
    `'meta[property="og:url"]','https://lenu.me/?lang=en'`,
    `'meta[property="og:locale"]','en_US'`,
    `'meta[property="og:locale:alternate"]','ar_EG'`,
    `'meta[name="twitter:title"]','Lenu | Technology on your side'`,
  ]) {
    assert.ok(indexHtml.includes(frag), `English meta swap missing ${frag}`);
  }
  // Static (no-JS / Arabic default) head stays Arabic.
  assert.ok(indexHtml.includes('<meta property="og:locale" content="ar_EG">'), 'static og:locale must stay ar_EG');
  assert.ok(indexHtml.includes('<meta property="og:url" content="https://lenu.me/">'), 'static og:url must stay the bare homepage');
});

// --- 5e. JSON-LD structured data (2026-12-12 refinement) ---
// Search engines get a machine-readable identity for the studio. Every
// field must already be published on the page (name, URL, phone, email,
// Sohag/Upper Egypt service area, ar/en) — no ratings, reviews, prices,
// address or opening hours may be invented for the markup.

test('json-ld: valid graph with only published facts', () => {
  const blocks = [...indexHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1, 'exactly one JSON-LD block');
  const data = JSON.parse(blocks[0][1]);
  assert.equal(data['@context'], 'https://schema.org');
  const [site, biz] = data['@graph'];
  assert.equal(site['@type'], 'WebSite');
  assert.equal(site.url, 'https://lenu.me/');
  assert.deepEqual(site.inLanguage, ['ar', 'en']);
  assert.equal(biz['@type'], 'ProfessionalService');
  assert.equal(biz.name, 'Lenu');
  assert.equal(biz.telephone, '+201154684553');
  assert.equal(biz.email, 'ahmed@lenu.me');
  assert.deepEqual(biz.areaServed.map((a) => a.name), ['Sohag', 'Upper Egypt']);
  for (const invented of ['aggregateRating', 'review', 'priceRange', 'address', 'openingHours', 'sameAs']) {
    assert.ok(!(invented in biz), `JSON-LD must not invent ${invented}`);
  }
});

// --- 6. Nav: 5 items (DESIGN §4.2), mirroring page order ---

const EXPECTED_NAV = ['demos', 'services', 'work', 'pricing', 'faq'];

function navArrays() {
  const found = [...copySrc.matchAll(/^\s*nav: \[([^\]]*)\],$/gm)].map((m) =>
    [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]),
  );
  assert.equal(found.length, 2, `expected nav in both languages, found ${found.length}`);
  return found;
}

test('nav is the 5-item DESIGN §4.2 nav, in page order, in both languages', () => {
  const m = navSrc.match(/const sectionIds = \[([^\]]*)\]/);
  assert.ok(m, 'sectionIds array not found');
  const ids = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  assert.deepEqual(ids, EXPECTED_NAV, `sectionIds must be ${EXPECTED_NAV.join(', ')}`);
  const [enNav, arNav] = navArrays();
  assert.deepEqual(enNav, ['Demos', 'Services', 'Work', 'Pricing', 'FAQ'], 'English nav must be the 5 DESIGN §4.2 items');
  assert.deepEqual(arNav, ['النماذج', 'خدماتنا', 'أعمالنا', 'الأسعار', 'الأسئلة'], 'Arabic nav must be the 5 DESIGN §4.2 items');
  for (const dropped of ['process', 'notes', 'founder']) {
    assert.ok(!ids.includes(dropped), `${dropped} must not be a nav item (DESIGN §4.2)`);
  }
  // The nav order mirrors the page order: each section appears later than
  // the previous one in the home view.
  const homeMain = app.indexOf('<main id="main"');
  assert.ok(homeMain > 0, 'home <main> not found');
  // (App.tsx split step 7: the FAQ section lives in FaqSection.tsx now —
  // expand the mount so the order check still sees it in page order.
  // App.tsx split step 9: same for the demos section.
  // App.tsx split step 10: same for the services section.
  // App.tsx split step 11: same for the work section.
  // App.tsx split step 12: same for the pricing section.)
  const home = app.slice(homeMain)
    .replace('<FaqSection c={c} whatsapp={whatsapp} />', faqSection)
    .replace('<DemosSection c={c} lang={lang} openDemo={openDemo} onToggleDemo={toggleDemo} demoListRef={demoListRef} />', demosSection)
    .replace('<ServicesSection c={c} lang={lang} dominantService={dominantService} clusterServices={clusterServices} whatsapp={whatsapp} />', servicesSection)
    .replace('<WorkSection c={c} lang={lang} openCase={openCase} onToggleCase={toggleCase} />', workSection)
    .replace('<PricingSection c={c} lang={lang} />', pricingSection);
  const positions = EXPECTED_NAV.map((id) => {
    const p = home.indexOf(`<section id="${id}"`);
    assert.ok(p > 0, `section #${id} not found in the home view`);
    return p;
  });
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b), 'nav order does not mirror page order');
});

// --- 7. Brand film: CUT (Phase Q R2, DESIGN.md §8.14) ---

test('brand film is cut: no film block, no video, no poster reference', () => {
  // The Phase Q decision is to cut the film entirely: it was demoted to
  // inside contact in slice 13 and still read as a full two-column block
  // with the most generic copy on the page. The files stay in public/
  // (unreferenced, not deleted in this slice) — the source must not
  // reference them. The cut is recorded in a comment in App.tsx, so the
  // copy assertions run on comment-stripped source.
  const stripped = app.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!stripped.includes('brand-film'), 'brand-film markup or class remains in App.tsx');
  assert.ok(!stripped.includes('<video'), 'a video element remains in App.tsx');
  assert.ok(!stripped.includes('film-poster'), 'film poster still referenced in App.tsx');
  assert.ok(!stripped.includes('hello-human'), 'film video still referenced in App.tsx');
  assert.ok(!stripped.includes('وجه قريب لتقنية جادّة.'), 'brand-film Arabic heading remains in App.tsx');
  assert.ok(!stripped.includes('The friendly face of serious engineering.'), 'brand-film English heading remains in App.tsx');
  assert.ok(!stripped.includes('فيلم هوية لينو'), 'brand-film Arabic label remains in App.tsx');
  assert.ok(!stripped.includes('تعرّف على لينو'), 'brand-film Arabic eyebrow remains in App.tsx');
  assert.ok(!css.includes('.brand-film'), 'brand-film rules remain in the marketing CSS');
  // The contact section ends at the enquiry + lookup: nothing after it.
  const homeMain = app.indexOf('<main id="main"');
  // (App.tsx split step 7: the founder section lives in its component
  // now — expand the mount so the position check still sees the section.)
  const home = app.slice(homeMain).replace('<FounderSection c={c} onOpenKigaliFaq={openKigaliFaq} />', founderSection)
    // (App.tsx split step 14: the contact section lives in ContactSection.tsx now —
    // expand the mount so the position check still sees the section.)
    .replace('<ContactSection c={c} lang={lang} whatsapp={whatsapp} whatsappNumber={whatsappNumber} email={email} emailHref={emailHref} link={link} enquiry={enquiry} enquiryErrors={enquiryErrors} enquiryFocus={enquiryFocus} enquiryMascotState={enquiryMascotState} enquirySuccessRef={enquirySuccessRef} lookup={lookup} onEnquiryFocus={handleEnquiryFocus} onEnquiryBlur={handleEnquiryBlur} onBlurEnquiryField={blurEnquiryField} onClearEnquiryFieldError={clearEnquiryFieldError} onSubmitEnquiry={submitEnquiry} onSubmitLookup={submitLookup} />', contactSection);
  const contactStart = home.indexOf('<section id="contact"');
  assert.ok(contactStart > 0, 'contact section not found');
  const contactEnd = home.indexOf('</section>', contactStart);
  assert.ok(contactEnd > contactStart, 'contact section has no closing tag');
  const lookup = home.indexOf('className="lookup-form"');
  assert.ok(lookup > 0 && lookup < contactEnd, 'lookup must still be inside contact');
  const founder = home.indexOf('<section id="founder"');
  assert.ok(founder > 0 && founder < contactStart, 'founder section must still precede contact');
});
