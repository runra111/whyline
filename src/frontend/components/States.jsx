import React from 'react';
import { ErrorIcon, SearchIcon } from './Icons.jsx';

export function LoadingState() {
  return (
    <div className="wl-loading" role="status" aria-live="polite">
      <span className="wl-visually-hidden">Looking for decisions in Jira and Confluence…</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="wl-skeleton-card" aria-hidden="true">
          <div className="wl-skeleton wl-skeleton--line" />
          <div className="wl-skeleton wl-skeleton--line wl-skeleton--short" />
          <div className="wl-skeleton wl-skeleton--meta" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="wl-message wl-message--error" role="alert">
      <span className="wl-message__icon">
        <ErrorIcon />
      </span>
      <div className="wl-message__body">
        <h3 className="wl-message__title">Couldn't load decisions</h3>
        <p>{error?.message || 'Something went wrong while reading Jira and Confluence.'}</p>
        <button type="button" className="wl-button" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ assignee }) {
  return (
    <div className="wl-empty">
      <span className="wl-empty__icon">
        <SearchIcon />
      </span>
      <p className="wl-empty__title">No decisions found</p>
      <p className="wl-empty__text">
        Nothing in the linked issues or Confluence pages explains this yet.{' '}
        {assignee ? (
          <>
            Ask <strong>{assignee}</strong>, and consider writing the answer down in a comment.
          </>
        ) : (
          'Ask the issue assignee, and consider writing the answer down in a comment.'
        )}
      </p>
    </div>
  );
}
