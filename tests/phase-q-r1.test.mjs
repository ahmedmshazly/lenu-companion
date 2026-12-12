import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeEgyptianPhone, isValidEgyptianPhone } from '../apps/marketing/src/lib/phone.ts';
import { ApiError, TIMEOUTS, createInFlightGuard, fetchJson } from '../apps/marketing/src/lib/api.ts';

// Phase Q Rebuild R1 — engineering P0s (REVIEW_Q_PRINCIPAL_ENGINEER.md).
// Behavioural tests: these EXECUTE the extracted lib code (phone
// normalisation, the fetch timeout helper, the submit guard) instead of
// grepping source. The React-state wiring (which flag shows where) cannot
// run without a DOM, so it is covered by the narrow wiring checks at the
// end of this file, labelled as such. Run by `npm test`.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/marketing/src');
const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const enquiryHook = readFileSync(join(SRC, 'lib/useEnquiry.ts'), 'utf8');
const notesHook = readFileSync(join(SRC, 'lib/useNotes.ts'), 'utf8');
const contact = readFileSync(join(SRC, 'components/ContactSection.tsx'), 'utf8');
const notesSection = readFileSync(join(SRC, 'components/NotesSection.tsx'), 'utf8');
const postDetail = readFileSync(join(SRC, 'components/PostDetailView.tsx'), 'utf8');
const copySrc = readFileSync(join(SRC, 'lib/copy.ts'), 'utf8');
const indexHtml = readFileSync(join(ROOT, 'apps/marketing/index.html'), 'utf8');
const componentsCss = readFileSync(join(SRC, 'components.css'), 'utf8');
const firebase = JSON.parse(readFileSync(join(ROOT, 'firebase.json'), 'utf8'));
const vercel = JSON.parse(readFileSync(join(ROOT, 'apps/marketing/vercel.json'), 'utf8'));

// --- 1. Phone normalisation (P0-5): executed, not grepped ---

test('phone: the 01… form passes through unchanged', () => {
  assert.equal(normalizeEgyptianPhone('01154684553'), '01154684553');
  assert.equal(normalizeEgyptianPhone('015 5468 4553'), '01554684553');
  assert.equal(normalizeEgyptianPhone('(011) 546-84553'), '01154684553');
});

test('phone: +20 and 20 spellings normalise to 01…', () => {
  assert.equal(normalizeEgyptianPhone('+201154684553'), '01154684553');
  assert.equal(normalizeEgyptianPhone('+20 115 468 4553'), '01154684553');
  assert.equal(normalizeEgyptianPhone('201154684553'), '01154684553');
});

test('phone: the 0020 prefix normalises to 01…', () => {
  assert.equal(normalizeEgyptianPhone('00201154684553'), '01154684553');
  assert.equal(normalizeEgyptianPhone('0020 115 468 4553'), '01154684553');
});

test('phone: Arabic-Indic digits normalise to 01… in every spelling', () => {
  assert.equal(normalizeEgyptianPhone('٠١١٥٤٦٨٤٥٥٣'), '01154684553');
  assert.equal(normalizeEgyptianPhone('٠١١٥ ٤٦٨ ٤٥٥٣'), '01154684553');
  assert.equal(normalizeEgyptianPhone('+٢٠١١٥٤٦٨٤٥٥٣'), '01154684553');
  assert.equal(normalizeEgyptianPhone('٠٠٢٠١١٥٤٦٨٤٥٥٣'), '01154684553');
});

test('phone: non-mobiles are rejected, and lookup validation can tell format from not-found', () => {
  for (const bad of ['', '123', '0115468455', '011546845530', '021154684553', '0020115468455', 'hello', '01abc4684553']) {
    assert.equal(normalizeEgyptianPhone(bad), null, `${JSON.stringify(bad)} must not normalise`);
    assert.equal(isValidEgyptianPhone(bad), false, `${JSON.stringify(bad)} must not validate`);
  }
  // The lookup's format branch is exactly "normalise returns null".
  assert.equal(isValidEgyptianPhone('٠١١٥٤٦٨٤٥٥٣'), true, 'an Arabic-digit number is a format-valid lookup phone');
  assert.equal(isValidEgyptianPhone('00201154684553'), true, 'a 0020 number is a format-valid lookup phone');
});

