import CaseArtefact from './CaseArtefact';
import type { Copy } from '../lib/copy';
import { caseNotes } from '../lib/data';
import type { Lang } from '../useLanguage';

// WorkSection — proof of work, extracted from App.tsx (PLAN.md §5,
// App.tsx split step 11). Moved verbatim: the copy, the language, the
// open-row state and the row toggle arrive as props; the row-expansion
// state itself (openCase + toggleCase) stays parent-owned in App.tsx.
// Slice 10 — Proof of work, case notes in the Accumentum format
//     (DESIGN.md §4.1.6, §7 slice 10; RESEARCH_DESIGN principle 2.1).
//     The 2×2 card grid is DELETED as a pattern: the notes are a
//     typographic list (name / kind / one line / honesty label, in
//     text columns), and expanding a row reveals the artefact and
//     the full note — condition, constraint, work owned, what
//     changed, boundary — plus the decision caption. Each note
//     keeps its stable slice-7 id (services link here). The
//     Sohag-newness line appears once, plainly, in the design's
//     own words (§4.1.6). DealerIQ is labelled "live demo ·
//     synthetic data" on its row, not in a footnote. The section
//     keeps id="work" and its nav position.
export default function WorkSection({ c, lang, openCase, onToggleCase }: {
  c: Copy;
  lang: Lang;
  openCase: string | null;
  onToggleCase: (id: string) => void;
}) {
  return (
  <section id="work" className="wrap section work" aria-labelledby="work-title" data-reveal="true">
    {/* Phase Q R2 — the work head is the quiet one (REVIEW.md Pass
        2, finding 11): no eyebrow, no antenna mark, the h2 one
        scale down — the section is announced by its content (the
        list of checkable work), not by the same three-part head
        every other section uses. */}
    <h2 id="work-title">{c.workTitle}</h2>
    <p className="work-intro">{c.workIntro}</p>
    <p className="work-newness">{c.workNewness}</p>
    <div className="case-list">
      {caseNotes.map((n) => {
        const t = lang === 'ar' ? n.ar : n.en;
        const open = openCase === n.id;
        return (
          <article key={n.id} className="case-row" id={n.id} data-case-row={n.id}>
            <button type="button" className="case-row-head" aria-expanded={open} aria-controls={'case-detail-' + n.id} onClick={() => onToggleCase(n.id)}>
              <span className="case-row-text">
                <span className="case-row-name">{t.name}<span className="case-row-go" aria-hidden="true"> ↗</span></span>
                <span className="case-row-kind">{t.kind}</span>
                <span className="case-row-summary">{t.summary}</span>
                <span className="case-row-label">{n.isDemo ? c.workDemoLabel : ''}</span>
              </span>
              <span className="case-row-chevron" aria-hidden="true" />
            </button>
            {/* Phase Q R2 — the one live link on the page (hcjohn.com)
                is visible on the row itself, without expanding it:
                proof that needs a tap is a filing cabinet. The
                row expansion stays for the rest of the note. */}
            {n.href && !n.isDemo ? (
              <p className="case-row-link"><a href={n.href} target="_blank" rel="noreferrer">{c.viewLive}<span aria-hidden> ↗</span></a></p>
            ) : null}
            <div className="case-detail" id={'case-detail-' + n.id} hidden={!open}>
              <div className="case-detail-grid">
                <figure className="case-artefact">
                  <CaseArtefact kind={n.artefact} />
                  <figcaption className="case-caption"><span>{c.workDecisionLabel} </span>{t.caption}</figcaption>
                </figure>
                <div className="case-note">
                  <dl className="case-fields">
                    <div className="case-field"><dt className="case-field-label">{c.workCondition}</dt><dd>{t.condition}</dd></div>
                    <div className="case-field"><dt className="case-field-label">{c.workConstraint}</dt><dd>{t.constraint}</dd></div>
                    <div className="case-field"><dt className="case-field-label">{c.workOwned}</dt><dd>{t.work}</dd></div>
                    <div className="case-field"><dt className="case-field-label">{c.workChanged}</dt><dd>{t.changed}</dd></div>
                    <div className="case-field"><dt className="case-field-label">{c.workBoundary}</dt><dd>{t.boundary}</dd></div>
                  </dl>
                  <p className="case-link">
                    {n.href ? <a href={n.href} target="_blank" rel="noreferrer">{n.href.includes('github') ? c.viewCode : c.viewLive}<span aria-hidden> ↗</span></a> : <small>{c.noPublicLink}</small>}
                  </p>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  </section>
  );
}
