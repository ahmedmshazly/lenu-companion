import type { FormEvent, Ref } from 'react';
import type { Copy } from '../lib/copy';
import type { Post } from './NotesSection';

export type Comment = { id: string; authorName: string; authorBusiness: string; body: string; createdAt: string };

// PostDetailView — the note-detail view, extracted from App.tsx
// (PLAN.md §5, App.tsx split step 15). Moved verbatim: the copy, the
// open post, the comment state and the WhatsApp URL arrive as props,
// the heading ref arrives so the parent's view-change focus effect
// still targets this h1; the post/comment state, the fetch, the close
// and submit handlers stay parent-owned in App.tsx.
export default function PostDetailView({ c, openPost, headingRef, commentSent, commentSending, commentError, whatsapp, onClosePostDetail, onSubmitComment }: {
  c: Copy;
  openPost: { post: Post; comments: Comment[] };
  headingRef: Ref<HTMLHeadingElement>;
  commentSent: boolean;
  commentSending: boolean;
  commentError: string;
  whatsapp: string;
  onClosePostDetail: () => void;
  onSubmitComment: (e: FormEvent<HTMLFormElement>, slug: string) => void;
}) {
  return (
    <main className="wrap legal" id="main" tabIndex={-1}>
      <a href="#notes" onClick={(e) => { e.preventDefault(); onClosePostDetail(); }}>{c.backToNotes}</a>
      <h1 ref={headingRef} tabIndex={-1} style={{ viewTransitionName: 'note-title' }}>{openPost.post.title}</h1>
      <p className="pre" data-reveal="true">{openPost.post.body}</p>
      <section data-reveal="true">
        <h2>{c.commentsTitle}</h2>
        {openPost.comments.length === 0 ? <p className="quiet">{c.commentsEmpty}</p> : openPost.comments.map((m) => (
          <article key={m.id} className="comment"><strong>{m.authorName}</strong>{m.authorBusiness ? <span> · {m.authorBusiness}</span> : null}<p>{m.body}</p></article>
        ))}
        {commentSent ? <p role="status">{c.commentSent}</p> : (
          <form className="comment-form" onSubmit={(e) => void onSubmitComment(e, openPost.post.slug)}>
            <label>{c.commentName}<input name="authorName" minLength={2} maxLength={80} required /></label>
            <label>{c.commentBusiness}<input name="authorBusiness" maxLength={120} /></label>
            <label>{c.commentBody}<textarea name="body" minLength={2} maxLength={1000} rows={4} required /></label>
            <p className="quiet">{c.commentHint}</p>
            <button disabled={commentSending} className="primary">{commentSending ? c.commentSending : c.commentSend}</button>
            {commentError === 'failed' ? <p role="alert">{c.commentFailed} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
            {commentError === 'ratelimited' ? <p role="alert">{c.commentRateLimited} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
            {commentError === 'invalid' ? <p role="alert">{c.commentInvalid} <a href={whatsapp}>{c.whatsappLabel}</a></p> : null}
          </form>
        )}
      </section>
    </main>
  );
}
