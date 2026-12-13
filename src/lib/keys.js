// Finds Jira issue keys (SHOP-42) in free text such as commit messages.
// A key is an uppercase project key (letter first, 2-10 chars) followed by "-" and a number.
const KEY_RE = /(?<![A-Za-z0-9_-])([A-Z][A-Z0-9_]{1,9}-[1-9][0-9]*)(?![A-Za-z0-9_-])/g;

// Words that look like keys but are not (encodings, standards).
const NOT_KEYS = new Set(['UTF-8', 'UTF-16', 'ISO-8601', 'SHA-1', 'SHA-256', 'TLS-1', 'HTTP-2']);

export function extractIssueKeys(text) {
  if (!text) return [];
  const seen = new Set();
  for (const m of String(text).matchAll(KEY_RE)) {
    const key = m[1];
    if (!NOT_KEYS.has(key)) seen.add(key);
  }
  return [...seen];
}

// Parses the "commits" action input: one commit per line, "<hash> <message>".
export function parseCommitLines(input, limit = 20) {
  return String(input || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, limit)
    .map((line) => {
      const m = line.match(/^([0-9a-f]{7,40})\s+(.*)$/i);
      return m ? { hash: m[1], message: m[2] } : { hash: null, message: line };
    });
}
