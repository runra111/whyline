import React from 'react';
import { WarningIcon } from './Icons.jsx';

export function WarningBanner({ warnings }) {
  if (!warnings.length) return null;
  return (
    <div className="wl-message wl-message--warning" role="status">
      <span className="wl-message__icon">
        <WarningIcon />
      </span>
      <div className="wl-message__body">
        <h3 className="wl-message__title">
          {warnings.length === 1 ? 'A decision here was changed later' : 'Some decisions here were changed later'}
        </h3>
        {warnings.length === 1 ? (
          <p>{warnings[0]}</p>
        ) : (
          <ul>
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
