# Lenu Companion / v2.0
**Technology on your side. · التقنية في صفّك.**

A complete source repository and commercial launch kit for the chosen Companion identity. This is an independently implemented launch candidate, not an already deployed or security-certified enterprise service.

## Start here
- `START-HERE.html`: local, navigable package gallery; view the brand, play motion with sound, open commercial templates and guides.
- `brand/`: editable SVG masters, PNG exports, social campaign artwork, audiovisual exports, design tokens and brand guide.
- `commercial/`: bilingual proposal/contract/receipt templates, email scripts, discovery questions, customer support, pricing, sales and content plans.
- `apps/marketing`: separate React 18 + TypeScript + Vite bilingual public site.
- `apps/portal`: separate React 18 + TypeScript + Vite client/operations application; Firebase Auth; explicit local synthetic-data demo mode.
- `apps/api`: Express Vercel-compatible server application using Firebase Admin and Firestore; server-side authorization and audited status changes.
- `docs/`: architecture, security, deployment, commercial launch gates, QA, Muse implementation mandate.

## Run locally
Node 22 or 24, npm, an internet connection for dependencies. From this repo root:
```sh
npm install
npm run test
cp apps/portal/.env.example apps/portal/.env.local
cp apps/marketing/.env.example apps/marketing/.env.local
npm run dev:marketing # http://localhost:5173
# in another terminal
npm run dev:portal # http://localhost:5174
```
The portal starts in local-only synthetic demo mode after copying its env example. No Firebase credentials are required for demo mode. It is deliberately disabled in production builds. Do not input real customer data in demo mode. Demo persistence is browser-local and can be cleared through browser site settings.

For a genuine backend, follow `docs/Deployment.md`, copy `apps/api/.env.example` to `.env.local`, configure Firebase and API URL, set `VITE_DEMO_MODE=false`, then run `npm run dev:api`. Configure admin via `apps/api/set-role.mjs`. Build both frontends with `npm run build`. `npm run check` runs tests and builds. After installation commit the generated lockfile and use `npm ci` in CI; this offline environment could not create a verified npm lockfile.

## Deployment intent
`lenu.me` → marketing; `app.lenu.me` → portal; `api.lenu.me` → Express; product previews on deliberate separate `*.lenu.me` names. Three Vercel projects from one repository. Firebase Spark for Firestore/Auth within current quotas. Vercel Hobby is non-commercial only; approval for commercial plan/alternative is mandatory. No DNS, paid account, email, or live site changes have been made.

## Honest scope
Implemented: authenticated access and email verification, role assignment via owner CLI, six record collections, client visibility and tenant checks, status transition guard, transaction audit records, local demo, quote response, print view, basic rate-limited authenticated requests, bilingual marketing and portal UI. Documents are editable browser templates, not certified invoices or signed contracts. Payment processing, real tax integration, live email, complete CRM pagination, richer line-item accounting, contract e-signing, backup/restore automation, production threat modeling, browser/device and Firebase integration tests remain launch gates. See QA. Do not market as production-ready until gates are cleared.

## Ledger rebuild (branch `ledger/rebuild`)

A second implementation of the product, built beside the v2.0 apps rather than on top of them. Nothing in it deploys, spends or sends.

- `packages/ledger`: design tokens, self-hosted Arabic and Latin fonts, integer-piastre money with 14% VAT, dates, and a typeset document sheet with print rules.
- `packages/presets`: the fifteen sector presets and the four business engines behind them — booking, ordering, catalogue, pipeline. Rules are pure functions, so the screens, the routes and the tests share one implementation.
- `apps/documents`: a live document generator (invoice, quote, receipt) that reads the same money engine.
- `apps/demos`: the four pattern screens, one per engine, covering all fifteen presets. `npm run dev:demos` → http://localhost:5182.
- `apps/api/patterns.mjs`: the demo routes for the four patterns, mounted at `/v1/demo`, in memory, no auth, no personal data. Contract and rules: `docs/Demo-API.md`.

Run: `npm install`, then `npm test` (43 tests), `npm run dev:demos`, `npm run dev:documents`, `npm run dev:api`. The visual direction is deliberately not committed: the screens use the token layer plus structure, so a chosen identity can reshape them without touching an engine.

## Persistent animated Companion
The brand character appears throughout the marketing site and client/operations portal. Open it for page-specific bilingual guidance and navigation; close it with Escape, pause its motion, and choose to play the brand film with original sound. Eight standalone silent gesture animations in SVG and GIF are also included. See `docs/Companion-interaction.md`. This is a scripted guide, not an AI chatbot or a staffed live support channel. Edit shared source and run `node scripts/sync-companion.mjs` to propagate it to both apps.
