# Accessibility and performance — the pattern screens

Two checks, both runnable and both failing loudly. Neither needs a Firebase
account: they drive a browser against a running server.

```sh
npm run dev:demos          # http://localhost:5182
node scripts/a11y.mjs      # keyboard and structure

npm -w @lenu/demos run build
npm -w @lenu/demos run preview -- --port 4182
node scripts/perf.mjs      # transfer bytes against the built output
```

## Accessibility

`scripts/a11y.mjs` walks the index and the four pattern screens and asserts:

- one `<main>`, one `<header>`, one `<h1>` per page (the pattern screens carry
  a screen-reader-only `<h1>` naming the sector and the pattern);
- `lang="ar"` and `dir="rtl"` on the document;
- the skip link is the first focusable element and points at `#main`;
- every focusable control has an accessible name (label, `aria-label`, or text);
- heading levels do not skip;
- the first six tab stops each show a visible focus ring.

Current result: all five pages clean.

Two things were fixed to get there, both in the token layer so every screen
inherits them:

1. `--ink-dim` was `#8b7d6c`, which is 3.5:1 on paper and 2.9:1 on the darkest
   paper — below AA for the small text it was used on. It is now `#6a5d4f`:
   6.3:1 on sheet, 4.7:1 on `--paper-3`, still clearly subordinate to
   `--ink-soft`.
2. Control boundaries used `--rule` (1.5:1 against paper), so a button's edge
   was nearly invisible. Controls now use `--rule-control` (`#9a8b73`, 3.3:1 on
   sheet). Dividers and card edges keep `--rule`, which is not a control.

Focus rings are `2px solid var(--red)` with a 2px offset: 6.6:1 on sheet and
5.9:1 on paper, so the ring is visible on every surface the screens use.

Not covered yet: a screen-reader pass with a real AT (VoiceOver or NVDA), and
colour-blind simulation of the red/green state colours. The states are also
carried in words (ممتلئ، متأخر، ملغي), not colour alone, which is the part that
matters most, but it should still be checked with an actual screen reader.

## Performance

Measured on the built output, per page, transfer bytes:

| Page | Total | JS | CSS | Fonts | Requests |
| --- | --- | --- | --- | --- | --- |
| index | 402K | 58K | 15K | 329K | 11 |
| any pattern screen | 485K | 58K | 15K | 411K | 13 |

Budget in `scripts/perf.mjs`: 600K total, 130K JS, 45K CSS, 460K fonts, 130K
for any single file. The app is 58K of JavaScript for four full business
screens, which is the number worth protecting.

The weight is Arabic webfonts: 411K of the 485K.

- `amiri-700` Arabic subset, 98K — the display face, used for headings only.
- IBM Plex Sans Arabic 400/500/600/700, about 250K across Arabic and Latin subsets.
- JetBrains Mono 300-700, 40K.

When the visual direction is chosen, this is the place to trim: one display
weight instead of two, and dropping the 500 weight if the chosen hierarchy can
carry it on 400 and 600. That is a type decision, so it waits for the
direction rather than being spent now.
