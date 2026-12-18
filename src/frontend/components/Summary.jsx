import React from 'react';
import { Link } from './Link.jsx';
import { plainDecision } from '../summary.js';

const issueUrl = (decision) => decision.sourceUrl.replace(/\?.*$/, '');

function Source({ decision }) {
  return (
    <Link href={decision.sourceUrl} className="wl-link wl-summary__source">
      {decision.issueKey || decision.sourceTitle}
    </Link>
  );
}

// The answer first: the decision in force for this issue, its reason, and what it replaced.
export function Summary({ summary }) {
  if (!summary) return null;
  const { kind, decision } = summary;

  if (kind !== 'current') {
    const { newer } = summary;
    return (
      <section className="wl-summary wl-summary--old" aria-label="Decision status">
        <p className="wl-summary__head">
          <span className="wl-lozenge wl-lozenge--moved">{kind === 'cancelled' ? 'Cancelled' : 'Replaced'}</span>
          <span className="wl-summary__by">
            by{' '}
            <Link href={decision.replacedBy.url} className="wl-link">
              {decision.replacedBy.label}
            </Link>
          </span>
        </p>
        <p className="wl-summary__text wl-summary__text--old">{plainDecision(decision.text)}</p>
        {newer && (
          <p className="wl-summary__row">
            <span className="wl-summary__label">In force now</span>
            <span>
              {plainDecision(newer.text)} <Source decision={newer} />
            </span>
          </p>
        )}
      </section>
    );
  }

  const { reason, earlier } = summary;
  return (
    <section className="wl-summary" aria-label="Decision in force">
      <p className="wl-summary__head">
        <span className="wl-lozenge wl-lozenge--success">In force</span>
        <Source decision={decision} />
      </p>
      <p className="wl-summary__text">{plainDecision(decision.text)}</p>
      {reason && (
        <p className="wl-summary__row">
          <span className="wl-summary__label">Why</span>
          <span>{reason}</span>
        </p>
      )}
      {earlier.map((old) => (
        <p className="wl-summary__row" key={old.issueKey}>
          <span className="wl-summary__label">{old.status === 'cancelled' ? 'Cancels' : 'Replaces'}</span>
          <span>
            <Link href={issueUrl(old)} className="wl-link">
              {old.issueKey}
            </Link>
            : <span className="wl-summary__old">{plainDecision(old.text)}</span>
          </span>
        </p>
      ))}
    </section>
  );
}
