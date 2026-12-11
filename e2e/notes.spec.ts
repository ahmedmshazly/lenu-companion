// Notes + comments — e2e/notes.spec.ts
// Covers E2E_PLAN.md §5 "Notes + comments": list states (loading / empty /
// unavailable / loaded), note detail open/close with focus restoration,
// comments rendering + submit (success, 429/400/failed, input preserved),
// and the double-submit in-flight guard.
//
// All API traffic is mocked (e2e/mocks.ts); the live API is never called.
// Default language is Arabic; one detail test runs in English.
import { test, expect, gotoHome, expectNoConsoleErrors } from './helpers';
import { mockApi, MOCK_NOTES } from './mocks';

const FIRST_SLUG = MOCK_NOTES[0].slug;
const FIRST_TITLE = MOCK_NOTES[0].title;

/**
 * Allowlist for the mocked-error tests only: Chromium logs each failed
 * fetch as "Failed to load resource: ..." — the browser reporting the
 * mocked 500/429/400/abort response, not an app defect. The allowlist
 * stays empty everywhere else.
 */
const FAILED_RESOURCE = [/Failed to load resource/];

/** Open the first mocked note's detail view and wait for its <h1>. */
async function openFirstNote(page: import('@playwright/test').Page) {
  await page.locator(`button[data-post-slug="${FIRST_SLUG}"]`).click();
  const h1 = page.locator('main.legal h1');
  await expect(h1).toHaveText(FIRST_TITLE);
  return h1;
}

test.describe('notes list', () => {
  test('loads with mocked notes @smoke', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);

    const list = page.locator('.post-list');
    await expect(list).toBeVisible();
    const articles = list.locator('article');
    await expect(articles).toHaveCount(2);

    // First note: title, body truncated to 160 chars + …, date, Read button.
    const first = articles.first();
    await expect(first.locator('h3')).toHaveText(FIRST_TITLE);
    const bodyText = await first.locator('p').first().innerText();
    expect(bodyText.endsWith('…')).toBe(true);
    expect(bodyText.length).toBeLessThanOrEqual(161);
    const time = first.locator('p.post-date > time');
    await expect(time).toHaveAttribute('dateTime', MOCK_NOTES[0].publishedAt);
    await expect(time).toBeVisible();
    const readBtn = first.locator(`button[data-post-slug="${FIRST_SLUG}"]`);
    await expect(readBtn).toBeVisible();
    await expect(readBtn).toContainText('اقرأ');

    // Second note is present too.
    await expect(articles.nth(1).locator('h3')).toHaveText(MOCK_NOTES[1].title);

    expectNoConsoleErrors(consoleErrors);
  });

  test('shows the loading state while the list is in flight', async ({ page, consoleErrors }) => {
    await mockApi(page);
    // A later-registered route wins over mockApi's dispatcher: delay only
    // the list fetch so the loading state is observable.
    await page.route('**/v1/public/posts', async (route) => {
      await new Promise((r) => setTimeout(r, 3000));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: MOCK_NOTES }),
      });
    });
    await gotoHome(page);

    const loading = page.locator('div.notes-state[role="status"]');
    await expect(loading).toContainText('جارٍ تحميل الملاحظات…');
    await expect(page.locator('.eyes-loader')).toBeVisible();
    // …then the list arrives.
    await expect(page.locator('.post-list article')).toHaveCount(2);

    expectNoConsoleErrors(consoleErrors);
  });

  test('empty state: no notes published yet, with a WhatsApp link', async ({ page, consoleErrors }) => {
    await mockApi(page, { posts: 'empty' });
    await gotoHome(page);

    const state = page.locator('section#notes div.notes-state');
    await expect(state).toContainText('لسه مفيش ملاحظات منشورة — أول ملاحظة بتتكتب دلوقتي.');
    await expect(state.locator('a[href^="https://wa.me/"]')).toBeVisible();
    await expect(page.locator('.post-list')).toHaveCount(0);

    expectNoConsoleErrors(consoleErrors);
  });

  test('unavailable state on HTTP 500, with a WhatsApp link', async ({ page, consoleErrors }) => {
    await mockApi(page, { posts: 'error' });
    await gotoHome(page);

    const state = page.locator('div.notes-state[role="alert"]');
    await expect(state).toContainText('الملاحظات مش متاحة دلوقتي — كلّمنا واتساب.');
    await expect(state.locator('a[href^="https://wa.me/"]')).toBeVisible();

    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('unavailable state on network failure (aborted request)', async ({ page, consoleErrors }) => {
    await mockApi(page, { posts: 'abort' });
    await gotoHome(page);

    const state = page.locator('div.notes-state[role="alert"]');
    await expect(state).toContainText('الملاحظات مش متاحة دلوقتي — كلّمنا واتساب.');
    await expect(state.locator('a[href^="https://wa.me/"]')).toBeVisible();

    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });
});

