import React from 'react';
import { openLink } from '../data.js';

// A normal <a href> (so it is copyable and accessible) that opens through the Forge router.
export function Link({ href, className = 'wl-link', children, ...rest }) {
  const onClick = (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    event.preventDefault();
    openLink(href);
  };
  return (
    <a href={href} className={className} onClick={onClick} target="_blank" rel="noreferrer" {...rest}>
      {children}
    </a>
  );
}
