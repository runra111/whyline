import React, { useCallback, useEffect, useState } from 'react';
import { DecisionCard } from './components/DecisionCard.jsx';
import { EmptyState, ErrorState, LoadingState } from './components/States.jsx';
import { IssueList, PageList } from './components/Related.jsx';
import { Summary } from './components/Summary.jsx';
import { WarningBanner } from './components/WarningBanner.jsx';
import { pickSummary } from './summary.js';

const byDateDesc = (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0);
const isOld = (d) => Boolean(d.status && d.replacedBy);

// The person to ask when nothing was found: assignee of the issue we asked about,
// otherwise anyone assigned to a related issue.
function whoToAsk(report) {
  const key = report.query?.issueKey;
  const own = report.issues.find((issue) => issue.key === key);
  return own?.assignee || report.issues.find((issue) => issue.assignee)?.assignee;
}

function normalize(report) {
  return {
    query: report?.query ?? {},
    issues: report?.issues ?? [],
    pages: report?.pages ?? [],
    decisions: report?.decisions ?? [],
    warnings: report?.warnings ?? [],
  };
}

export default function App({ load }) {
  const [state, setState] = useState({ status: 'loading' });

  const fetchReport = useCallback(() => {
    setState({ status: 'loading' });
    load()
      .then((report) => setState({ status: 'ready', report: normalize(report) }))
      .catch((error) => setState({ status: 'error', error }));
  }, [load]);

  useEffect(fetchReport, [fetchReport]);

  return (
    <main className="wl">
      {state.status === 'loading' && <LoadingState />}
      {state.status === 'error' && <ErrorState error={state.error} onRetry={fetchReport} />}
      {state.status === 'ready' && <Report report={state.report} />}
    </main>
  );
}

function Report({ report }) {
  const { pages, warnings } = report;
  // Newest first, and decisions that are no longer in force after all the others.
  const inForce = report.decisions.filter((d) => !isOld(d)).sort(byDateDesc);
  const old = report.decisions.filter(isOld).sort(byDateDesc);
  const decisions = [...inForce, ...old];
  // The issue the panel is open on is already on screen; list only the others.
  const issues = report.issues.filter((issue) => issue.key !== report.query.issueKey);

  return (
    <>
      <Summary summary={pickSummary(report)} />
      <WarningBanner warnings={warnings} />

      <section className="wl-section" aria-labelledby="wl-decisions">
        <h2 id="wl-decisions" className="wl-heading">
          Decisions <span className="wl-count">{decisions.length}</span>
        </h2>
        {decisions.length === 0 ? (
          <EmptyState assignee={whoToAsk(report)} />
        ) : (
          <ol className="wl-decisions wl-timeline">
            {decisions.map((decision, index) => (
              <React.Fragment key={`${decision.sourceUrl}-${index}`}>
                {index === inForce.length && index > 0 && (
                  <li className="wl-timeline__divider" aria-hidden="true">
                    No longer in force
                  </li>
                )}
                <li className={`wl-timeline__item${isOld(decision) ? ' wl-timeline__item--old' : ''}`}>
                  <DecisionCard decision={decision} />
                </li>
              </React.Fragment>
            ))}
          </ol>
        )}
      </section>

      {issues.length > 0 && (
        <section className="wl-section" aria-labelledby="wl-issues">
          <h2 id="wl-issues" className="wl-heading">
            Related issues <span className="wl-count">{issues.length}</span>
          </h2>
          <IssueList issues={issues} />
        </section>
      )}

      {pages.length > 0 && (
        <section className="wl-section" aria-labelledby="wl-pages">
          <h2 id="wl-pages" className="wl-heading">
            Confluence pages <span className="wl-count">{pages.length}</span>
          </h2>
          <PageList pages={pages} />
        </section>
      )}
    </>
  );
}
