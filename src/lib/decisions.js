// Heuristic first pass: finds sentences that record a decision and its reason.
// Part A will add a second, smarter pass later; keep this one cheap and explainable.
const DECISION_MARKERS = [
  /\bwe (decided|agreed|chose|picked|went with|will use|won't|will not)\b/i,
  /\b(decision|decided|agreed|rationale|trade-?off)\b/i,
  /^decision:/i,
  /\bdo not (change|remove|touch)\b/i,
  /\bstays? as (it )?is\b/i,
  /(решили|договорились|выбрали|решение|не трогать|не менять)/i,
];
// A reason alone is only a hint that a decision was made.
const REASON_MARKERS = [/\binstead of\b/i, /\bbecause\b/i, /(потому что|вместо)/i];
// An idea somebody floated, not something the team agreed on.
const PROPOSAL_RE = /\b(maybe|perhaps|should we|could we|what if|(i|we) (suggest|propose))\b|(может быть|может,|предлагаю|а что если)/i;
const NO_DECISION_RE = /\b(no decision|not (yet )?decided|undecided|open question)\b|(ещё не решили|еще не решили|нет решения)/i;

// "SHOP-10 replaces the policy from SHOP-8", "supersedes the earlier decision". The verb alone is
// not enough: "a timeout can no longer cause a double charge" does not replace any decision.
const REPLACE_VERB = /\b(supersed(es?|ed)|replace[sd]?|cancel(s|led|ed)?|overrid(es?|den)|revert(s|ed)?)\b|(отменяет|отменили|отменён|заменяет|заменили|заменён)/i;
const REPLACE_TARGET = /\b[A-Z][A-Z0-9]+-\d+\b|\b(decision|policy|approach)\b|решени/;
const NO_LONGER_RE = /\b(decision|policy|approach)\b.*\bno longer\b|решение больше не/i;

const DECISION_HEADING_RE = /^(the )?(decision|решение):?$/i;

const splitLines = (text) =>
  String(text || '')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

// Lines are split first, so a heading is never glued to the paragraph under it.
export function splitSentences(text) {
  return splitLines(text).flatMap(splitLine);
}

function splitLine(line) {
  return line
    .split(/(?<=[.!?])\s+(?=[A-ZА-ЯЁ0-9"«(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);
}

// 0 = nothing found, below 1 = only a possible decision, 1 and more = a recorded decision.
export function scoreSentence(sentence) {
  if (NO_DECISION_RE.test(sentence)) return 0;
  if (PROPOSAL_RE.test(sentence)) return 0.25;
  const count = (list) => list.filter((re) => re.test(sentence)).length;
  return count(DECISION_MARKERS) + 0.5 * count(REASON_MARKERS);
}

const CANCEL_VERB = /\bcancel(s|led|ed)?\b|(отменяет|отменили|отменён)/i;
const ISSUE_KEY_RE = /\b[A-Z][A-Z0-9]+-\d+\b/g;

// "Cancels the idea from SHOP-12" -> { kind: 'cancelled', keys: ['SHOP-12'] }.
export function replacementTargets(sentence) {
  return {
    kind: CANCEL_VERB.test(sentence) ? 'cancelled' : 'replaced',
    keys: [...new Set(sentence.match(ISSUE_KEY_RE) || [])],
  };
}

// Sentences saying that an earlier decision was replaced or cancelled.
export function findReplacements(text) {
  return splitSentences(text).filter(
    (s) => !PROPOSAL_RE.test(s) && ((REPLACE_VERB.test(s) && REPLACE_TARGET.test(s)) || NO_LONGER_RE.test(s))
  );
}

// What was written right after a decision usually holds its reason: "Never retry a declined card.
// Card networks limit repeated attempts." Takes up to two sentences and stops at the next decision,
// a heading or a signature.
function contextAfter(sentences, i, max = 2) {
  const context = [];
  for (const s of sentences.slice(i + 1, i + 1 + max)) {
    if (s.score >= 1 || /^[—–-]/.test(s.text) || !/[.!?]$/.test(s.text)) break;
    context.push(s.text);
  }
  return context.join(' ');
}

// Returns [{ text, score, context }] for sentences with at least one marker, best first.
export function findDecisionSentences(text, max = 5) {
  const lines = splitLines(text);
  const sentences = lines.flatMap((line, i) => {
    // The paragraph right under a "Decision" heading is a decision even without marker words.
    const bonus = i > 0 && DECISION_HEADING_RE.test(lines[i - 1]) ? 1 : 0;
    // A short line such as "Context" is dropped by splitLine, but it still ends the paragraph above.
    const parts = splitLine(line);
    return (parts.length ? parts : [line]).map((text) => ({ text, score: parts.length ? scoreSentence(text) + bonus : 0 }));
  });
  return sentences
    .map((s, i) => ({ ...s, context: contextAfter(sentences, i) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}
