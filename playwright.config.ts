import { defineConfig, devices } from '@playwright/test';

/**
 * Lenu marketing-site E2E — see ~/workspace/lenu/site-upgrade/E2E_PLAN.md.
 *
 * Browser: Playwright 1.65.2 pinned to the cached chromium-1255 build
 * (Chrome 159). NOTE: 1.65.2's headless-shell revision is 1259, which is
 * NOT in the cache (only 1228/1255 are), so the default headless launch
 * fails. The config therefore launches the full chromium-1255 binary via
 * executablePath — no download, $0. (If the cache ever changes,
 * @playwright/test@1.61.1 matches chromium-1228 + headless-shell-1228
 * exactly and needs no executablePath.)
 *
 * Targets:
 *  - Default baseURL http://localhost:4173 — vite preview of the API
 *    variant build (apps/marketing/dist, VITE_API_URL=https://api.lenu.me).
 *    All API traffic is intercepted and mocked (e2e/mocks.ts); the live
 *    API is never called.
 *  - No-API variant on http://localhost:4174 (apps/marketing/dist-noapi,
 *    built with VITE_API_URL= empty) — only for the noapi branches.
 *  - Set E2E_BASE_URL to a Firebase preview-channel URL to run the same
 *    suite against a deployed preview instead of localhost.
 */
const CHROMIUM_1255 =
  '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:4173';
const useLocalServers = !process.env.E2E_BASE_URL;
const apiPort = process.env.E2E_PORT || '4173';
const noapiPort = process.env.E2E_NOAPI_PORT || '4174';

// Every run gets its own output + report dir (timestamp + pid): concurrent
// runs (e.g. the 30-minute refinement loop running the suite while E2E
// work runs it) used to share test-results/ and tripped over each other's
// trace artifacts (ENOENT teardown failures). Trace/video are OFF — the
// same shared-dir race also hit trace files on context close, and
// screenshots on failure are enough to diagnose. Ports are overridable
// via E2E_PORT / E2E_NOAPI_PORT for the same reason.
const RUN_ID = `${Date.now()}-${process.pid}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  outputDir: `test-results/run-${RUN_ID}`,
  reporter: [
    ['list'],
    ['html', { outputFolder: `e2e-report/run-${RUN_ID}`, open: 'never' }],
  ],
  use: {
    baseURL,
    launchOptions: { executablePath: CHROMIUM_1255 },
    trace: 'off',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 },
        reducedMotion: 'reduce',
      },
    },
    {
      name: 'tablet',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 768, height: 1024 },
        reducedMotion: 'reduce',
      },
    },
    {
      name: 'phone',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        reducedMotion: 'reduce',
      },
    },
  ],
  webServer: useLocalServers
    ? [
        {
          command: `npm -w @lenu/marketing run preview -- --port ${apiPort} --strictPort`,
          url: `http://localhost:${apiPort}/`,
          reuseExistingServer: true,
          timeout: 120_000,
        },
        {
          command: `node e2e/serve.mjs apps/marketing/dist-noapi ${noapiPort}`,
          url: `http://localhost:${noapiPort}/`,
          reuseExistingServer: true,
          timeout: 120_000,
        },
      ]
    : [],
});