// --- 2. fetchJson timeouts + error kinds (P0-2): executed with stubbed fetch ---

function okResponse(body) {
  return { ok: true, status: 200, json: async () => body };
}

test('fetchJson: a never-resolving fetch is aborted at the timeout, as a timeout error', async () => {
  let capturedSignal;
  // Like real fetch: the stub honours the abort signal and rejects with
  // an AbortError when it fires.
  const hanging = (_url, init) => {
    capturedSignal = init.signal;
    return new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        const err = new Error('The operation was aborted.');
        err.name = 'AbortError';
        reject(err);
      });
    });
  };
  await assert.rejects(
    fetchJson('https://api.lenu.me/v1/public/posts', { timeoutMs: 25, fetchImpl: hanging }),
    (err) => err instanceof ApiError && err.kind === 'timeout',
  );
  assert.ok(capturedSignal.aborted, 'the abort signal must fire so the hung request is actually cancelled');
});

test('fetchJson: a slow-but-answering fetch is not timed out', async () => {
  const slow = async () => {
    await new Promise((r) => setTimeout(r, 10));
    return okResponse({ items: [] });
  };
  assert.deepEqual(await fetchJson('https://example.test/', { timeoutMs: 500, fetchImpl: slow }), { items: [] });
});

test('fetchJson: HTTP errors carry their status (the lookup 404 branch depends on it)', async () => {
  const notFound = async () => ({ ok: false, status: 404, json: async () => ({}) });
  await assert.rejects(
    fetchJson('https://example.test/', { timeoutMs: 500, fetchImpl: notFound }),
    (err) => err instanceof ApiError && err.kind === 'http' && err.status === 404,
  );
  const serverError = async () => ({ ok: false, status: 500, json: async () => ({}) });
  await assert.rejects(
    fetchJson('https://example.test/', { timeoutMs: 500, fetchImpl: serverError }),
    (err) => err instanceof ApiError && err.kind === 'http' && err.status === 500,
  );
});

test('fetchJson: a thrown fetch (offline/DNS) is a network error, never a timeout', async () => {
  const failing = async () => { throw new TypeError('fetch failed'); };
  await assert.rejects(
    fetchJson('https://example.test/', { timeoutMs: 500, fetchImpl: failing }),
    (err) => err instanceof ApiError && err.kind === 'network',
  );
});

test('fetchJson: the production timeouts are the recorded values', () => {
  assert.deepEqual({ ...TIMEOUTS }, {
    enquirySubmitMs: 20000,
    commentSubmitMs: 15000,
    lookupMs: 15000,
    postsMs: 10000,
    postDetailMs: 10000,
  });
});

// --- 3. Double-submit guard (P0-3): executed ---

test('in-flight guard: a second submit while one runs is dropped, and a finished submit can be retried', () => {
  const guard = createInFlightGuard();
  assert.equal(guard.tryStart(), true, 'first submit starts');
  assert.equal(guard.tryStart(), false, 'second submit while in flight is dropped');
  assert.equal(guard.tryStart(), false, 'third submit while in flight is dropped');
  guard.finish();
  assert.equal(guard.tryStart(), true, 'after finish the next submit starts again (retry works)');
  guard.finish();
});

// --- 4. Wiring checks (static — the React state itself needs a DOM) ---

function srcFiles(dir) {
  const out = [];
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    if (f.isDirectory()) out.push(...srcFiles(join(dir, f.name)));
    else if (/\.(ts|tsx)$/.test(f.name)) out.push(join(dir, f.name));
  }
  return out;
}

