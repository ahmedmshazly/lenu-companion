import Mascot from './Mascot';
import AntennaMark from './illustrations/AntennaMark';
import type { Copy } from '../lib/copy';
import type { Lang } from '../useLanguage';

export type Post = { id: string; slug: string; title: string; body: string; lang: string; publishedAt: string | null };

// NotesSection — notes as a typographic list, extracted from App.tsx
// (PLAN.md §5, App.tsx split step 13). Moved verbatim: the copy and
// language arrive as props, the posts state and the detail-open handler
// arrive from the parent (the detail view itself lives in
// PostDetailView.tsx now — its fetch, focus management and comment form
// are parent-owned).
// Slice 12 — Notes as a typographic list (DESIGN.md §4.1.10,
// §4.4, §7 slice 12; §3.4 for the states). One problem per note:
// title + one line + the published date from the API (no
// invented reading time). The loading state is the two-eyes
// loader, never a bare "…"; the empty state is the mascot,
// eyes half-shut (sleepy), with the next step — WhatsApp; the
// failed state is the mascot (oops) with the same escape hatch.
// The row title carries the shared view-transition-name while
// its post is opening, so the title travels to the detail; the
// Read button carries data-post-slug so closing the detail
// restores focus to this row. Comments are unchanged in
// behaviour (moderated, held for approval) — see the detail
// view in App.tsx.
export default function NotesSection({ c, lang, posts, postsFailed, postDetailLoading, postDetailFailed, vtSlug, whatsapp, whatsappNumber, onOpenPostDetail }: {
  c: Copy;
  lang: Lang;
  posts: Post[] | null;
  postsFailed: boolean;
  postDetailLoading: boolean;
  postDetailFailed: boolean;
  vtSlug: string | null;
  whatsapp: string;
  whatsappNumber: string;
  onOpenPostDetail: (slug: string) => void;
}) {
  return (
    <section id="notes" className="wrap section notes" aria-labelledby="notes-title" data-reveal="true">
      <p className="notes-eyebrow"><AntennaMark />{c.notesEyebrow}</p>
      <h2 id="notes-title">{c.notesTitle}</h2>
      <p>{c.notesIntro}</p>
      {postsFailed ? (
        <div className="notes-state" role="alert">
          <div className="notes-state-mascot"><Mascot state="oops" /></div>
          <div>
            <p>{c.notesUnavailable}</p>
            <p><a href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
          </div>
        </div>
      ) : posts === null ? (
        <div className="notes-state" role="status">
          <span className="eyes-loader" aria-hidden="true"><span /><span /></span>
          <p>{c.notesLoading}</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="notes-state">
          <div className="notes-state-mascot"><Mascot state="sleepy" /></div>
          <div>
            <p>{c.notesEmpty}</p>
            <p><a href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
          </div>
        </div>
      ) : (
        <div className="post-list">{posts.map((p) => (
          <article key={p.id}>
            <h3 style={{ viewTransitionName: vtSlug === p.slug ? 'note-title' : undefined }}>{p.title}</h3>
            <p>{p.body.slice(0, 160)}{p.body.length > 160 ? '…' : ''}</p>
            {p.publishedAt ? <p className="post-date"><time dateTime={p.publishedAt}>{new Date(p.publishedAt).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time></p> : null}
            <button className="plain" data-post-slug={p.slug} disabled={postDetailLoading} onClick={() => void onOpenPostDetail(p.slug)}>{c.readMore}<span aria-hidden> ↗</span></button>
          </article>
        ))}</div>
      )}
      {/* Phase Q R1 — the detail open's own states: a loading line
          (the list stays visible underneath) and a failure alert
          that names the note, never the list. */}
      {postDetailLoading ? (
        <div className="notes-state" role="status">
          <span className="eyes-loader" aria-hidden="true"><span /><span /></span>
          <p>{c.postDetailLoading}</p>
        </div>
      ) : null}
      {postDetailFailed ? (
        <div className="notes-state" role="alert">
          <div className="notes-state-mascot"><Mascot state="oops" /></div>
          <div>
            <p>{c.postDetailFailed}</p>
            <p><a href={whatsapp}>{c.whatsappLabel} · <span dir="ltr">{whatsappNumber}</span></a></p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
