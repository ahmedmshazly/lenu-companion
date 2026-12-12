import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { ApiError, TIMEOUTS, createInFlightGuard, fetchJson } from './api';
import { type Copy } from './copy';
import { type Post } from '../components/NotesSection';
import { type Comment } from '../components/PostDetailView';

// Notes + post-detail + comment state machine, extracted verbatim from
// App.tsx (PLAN.md \u00a75 backlog): posts fetch, detail open/close with
// View Transition, comment submit, and the focus/title view-change
// effect (which also covers the legal view, so App passes the open
// legal page + its heading ref in). App mounts NotesSection /
// PostDetailView with the returned state/handlers unchanged.
export function useNotes(apiUrl: string, reducedMotion: boolean, legal: 'privacy' | 'terms' | '', c: Copy, legalHeadingRef: RefObject<HTMLHeadingElement | null>) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [postsFailed, setPostsFailed] = useState(false);
  // Phase Q R1 — the note-detail open has its own loading + failure
  // state, separate from the list's postsFailed: a detail-fetch failure
  // must never mis-render the notes list as unavailable.
  const [postDetailLoading, setPostDetailLoading] = useState(false);
  const [postDetailFailed, setPostDetailFailed] = useState(false);
  const [openPost, setOpenPost] = useState<{ post: Post; comments: Comment[] } | null>(null);
  // Slice 12 — focus-managed view switches (DESIGN.md §4.2, §4.4, §7 slice
  // 12; RESEARCH_MOTION_ENGINEERING §1.8/§3). The detail/legal headings
  // are the focus targets (tabIndex -1); document.title follows the view
  // and is restored to the page title on the way back; closing a post
  // restores focus to the list row it came from. `vtSlug` gives the note
  // title its shared view-transition-name in the list row and in the
  // detail, so the title travels between the two views.
  const postHeadingRef = useRef<HTMLHeadingElement | null>(null);
  // The view the focus/title effect last acted on. A language switch
  // re-runs that effect (copy changed) to re-localise document.title,
  // but the view itself did not change, so focus must not move.
  const titleViewRef = useRef<string | null>(null);
  const [vtSlug, setVtSlug] = useState<string | null>(null);
  const restorePostRef = useRef<string | null>(null);
  // Slice 14 — the legal close remembers which page was open, so focus
  // returns to the footer link that opened it (DESIGN.md §4.2; the slice-12
  // follow-up: posts restored focus, legal pages did not).
  const restoreLegalRef = useRef<string | null>(null);
  const [commentSent, setCommentSent] = useState(false);
  // Phase Q R1 — comment submit: a sending guard (the in-flight guard
  // in lib/api, so a second click cannot fire a second POST) and a
  // failure state with retry — the form stays mounted and the input is
  // preserved, so a failed comment is never silent. PLAN.md §5 follow-up
  // (comment 429 slice): the error is a string like the enquiry's, so a
  // 429 (rate limit) and a 400 (validation) get their own states instead
  // of collapsing into the generic "connection weak" failure.
  const [commentSending, setCommentSending] = useState(false);
  const [commentError, setCommentError] = useState('');
  const commentGuardRef = useRef(createInFlightGuard());
  useEffect(() => {
    // No-API build: there is nothing to load, so show the honest
    // unavailable state (with WhatsApp) instead of loading forever —
    // the same discipline as the enquiry/lookup no-API states.
    if (!apiUrl) { setPostsFailed(true); return; }
    // Phase Q R1 — every call goes through fetchJson (lib/api): a 10 s
    // timeout, so a cold API cannot leave the notes loading forever.
    fetchJson(apiUrl + '/v1/public/posts', { timeoutMs: TIMEOUTS.postsMs }).then((d) => {
      const data = d as { items?: Post[] };
      setPosts(data.items || []);
    }).catch(() => setPostsFailed(true));
  }, []);


  // Slice 12 — same-document View Transition for the note list ↔ detail
  // switch (DESIGN.md §3.2, §4.4; RESEARCH_MOTION_ENGINEERING §1.8/§3):
  // feature-detected and gated behind reduced motion — non-supporting
  // browsers and reduced-motion users get the plain DOM update, and the
  // focus management + document.title below happen regardless of whether
  // the transition runs. Never depend on the transition for correctness.
  function transitionView(update: () => void) {
    const doc = document as Document & { startViewTransition?: (callback: () => void) => void };
    if (!reducedMotion && typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(() => { flushSync(update); });
    } else {
      update();
    }
  }

  // Slice 12 — focus + title follow every view change (DESIGN.md §4.2):
  // focus moves to the new view's <h1>, document.title names the view,
  // and closing a post restores focus to the list row it came from (the
  // row button carries data-post-slug). Slice 14 adds the same discipline
  // to the legal pages: closing one restores focus to the footer link
  // that opened it (#privacy / #terms). The home title is the localised
  // copy.pageTitle (the static index.html title is Arabic, the default
  // language), and `c` is a dependency so a language switch re-localises
  // the title in place — titleViewRef keeps that re-run from stealing
  // focus, since the view itself did not change.
  useEffect(() => {
    const view = openPost ? 'post:' + openPost.post.slug : legal ? 'legal:' + legal : 'home';
    const viewChanged = titleViewRef.current !== view;
    titleViewRef.current = view;
    if (openPost) {
      document.title = openPost.post.title + ' — Lenu';
      if (viewChanged) postHeadingRef.current?.focus();
    } else if (legal) {
      document.title = (legal === 'privacy' ? c.privacyTitle : c.termsTitle) + ' — Lenu';
      restoreLegalRef.current = legal;
      if (viewChanged) legalHeadingRef.current?.focus();
    } else {
      document.title = c.pageTitle;
      if (!viewChanged) return;
      if (restorePostRef.current) {
        const slug = restorePostRef.current;
        restorePostRef.current = null;
        setVtSlug(null);
        document.querySelector<HTMLButtonElement>('[data-post-slug="' + slug + '"]')?.focus();
      }
      if (restoreLegalRef.current) {
        const which = restoreLegalRef.current;
        restoreLegalRef.current = null;
        document.querySelector<HTMLAnchorElement>('footer a[href="#' + which + '"]')?.focus();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPost, legal, c]);

  async function openPostDetail(slug: string) {
    if (!apiUrl || postDetailLoading) return;
    // Phase Q R1 — its own loading state (the list stays visible under
    // it) and its own failure flag (postDetailFailed, never postsFailed).
    setPostDetailLoading(true);
    setPostDetailFailed(false);
    try {
      const d = await fetchJson(apiUrl + '/v1/public/posts/' + slug, { timeoutMs: TIMEOUTS.postDetailMs }) as { post: Post; comments?: Comment[] };
      setVtSlug(slug);
      transitionView(() => {
        setOpenPost({ post: d.post, comments: d.comments || [] });
        setCommentSent(false);
        setCommentError('');
      });
    } catch {
      setPostDetailFailed(true);
    } finally {
      setPostDetailLoading(false);
    }
  }

  function closePostDetail() {
    if (!openPost) return;
    restorePostRef.current = openPost.post.slug;
    transitionView(() => setOpenPost(null));
  }

  async function submitComment(e: FormEvent<HTMLFormElement>, slug: string) {
    e.preventDefault();
    if (!apiUrl || !openPost) return;
    // Phase Q R1 — the in-flight guard drops a second submit while one
    // is running (no double POST); the button is disabled too.
    if (!commentGuardRef.current.tryStart()) return;
    const fd = new FormData(e.currentTarget);
    // P0 fix (2026-12-11, found by E2E): React nulls e.currentTarget once
    // the handler's synchronous part finishes, so reading it after the
    // await below threw TypeError and the catch overwrote the just-set
    // success state with error='failed' — every successful comment
    // showed the failure alert. Capture the form up front.
    const form = e.currentTarget;
    const body = { authorName: String(fd.get('authorName') || ''), authorBusiness: String(fd.get('authorBusiness') || ''), body: String(fd.get('body') || ''), website: '' };
    setCommentSending(true);
    setCommentError('');
    try {
      await fetchJson(apiUrl + '/v1/public/posts/' + slug + '/comments', { method: 'POST', body, timeoutMs: TIMEOUTS.commentSubmitMs });
      setCommentSent(true);
      form.reset();
    } catch (err) {
      // PLAN.md §5 follow-up (found during the enquiry 429/400 slice) —
      // a 429 or a 400 is not a "connection may be weak" failure, and
      // saying so would be wrong: 429 is the API's public comment rate
      // limit (3/hour per IP — retrying at once fails again, so the
      // visitor is told to wait and given WhatsApp now); 400 is the
      // API's validation failure (its error handler maps Zod errors to
      // 400 — it never returns 422 — so the visitor is told to check
      // the name and comment, not the connection). The form stays
      // mounted with the input preserved, and the error UI below offers
      // a retry — a failed comment is never silent.
      setCommentError(err instanceof ApiError && err.status === 429 ? 'ratelimited'
        : err instanceof ApiError && err.status === 400 ? 'invalid' : 'failed');
    } finally {
      commentGuardRef.current.finish();
      setCommentSending(false);
    }
  }

  return { posts, postsFailed, postDetailLoading, postDetailFailed, openPost, postHeadingRef, vtSlug, commentSent, commentSending, commentError, openPostDetail, closePostDetail, submitComment };
}
