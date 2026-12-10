# Accessibility, colour and performance — the product

Four checks, all runnable and all failing loudly. None needs a Firebase
account: they drive a browser against a running server.

```sh
npm run dev:demos          # http://localhost:5182
node scripts/lang.mjs      # every Arabic string has an English entry
node scripts/a11y.mjs      # keyboard and structure
node scripts/screenreader.mjs   # the browser's accessibility tree, both languages
node scripts/colourblind.mjs    # the red/green states under three simulations

npm -w @lenu/demos run build
npm -w @lenu/demos run preview -- --port 4182
node scripts/perf.mjs      # transfer bytes against the built output
```

## Language

Arabic is the source language and English is a translation keyed by the Arabic
string. `scripts/lang.mjs` asserts three things:

- no duplicate keys in the dictionary (a duplicate silently overwrites);
- every Arabic string literal in the app has an English entry, whether it is
  passed to `t()` directly or reached through a lookup table such as the stage
  names or the sector groups;
- no Arabic text sits in JSX outside a `t()` call, where it would print as
  Arabic in the English interface.

Current result: 273 entries, no duplicates, no untranslated Arabic. The toggle
in the bar switches the document's `lang` and `dir` together, so English reads
left to right without a second layout.

## Accessibility

`scripts/a11y.mjs` walks the index and the four pattern screens and asserts:

- one `<main>`, one `<header>`, one `<h1>` per page (the pattern screens carry
  a screen-reader-only `<h1>` naming the sector and the pattern);
- `lang="ar"` and `dir="rtl"` on the document;
- the skip link is the first focusable element and points at `#main`;
- every focusable control has an accessible name (label, `aria-label`, or text);
- heading levels do not skip;
- the first six tab stops each show a visible focus ring.

`scripts/screenreader.mjs` reads the tree the way assistive technology does:
CDP `Accessibility.getFullAXTree` (`page.accessibility` does not exist in this
playwright-core build). Per route, in Arabic and again after switching to
English, it asserts:

- every interactive node (button, link, textbox, combobox, tab, checkbox, radio,
  switch, slider, searchbox, spinbutton) has a non-empty accessible name;
- in English, no control is still named in Arabic — the check that caught the
  lead rows printing a name the translation layer never touched;
- at least one level-1 heading, and no skipped heading level;
- exactly one tab selected when a tablist is present;
- no image without a name.

Current result: 426 controls named in both languages, headings in order, tabs
consistent, across `/`, `/workspace`, `/guide` and the four pattern screens.

Three things were fixed in the token layer so every screen inherits them:

1. `--ink-dim` was `#8b7d6c`, which is 3.5:1 on paper and 2.9:1 on the darkest
   paper — below AA for the small text it was used on. It is now `#6a5d4f`:
   6.3:1 on sheet, 4.7:1 on `--paper-3`, still clearly subordinate to
   `--ink-soft`.
2. Control boundaries used `--rule` (1.5:1 against paper), so a button's edge
   was nearly invisible. Controls now use `--rule-control` (`#9a8b73`, 3.3:1 on
   sheet). Dividers and card edges keep `--rule`, which is not a control.
3. The state green was `#1e5a44`, which a protanope reads almost exactly like
   the vermilion `#ad2b1c` (RGB distance 0.052). It is now `#0f5b66`, a deep
   teal-green: 0.128 from the vermilion under protanopia, still 7.6:1 on sheet
   and 6.8:1 on paper.

Focus rings are `2px solid var(--red)` with a 2px offset: 6.6:1 on sheet and
5.9:1 on paper, so the ring is visible on every surface the screens use.

## Colour blindness

`scripts/colourblind.mjs` applies the Machado 2009 matrices for deuteranopia,
protanopia and tritanopia to the live page, screenshots each simulation, and
compares the two state colours in simulated linear RGB. It also asserts that
every state element carries a word, which is the mitigation that does not
depend on anyone's eyes.

Distance between the red and green state colours, 0 meaning identical:

| Simulation | Before | After |
| --- | --- | --- |
| normal | 0.415 | 0.438 |
| deuteranopia | 0.121 | 0.176 |
| protanopia | 0.052 | 0.128 |
| tritanopia | 0.535 | 0.541 |

Protanopia was the collapse: at 0.052 the two states were a shade apart. The
teal-green fixes the colour half; the words (ممتلئ، متأخر، ملغي، متاح) were
already there and remain the primary signal.

## Performance

Measured on the built output, per page, transfer bytes:

| Page | Total | JS | CSS | Fonts | Requests |
| --- | --- | --- | --- | --- | --- |
| index | 358K | 69K | 7K | 282K | 9 |
| workspace, guide, any pattern screen | 358K | 69K | 7K | 282K | 9 |

Budget in `scripts/perf.mjs`: 430K total, 100K JS, 16K CSS, 320K fonts, 120K
for any single file. The app is 69K of JavaScript for a workspace, a guide and
four business patterns across fifteen sectors.

The weight is still Arabic webfonts: 282K of the 358K. The font set was trimmed
to the direction rather than to what was available:

- kept: Amiri 400 and 700 (the display face), IBM Plex Sans Arabic 400 and 700
  (the working face), JetBrains Mono 300-700 (numerals), each in the Arabic,
  Latin and Latin-extended subsets only;
- dropped: Amiri italic, Alexandria, Instrument Serif, Fraunces, Space Grotesk,
  and the Cyrillic, Greek and Vietnamese subsets of everything kept — 31 font
  files that no screen could ask for;
- the weight scale collapsed to two: `500`, `600` and `650` were normalised to
  `400` and `700` in the stylesheets, so no weight is requested that the
  trimmed set cannot serve.

That took a page from 497K to 358K (−28%) and the CSS from 17K to 7K.
