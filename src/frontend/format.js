const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' });

export function formatDate(iso) {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? iso : dateFormat.format(time);
}

// Jira status → lozenge appearance (success / inprogress / removed / default),
// matching Jira's own status-category colours. Status names are translated into the user's
// language, so the category key decides; the English names are a fallback for reports without it.
const CATEGORY_APPEARANCE = { done: 'success', indeterminate: 'inprogress', new: 'default' };

export function statusAppearance(status = '', category) {
  const s = status.toLowerCase();
  if (/won'?t|cancel|reject|declin|obsolete/.test(s)) return 'removed';
  if (CATEGORY_APPEARANCE[category]) return CATEGORY_APPEARANCE[category];
  if (/done|closed|resolved|released|complete/.test(s)) return 'success';
  if (/progress|review|testing|qa|doing/.test(s)) return 'inprogress';
  return 'default';
}
