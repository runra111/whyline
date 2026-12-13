// Heuristic first pass: finds sentences that record a decision and its reason.
// Part A will add a second, smarter pass later; keep this one cheap and explainable.
const DECISION_MARKERS = [
  /\bwe (decided|agreed|chose|picked|went with|will use|won't|will not)\b/i,
  /\b(decision|decided|agreed|rationale|trade-?off)\b/i,
  /\binstead of\b/i,
  /\bbecause\b/i,
  /\bdo not (change|remove|touch)\b/i,
  /(решили|договорились|выбрали|решение|потому что|вместо|не трогать|не менять)/i,
];

export function splitSentences(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-ZА-ЯЁ0-9"«(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);
}

export function scoreSentence(sentence) {
  return DECISION_MARKERS.reduce((n, re) => n + (re.test(sentence) ? 1 : 0), 0);
}

// Returns [{ text, score }] for sentences with at least one marker, best first.
export function findDecisionSentences(text, max = 5) {
  return splitSentences(text)
    .map((text) => ({ text, score: scoreSentence(text) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}
