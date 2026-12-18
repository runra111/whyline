import React from 'react';
import { Link } from './Link.jsx';
import { PageIcon, sourceIcon } from './Icons.jsx';
import { formatDate } from '../format.js';

const LOW_CONFIDENCE = 0.5;

const sourceLabel = {
  'jira-comment': 'Jira comment',
  'jira-description': 'Jira issue',
  confluence: 'Confluence page',
};

export function DecisionCard({ decision }) {
  const { text, context, sourceType, sourceTitle, sourceUrl, author, date, confidence, status, replacedBy } = decision;
  const possible = typeof confidence === 'number' && confidence < LOW_CONFIDENCE;
  const old = Boolean(status && replacedBy);
  const Icon = sourceIcon[sourceType] ?? PageIcon;

  return (
    <article className={`wl-card${possible || old ? ' wl-card--possible' : ''}`}>
      {old && (
        <p className="wl-card__status">
          <span className="wl-lozenge wl-lozenge--moved">{status === 'cancelled' ? 'Cancelled' : 'Replaced'}</span>
          <span>
            by{' '}
            <Link href={replacedBy.url} className="wl-link">
              {replacedBy.label}
            </Link>
          </span>
        </p>
      )}
      {possible && !old && (
        <span className="wl-lozenge wl-lozenge--subtle" title={`Confidence ${Math.round(confidence * 100)}%`}>
          Possible decision
        </span>
      )}
      <p className="wl-card__text">{text}</p>
      {context && (
        <p className="wl-card__context">
          <span className="wl-card__label">Context</span> {context}
        </p>
      )}
      <footer className="wl-card__meta">
        <Link href={sourceUrl} className="wl-link wl-source" title={sourceLabel[sourceType]}>
          <Icon />
          <span>{sourceTitle}</span>
        </Link>
        {author && <span className="wl-meta">{author}</span>}
        {date && (
          <time className="wl-meta" dateTime={date}>
            {formatDate(date)}
          </time>
        )}
      </footer>
    </article>
  );
}
