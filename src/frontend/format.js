const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' });

export function formatDate(iso) {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? iso : dateFormat.format(time);
}

// Jira status → lozenge appearance (success / inprogress / removed / default),
// matching Jira's own status-category colours.
export function statusAppearance(status = '') {
  const s = status.toLowerCase();
  if (/won'?t|cancel|reject|declin|obsolete/.test(s)) return 'removed';
  if (/done|closed|resolved|released|complete/.test(s)) return 'success';
  if (/progress|review|testing|qa|doing/.test(s)) return 'inprogress';
  return 'default';
}