test.describe('note detail', () => {
  test('opens with focus on the h1, sets document.title, back link restores focus', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);

    const h1 = await openFirstNote(page);
    await expect(h1).toBeFocused();
    await expect(page).toHaveTitle(`${FIRST_TITLE} — Lenu`);

    // Full body (not truncated) and the comments section.
    await expect(page.locator('main.legal p.pre')).toContainText(MOCK_NOTES[0].body);
    await expect(page.locator('main.legal h2', { hasText: 'التعليقات' })).toBeVisible();

    // Back link closes the detail and restores focus to the list button.
    await page.locator('main.legal a[href="#notes"]').click();
    await expect(page.locator(`button[data-post-slug="${FIRST_SLUG}"]`)).toBeFocused();
    await expect(page.locator('main.legal')).toHaveCount(0);

    expectNoConsoleErrors(consoleErrors);
  });

  test('detail loading state is shown while the note opens', async ({ page, consoleErrors }) => {
    await mockApi(page);
    // Delay only the detail fetch (later route wins over mockApi).
    await page.route('**/v1/public/posts/e2e-first-note', async (route) => {
      await new Promise((r) => setTimeout(r, 3000));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ post: MOCK_NOTES[0], comments: [] }),
      });
    });
    await gotoHome(page);

    await page.locator(`button[data-post-slug="${FIRST_SLUG}"]`).click();
    await expect(page.locator('div.notes-state[role="status"]')).toContainText('جارٍ فتح الملاحظة…');
    const h1 = page.locator('main.legal h1');
    await expect(h1).toHaveText(FIRST_TITLE);

    expectNoConsoleErrors(consoleErrors);
  });

  test('detail failure shows its own alert and leaves the list visible', async ({ page, consoleErrors }) => {
    await mockApi(page, { postDetail: 'error' });
    await gotoHome(page);

    await page.locator(`button[data-post-slug="${FIRST_SLUG}"]`).click();
    const alert = page.locator('div.notes-state[role="alert"]');
    await expect(alert).toContainText('الملاحظة ما اتفتحتش — النت عندك ممكن يكون ضعيف. جرّب تاني، أو كلّمنا واتساب.');
    await expect(alert.locator('a[href^="https://wa.me/"]')).toBeVisible();
    // The list itself is still there; no detail view opened.
    await expect(page.locator('.post-list article')).toHaveCount(2);
    await expect(page.locator('main.legal')).toHaveCount(0);

    expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
  });

  test('detail with no comments shows the empty-comments line', async ({ page, consoleErrors }) => {
    await mockApi(page, { postDetail: 'detail-no-comments' });
    await gotoHome(page);

    await openFirstNote(page);
    await expect(page.locator('main.legal')).toContainText('لسه مفيش تعليقات. اسأل سؤال — هيظهر بعد المراجعة.');
    await expect(page.locator('article.comment')).toHaveCount(0);

    expectNoConsoleErrors(consoleErrors);
  });

  test('detail in English: focus, title, back link', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page, 'en');

    const h1 = await openFirstNote(page);
    await expect(h1).toBeFocused();
    await expect(page).toHaveTitle(`${FIRST_TITLE} — Lenu`);
    await expect(page.locator('main.legal h2', { hasText: 'Comments' })).toBeVisible();

    await page.locator('main.legal a[href="#notes"]').click();
    await expect(page.locator(`button[data-post-slug="${FIRST_SLUG}"]`)).toBeFocused();

    expectNoConsoleErrors(consoleErrors);
  });
});

