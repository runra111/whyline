import React from 'react';
import { Link } from './Link.jsx';
import { PageIcon } from './Icons.jsx';
import { statusAppearance } from '../format.js';

export function IssueList({ issues }) {
  return (
    <ul className="wl-list">
      {issues.map((issue) => (
        <li key={issue.key} className="wl-row">
          <Link href={issue.url} className="wl-link wl-row__key">
            {issue.key}
          </Link>
          <span className="wl-row__title" title={issue.summary}>
            {issue.summary}
          </span>
          <span className={`wl-lozenge wl-lozenge--${statusAppearance(issue.status, issue.statusCategory)}`}>{issue.status}</span>
        </li>
      ))}
    </ul>
  );
}

export function PageList({ pages }) {
  return (
    <ul className="wl-list">
      {pages.map((page) => (
        <li key={page.id} className="wl-page">
          <Link href={page.url} className="wl-link wl-source">
            <PageIcon />
            <span>{page.title}</span>
          </Link>
          {page.excerpt && <p className="wl-page__excerpt">{page.excerpt}</p>}
        </li>
      ))}
    </ul>
  );
}
