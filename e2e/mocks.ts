// API mocks for the Lenu marketing-site E2E suite.
//
// The live API is NEVER called by the suite. Every /v1/public/** request is
// intercepted in the browser and fulfilled from these fixtures, so the suite
// also works against Firebase preview channels (where the API's CORS
// allowlist would otherwise reject the origin).
//
// Response shapes verified against apps/marketing/src/App.tsx:
//   POST /v1/public/leads            -> { reference: 'LN-XXXXXX' }
//   GET  /v1/public/leads/:ref?phone -> { status: 'new' | 'qualified' | 'proposal' | 'won' | 'lost' }
//   GET  /v1/public/posts            -> { items: Post[] }
//   GET  /v1/public/posts/:slug      -> { post: Post, comments?: Comment[] }
//   POST /v1/public/posts/:slug/comments -> 2xx (body ignored by the app)
//
// All fixture data is synthetic test data only. The reference LN-4F8K2Q and
// the phone 01154684553 are invented; no real person, enquiry or comment.
import type { Page, Route } from '@playwright/test';

export const MOCK_REFERENCE = 'LN-4F8K2Q';
export const MOCK_PHONE = '01154684553';
export const CORRECT_WHATSAPP_NUMBER = '01154684553';
export const WRONG_WHATSAPP_NUMBER = '01554684553';
export const WHATSAPP_URL = 'https://wa.me/201154684553';

export const MOCK_NOTES = [
  {
    id: 'e2e-note-1',
    slug: 'e2e-first-note',
    title: 'ملاحظة تجريبية: أول خطوة قبل ما تطلب نظام',
    body: 'هذه ملاحظة تجريبية من اختبارات E2E فقط، وليست محتوى منشور حقيقي. نشرح فيها خطوة واحدة عملية: اكتب المشكلة في سطر واحد قبل ما تطلب أي نظام، لأن وضوح المشكلة هو نصف الحل.',
    lang: 'ar',
    publishedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'e2e-note-2',
    slug: 'e2e-second-note',
    title: 'ملاحظة تجريبية: لماذا نبدأ بديمو شغال',
    body: 'هذه ملاحظة تجريبية ثانية من اختبارات E2E فقط. الديمو الشغال يختصر الكلام: بدل ما نشرح النظام، نوريك نسخة شغالة على نشاط زي نشاطك، وتشوف بنفسك إذا كان يناسبك قبل أي اتفاق.',
    lang: 'ar',
    publishedAt: '2026-12-05T10:00:00.000Z',
  },
];

export const MOCK_COMMENTS = [
  {
    id: 'e2e-comment-1',
    authorName: 'مختبِر تجريبي',
    authorBusiness: 'نشاط تجريبي',
    body: 'تعليق تجريبي من اختبارات E2E فقط.',
    createdAt: '2026-12-02T10:00:00.000Z',
  },
];

export type LeadsBehaviour =
  | 'success'
  | { status: number }
  | 'timeout'
  | 'abort';
export type LookupBehaviour =
  | { status: string }
  | { httpStatus: number }
  | 'timeout'
  | 'abort';
export type PostsBehaviour = 'empty' | 'list' | 'error' | 'abort';
export type PostDetailBehaviour = 'detail' | 'detail-no-comments' | 'error';
export type CommentsBehaviour = 'success' | { status: number } | 'timeout' | 'abort';

export interface ApiMockOptions {
  leads?: LeadsBehaviour;
  lookup?: LookupBehaviour;
  posts?: PostsBehaviour;
  postDetail?: PostDetailBehaviour;
  comments?: CommentsBehaviour;
}

/**
 * Install a single dispatcher route for all /v1/public/** traffic.
 * Defaults are the happy path; pass overrides per test for error branches.
 * The 'timeout' behaviours delay the fulfilment past the app's own
 * AbortController timeout (enquiry 20 s, lookup/comment 15 s), so the app
 * surfaces its timeout state; the late fulfil is swallowed.
 */
export async function mockApi(page: Page, opts: ApiMockOptions = {}): Promise<void> {
  const leads = opts.leads ?? 'success';
  const lookup = opts.lookup ?? { status: 'new' };
  const posts = opts.posts ?? 'list';
  const postDetail = opts.postDetail ?? 'detail';
  const comments = opts.comments ?? 'success';

  await page.route('**/v1/public/**', async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    const fulfillJson = (status: number, body: unknown) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });

    // POST /v1/public/leads — enquiry submit
    if (method === 'POST' && path === '/v1/public/leads') {
      if (leads === 'abort') return route.abort();
      if (leads === 'timeout') {
        await new Promise((r) => setTimeout(r, 21_000));
        return fulfillJson(200, { reference: MOCK_REFERENCE }).catch(() => {});
      }
      if (typeof leads === 'object') {
        return fulfillJson(leads.status, { error: 'mocked error' });
      }
      return fulfillJson(200, { reference: MOCK_REFERENCE });
    }

    // GET /v1/public/leads/:reference?phone= — status lookup
    if (method === 'GET' && path.startsWith('/v1/public/leads/')) {
      if (lookup === 'abort') return route.abort();
      if (lookup === 'timeout') {
        await new Promise((r) => setTimeout(r, 16_000));
        return fulfillJson(200, { status: 'new' }).catch(() => {});
      }
      if ('httpStatus' in lookup) {
        return fulfillJson(lookup.httpStatus, { error: 'mocked error' });
      }
      return fulfillJson(200, { status: lookup.status });
    }

    // POST /v1/public/posts/:slug/comments — comment submit
    if (method === 'POST' && path.endsWith('/comments')) {
      if (comments === 'abort') return route.abort();
      if (comments === 'timeout') {
        await new Promise((r) => setTimeout(r, 16_000));
        return fulfillJson(200, {}).catch(() => {});
      }
      if (typeof comments === 'object') {
        return fulfillJson(comments.status, { error: 'mocked error' });
      }
      return fulfillJson(200, {});
    }

    // GET /v1/public/posts/:slug — note detail
    if (method === 'GET' && /^\/v1\/public\/posts\/[^/]+$/.test(path)) {
      if (postDetail === 'error') {
        return fulfillJson(500, { error: 'mocked error' });
      }
      const slug = path.split('/').pop();
      const post = MOCK_NOTES.find((n) => n.slug === slug) ?? MOCK_NOTES[0];
      return fulfillJson(200, {
        post,
        comments: postDetail === 'detail-no-comments' ? [] : MOCK_COMMENTS,
      });
    }

    // GET /v1/public/posts — notes list
    if (method === 'GET' && path === '/v1/public/posts') {
      if (posts === 'abort') return route.abort();
      if (posts === 'error') return fulfillJson(500, { error: 'mocked error' });
      if (posts === 'empty') return fulfillJson(200, { items: [] });
      return fulfillJson(200, { items: MOCK_NOTES });
    }

    // Anything else under /v1/public: let it through (should not happen).
    return route.continue();
  });
}
