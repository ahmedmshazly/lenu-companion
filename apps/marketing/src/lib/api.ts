// lib/api.ts — one fetch helper with a timeout (Phase Q R1, P0-2).
// Every marketing-app network call goes through fetchJson so no enquiry,
// lookup, note or comment can hang forever on a slow network (the API
// runs on Render Free — cold start is the known failure mode). The
// caller maps the typed error kind onto the existing role="alert" UI.
// Pure except for fetch/setTimeout, and injectable (fetchImpl) so
// node:test can execute the timeout path without a network.

export type ApiErrorKind = 'timeout' | 'network' | 'http';

/** A failed request, classified so the UI can say the right thing. */
export class ApiError extends Error {
  kind: ApiErrorKind;
  status: number | undefined;
  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

/**
 * Per-call timeouts (ms). Submit is the longest — a cold API still has
 * to answer a write; reads fail faster so the visitor is not left
 * staring at a loader.
 */
export const TIMEOUTS = {
  /** Enquiry submit (POST /v1/public/leads). */
  enquirySubmitMs: 20000,
  /** Comment submit (POST /v1/public/posts/:slug/comments). */
  commentSubmitMs: 15000,
  /** Status lookup (GET /v1/public/leads/:reference). */
  lookupMs: 15000,
  /** Notes list (GET /v1/public/posts). */
  postsMs: 10000,
  /** Note detail (GET /v1/public/posts/:slug). */
  postDetailMs: 10000,
} as const;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface FetchJsonOptions {
  method?: string;
  body?: unknown;
  timeoutMs?: number;
  /** Injectable fetch — tests pass a stub; production uses the global. */
  fetchImpl?: FetchLike;
}

/**
 * GET/POST JSON with an AbortController timeout. Resolves with the
 * parsed body on 2xx; throws ApiError('http', …, status) on a non-2xx
 * response, ApiError('timeout') when the timeout fires, and
 * ApiError('network') on any other failure (offline, DNS, CORS…).
 */
export async function fetchJson(url: string, options: FetchJsonOptions = {}): Promise<unknown> {
  const timeoutMs = options.timeoutMs ?? TIMEOUTS.postsMs;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const run: FetchLike = options.fetchImpl ?? fetch;
    const init: RequestInit = { signal: controller.signal };
    if (options.method) init.method = options.method;
    if (options.body !== undefined) {
      init.headers = { 'Content-Type': 'application/json' };
      init.body = JSON.stringify(options.body);
    }
    const r = await run(url, init);
    if (!r.ok) throw new ApiError('http', 'request failed with status ' + r.status, r.status);
    return await r.json();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError('timeout', 'request timed out after ' + timeoutMs + 'ms');
    }
    throw new ApiError('network', 'request failed: ' + (err instanceof Error ? err.message : 'unknown error'));
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Double-submit guard (Phase Q R1, P0-3): tryStart returns false while
 * a submit is already in flight, so a second click/Enter is ignored
 * instead of firing a second request. finish() releases it — call it
 * in a finally so a failed submit can be retried.
 */
export function createInFlightGuard(): { tryStart(): boolean; finish(): void } {
  let inFlight = false;
  return {
    tryStart(): boolean {
      if (inFlight) return false;
      inFlight = true;
      return true;
    },
    finish(): void {
      inFlight = false;
    },
  };
}
