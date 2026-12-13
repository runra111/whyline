import React from 'react';

// 16px glyphs in the spirit of Atlassian icons; colour comes from currentColor.
const Svg = ({ children, label }) => (
  <svg
    className="wl-icon"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
  >
    {children}
  </svg>
);

export const CommentIcon = (props) => (
  <Svg {...props}>
    <path
      d="M3 3.5h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H7l-3 2.5v-2.5H3a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </Svg>
);

export const IssueIcon = (props) => (
  <Svg {...props}>
    <rect x="2.75" y="2.75" width="10.5" height="10.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5.5 8.25 7.25 10l3.25-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const PageIcon = (props) => (
  <Svg {...props}>
    <path d="M4 2.75h5l3 3v7.5a.75.75 0 0 1-.75.75h-7.5A.75.75 0 0 1 3 13.25V3.5A.75.75 0 0 1 3.75 2.75Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M5.5 8.5h5M5.5 11h3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </Svg>
);

export const WarningIcon = (props) => (
  <Svg {...props}>
    <path d="M7.13 2.5a1 1 0 0 1 1.74 0l5.5 9.75a1 1 0 0 1-.87 1.5H2.5a1 1 0 0 1-.87-1.5l5.5-9.75Z" fill="currentColor" />
    <path d="M8 6v3.25" stroke="var(--ds-surface, #fff)" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="11.25" r=".9" fill="var(--ds-surface, #fff)" />
  </Svg>
);

export const ErrorIcon = (props) => (
  <Svg {...props}>
    <circle cx="8" cy="8" r="6.5" fill="currentColor" />
    <path d="M8 4.75v3.75" stroke="var(--ds-surface, #fff)" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="8" cy="10.9" r=".9" fill="var(--ds-surface, #fff)" />
  </Svg>
);

export const SearchIcon = (props) => (
  <Svg {...props}>
    <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.5" />
    <path d="m10.25 10.25 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </Svg>
);

export const sourceIcon = {
  'jira-comment': CommentIcon,
  'jira-description': IssueIcon,
  confluence: PageIcon,
};