test('wiring: no bare fetch( remains anywhere in the marketing app except the single choke point in lib/api.ts', () => {
  for (const file of srcFiles(SRC)) {
    const src = readFileSync(file, 'utf8').replace(/fetchJson/g, '');
    if (file.endsWith('lib/api.ts')) {
      // The helper is the one place that calls the global fetch (as the
      // fallback when no fetchImpl is injected); it does so through a
      // variable, behind the AbortController timeout.
      assert.ok(src.includes('options.fetchImpl ?? fetch'), 'lib/api.ts must be the one place that reaches the global fetch');
    } else {
      assert.ok(!/[^A-Za-z0-9_]fetch\(/.test(src), `bare fetch( without a timeout signal in ${file}`);
    }
  }
  // And lib/useEnquiry + lib/useNotes route every one of the five calls through the helper.
  for (const call of ['/v1/public/posts', '/v1/public/posts/', '/comments']) {
    assert.ok(notesHook.includes(call), `lib/useNotes lost the ${call} call`);
  }
  assert.ok(enquiryHook.includes('/v1/public/leads'), 'lib/useEnquiry lost the /v1/public/leads call');
  assert.equal(((notesHook + enquiryHook).match(/fetchJson\(/g) || []).length, 5, 'exactly the five API calls must go through fetchJson');
});

test('wiring: note detail has its own loading + failure state, separate from the list postsFailed', () => {
  assert.ok(notesHook.includes('const [postDetailLoading, setPostDetailLoading] = useState(false)'), 'no detail loading state');
  assert.ok(notesHook.includes('const [postDetailFailed, setPostDetailFailed] = useState(false)'), 'no detail failure state');
  assert.ok(notesHook.includes('setPostDetailFailed(true)'), 'detail failure never sets its own flag');
  // (App.tsx split step 13: the detail-open states render in NotesSection.tsx now.)
  assert.ok(notesSection.includes('{postDetailLoading ? ('), 'detail loading state is never rendered');
  assert.ok(notesSection.includes('{postDetailFailed ? ('), 'detail failure state is never rendered');
  // The old conflation is gone: opening a detail must not set the list flag.
  const detailFn = notesHook.slice(notesHook.indexOf('async function openPostDetail'), notesHook.indexOf('function closePostDetail'));
  assert.ok(!detailFn.includes('setPostsFailed'), 'openPostDetail still sets the list failure flag');
});

test('wiring: comment submit has a sending guard, a disabled-while-sending button, and an error UI with retry', () => {
  assert.ok(notesHook.includes('commentGuardRef.current.tryStart()'), 'comment submit has no in-flight guard');
  // (App.tsx split step 15: the comment form lives in PostDetailView.tsx now.)
  assert.ok(postDetail.includes('disabled={commentSending}'), 'comment button is not disabled while sending');
  assert.ok(postDetail.includes('{commentSending ? c.commentSending : c.commentSend}'), 'comment button shows no sending label');
  assert.ok(postDetail.includes("{commentError === 'failed' ? <p role=\"alert\">{c.commentFailed}"), 'failed comment shows no error UI');
  assert.ok(notesHook.includes("setCommentError(err instanceof ApiError && err.status === 429 ? 'ratelimited'"), 'failed comment never sets its branched error state');
  // The form is not reset on failure, so the input is preserved for retry.
  const commentFn = notesHook.slice(notesHook.indexOf('async function submitComment'));
  assert.ok(commentFn.includes('commentGuardRef.current.finish()'), 'guard is never released — a failed comment could never retry');
});

test('wiring: timeout + format error states exist in copy (both languages) and render with the WhatsApp hatch', () => {
  for (const key of ['enquiryTimeout', 'lookupTimeout', 'lookupFormat', 'postDetailLoading', 'postDetailFailed', 'commentSending', 'commentFailed']) {
    assert.equal((copySrc.match(new RegExp(`${key}: '`, 'g')) || []).length, 2, `copy key ${key} must exist in both languages`);
  }
  assert.ok(contact.includes("{enquiry.error === 'timeout' ? <p role=\"alert\">{c.enquiryTimeout} <a href={whatsapp}>"), 'enquiry timeout state missing');
  assert.ok(contact.includes("{lookup.error === 'format' ? <p role=\"alert\">{c.lookupFormat} <a href={whatsapp}>"), 'lookup format state missing');
  assert.ok(contact.includes("{lookup.error === 'timeout' ? <p role=\"alert\">{c.lookupTimeout} <a href={whatsapp}>"), 'lookup timeout state missing');
  assert.ok(enquiryHook.includes("error: 'format'"), 'lookup never sets the format error');
  // Lookup validation happens before any network call.
  const lookupStart = enquiryHook.indexOf('async function submitLookup');
  const lookupFn = enquiryHook.slice(lookupStart, enquiryHook.indexOf('  return {', lookupStart));
  assert.ok(lookupFn.indexOf("error: 'format'") < lookupFn.indexOf('fetchJson('), 'lookup format check must run before the fetch');
});

test('wiring: sticky header (DESIGN §4.1.0) with its own background, and the scroll-margin still clears it', () => {
  assert.ok(componentsCss.includes('.nav{display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:91px;border-bottom:1px solid var(--color-line);position:sticky;top:0;z-index:10;background:var(--color-surface-warm)}'), 'header is not sticky with background + z-index');
  assert.ok(componentsCss.includes('.nav{position:sticky;top:0}'), 'header loses stickiness below 880px');
  assert.ok(componentsCss.includes('scroll-margin-top:calc(var(--space-8) + var(--space-6))'), 'anchor scroll-margin is gone');
});

test('wiring: pre-paint script applies the manual reduce-motion choice before React mounts', () => {
  assert.ok(indexHtml.includes("localStorage.getItem('lenu-motion')==='reduce'"), 'pre-paint script does not read the manual motion choice');
  assert.ok(indexHtml.includes("classList.add('reduce-motion')"), 'pre-paint script does not apply the reduce-motion class');
  const script = indexHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.ok(script.indexOf('lenu-motion') > script.indexOf('lenu-lang'), 'motion must be applied in the same pre-paint script, after language');
});

// --- 5. CSP hash + vercel.json (P0-6): recomputed from the real script bytes, not pinned ---

test('CSP: the hash in firebase.json + vercel.json equals the recomputed hash of the final inline script', () => {
  const script = indexHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash = 'sha256-' + createHash('sha256').update(script, 'utf8').digest('base64');
  const marketing = firebase.hosting.find((h) => h.target === 'marketing');
  for (const rule of marketing.headers.slice(0, -1)) {
    const csp = rule.headers.find((h) => h.key === 'Content-Security-Policy').value;
    assert.ok(csp.includes(hash), `firebase.json rule ${rule.source} does not carry the recomputed hash ${hash}`);
  }
  const vcsp = vercel.headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.ok(vcsp.includes(hash), `vercel.json does not carry the recomputed hash ${hash}`);
});

test('vercel.json: connect-src points at the live API origin, and the demos carve-out exists after the strict rule', () => {
  const strict = vercel.headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.ok(strict.includes('connect-src \'self\' https://api.lenu.me'), 'vercel.json connect-src is not the live API origin');
  assert.ok(!strict.includes('lenu-api-ahmdmshazly.vercel.app'), 'vercel.json still points at the retired Vercel API origin');
  assert.equal(vercel.headers[1].source, '/demos/(.*)', 'demos carve-out is not the second rule');
  const demos = vercel.headers[1].headers.find((h) => h.key === 'Content-Security-Policy').value;
  const fbDemos = firebase.hosting.find((h) => h.target === 'marketing')
    .headers.find((r) => r.source === '/demos/**')
    .headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.equal(demos, fbDemos, 'vercel.json demos CSP does not match firebase.json demos CSP');
});