test.describe('comments', () => {
  test('renders the mocked comment with author and business', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);
    await openFirstNote(page);

    const comment = page.locator('article.comment').first();
    await expect(comment.locator('strong')).toHaveText('مختبِر تجريبي');
    await expect(comment).toContainText('· نشاط تجريبي');
    await expect(comment.locator('p')).toHaveText('تعليق تجريبي من اختبارات E2E فقط.');

    expectNoConsoleErrors(consoleErrors);
  });

  test('submit success replaces the form with the awaiting-review status', async ({ page, consoleErrors }) => {
    await mockApi(page);
    await gotoHome(page);
    await openFirstNote(page);

    const form = page.locator('form.comment-form');
    await expect(form).toBeVisible();
    await expect(form).toContainText('التعليقات بتتراجع قبل ما تظهر. ومش محتاج حساب.');
    await form.locator('input[name="authorName"]').fill('مختبِر تجريبي');
    await form.locator('input[name="authorBusiness"]').fill('نشاط تجريبي');
    await form.locator('textarea[name="body"]').fill('تعليق تجريبي من اختبارات E2E.');
    await form.locator('button.primary').click();

    await expect(page.locator('p[role="status"]')).toHaveText('شكرًا — تعليقك مستني المراجعة، وهيظهر بعد ما نوافق عليه.');
    await expect(form).toHaveCount(0);

    expectNoConsoleErrors(consoleErrors);
  });

  const errorCases = [
    {
      name: 'rate limited (429)',
      overrides: { comments: { status: 429 } } as const,
      text: 'بعتّ تعليقات كتير في وقت قصير — استنى شوية وحاول تاني، أو ابعت لنا على واتساب على طول.',
    },
    {
      name: 'invalid (400)',
      overrides: { comments: { status: 400 } } as const,
      text: 'التعليق ما اتقبلش — راجع الاسم والتعليق، وحاول تاني.',
    },
    {
      name: 'failed (network abort)',
      overrides: { comments: 'abort' } as const,
      text: 'التعليق ما اتبعتش — النت عندك ممكن يكون ضعيف. جرّب تاني، أو ابعت لنا على واتساب.',
    },
  ] as const;

  for (const { name, overrides, text } of errorCases) {
    test(`submit error ${name}: alert + WhatsApp link, input preserved`, async ({ page, consoleErrors }) => {
      await mockApi(page, overrides);
      await gotoHome(page);
      await openFirstNote(page);

      const form = page.locator('form.comment-form');
      await form.locator('input[name="authorName"]').fill('مختبِر تجريبي');
      await form.locator('input[name="authorBusiness"]').fill('نشاط تجريبي');
      await form.locator('textarea[name="body"]').fill('تعليق تجريبي من اختبارات E2E.');
      await form.locator('button.primary').click();

      const alert = page.locator('p[role="alert"]');
      await expect(alert).toContainText(text);
      await expect(alert.locator('a[href^="https://wa.me/"]')).toBeVisible();
      // The form stays mounted and the input is NEVER reset on failure.
      await expect(form).toBeVisible();
      await expect(form.locator('input[name="authorName"]')).toHaveValue('مختبِر تجريبي');
      await expect(form.locator('input[name="authorBusiness"]')).toHaveValue('نشاط تجريبي');
      await expect(form.locator('textarea[name="body"]')).toHaveValue('تعليق تجريبي من اختبارات E2E.');

      expectNoConsoleErrors(consoleErrors, FAILED_RESOURCE);
    });
  }

  test('double-submit guard: two rapid clicks send only one POST', async ({ page, consoleErrors }) => {
    await mockApi(page);
    const commentPosts: string[] = [];
    page.on('request', (req) => {
      if (req.method() === 'POST' && req.url().includes('/v1/public/posts/') && req.url().endsWith('/comments')) {
        commentPosts.push(req.url());
      }
    });
    await gotoHome(page);
    await openFirstNote(page);

    const form = page.locator('form.comment-form');
    await form.locator('input[name="authorName"]').fill('مختبِر تجريبي');
    await form.locator('textarea[name="body"]').fill('تعليق تجريبي من اختبارات E2E.');
    const submit = form.locator('button.primary');
    // Two clicks dispatched without awaiting between them: the second must
    // be dropped by the in-flight guard (or land on the disabled button).
    // NOTE: timing-sensitive by nature — if this ever flakes, the guard
    // itself still holds (the button disables while sending); the count
    // below is the assertion, not a forced outcome.
    const first = submit.click();
    const second = submit.click({ timeout: 3000 }).catch(() => {});
    await first;
    await second;

    await expect(page.locator('p[role="status"]')).toHaveText('شكرًا — تعليقك مستني المراجعة، وهيظهر بعد ما نوافق عليه.');
    expect(commentPosts).toHaveLength(1);

    expectNoConsoleErrors(consoleErrors);
  });
});
