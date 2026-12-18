// The short answer at the top of the panel: which decision is in force for the issue the panel
// is open on, why, and what it replaced. Returns null when the issue itself records no decision.
const REASON_RE = /\bbecause\b|\bso that\b|потому что|чтобы/i;

const firm = (d) => !(d.confidence < 0.5);

const EXPLICIT_RE = /^(the )?(decision|решение)\s*:/i;

// A sentence written as "Decision: ..." wins, then the highest confidence; on a tie the engine's
// order (description before comments) decides.
const weight = (d) => (EXPLICIT_RE.test(d.text) ? 1 : 0) + (d.confidence ?? 1);
const best = (list) => list.reduce((top, d) => (!top || weight(d) > weight(top) ? d : top), null);

// "Decision: retry at most 3 times." -> "Retry at most 3 times."
export function plainDecision(text = '') {
  const t = text.replace(EXPLICIT_RE, '').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function pickSummary(report) {
  const key = report.query?.issueKey;
  if (!key) return null;
  const decisions = report.decisions.filter(firm);
  const own = decisions.filter((d) => d.issueKey === key);
  if (!own.length) return null;

  const inForce = own.filter((d) => !d.status);
  if (!inForce.length) {
    const old = best(own);
    const newer = best(decisions.filter((d) => d.issueKey === old.replacedBy?.label && !d.status));
    return { kind: old.status, decision: old, newer };
  }

  const decision = best(inForce);
  const reason = decision.context || inForce.find((d) => d !== decision && REASON_RE.test(d.text))?.text;
  // One line per issue this one replaced or cancelled: its strongest decision.
  const earlier = [];
  for (const d of decisions) {
    if (!d.status || d.replacedBy?.label !== key || earlier.some((e) => e.issueKey === d.issueKey)) continue;
    earlier.push(best(decisions.filter((x) => x.issueKey === d.issueKey && x.status)));
  }
  return { kind: 'current', decision, reason, earlier };
}
