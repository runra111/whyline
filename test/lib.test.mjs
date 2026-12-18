import test from 'node:test';
import assert from 'node:assert/strict';
import { extractIssueKeys, parseCommitLines } from '../src/lib/keys.js';
import { findDecisionSentences, findReplacements } from '../src/lib/decisions.js';
import { reportToText, emptyReport } from '../src/lib/report.js';

test('extracts issue keys and skips look-alikes', () => {
  assert.deepEqual(extractIssueKeys('SHOP-42: retry 3x (see PAY-7, SHOP-42). UTF-8 fix'), ['SHOP-42', 'PAY-7']);
  assert.deepEqual(extractIssueKeys('feature/shop-42 lowercase'), []);
  assert.deepEqual(extractIssueKeys('XSHOP-1x and A-1'), []);
});

test('parses "<hash> <message>" lines', () => {
  const c = parseCommitLines('a1b2c3d SHOP-42 add retry\n\nplain message');
  assert.deepEqual(c, [
    { hash: 'a1b2c3d', message: 'SHOP-42 add retry' },
    { hash: null, message: 'plain message' },
  ]);
});

test('finds decision sentences in English and Russian', () => {
  const text = 'Fixed typo. We decided to retry payments 3 times because the bank API times out under load. ' +
    'Решили не кэшировать цены, потому что они меняются каждый час.';
  const found = findDecisionSentences(text).map((s) => s.text);
  assert.equal(found.length, 2);
  assert.ok(found.some((s) => s.startsWith('We decided')));
  assert.ok(found.some((s) => s.startsWith('Решили')));
});

test('tells recorded decisions from ideas and open questions', () => {
  const score = (t) => findDecisionSentences(t)[0]?.score ?? 0;
  assert.ok(score('Decision: at most 3 retries with exponential backoff.') >= 1);
  assert.ok(score('Until then MAX_RETRIES = 3 stays as is.') >= 1);
  const idea = score('Maybe we should also retry "insufficient funds" declines once after a minute?');
  assert.ok(idea > 0 && idea < 0.75);
  assert.equal(score('Open question, no decision yet.'), 0);
});

test('keeps the reason written after the decision', () => {
  const [d] = findDecisionSentences(
    'Decision: never retry a card decline automatically.\nCard networks limit repeated attempts.\n— Dana Kim, tech lead'
  );
  assert.equal(d.context, 'Card networks limit repeated attempts.');
  const report = { ...emptyReport({}), decisions: [{ ...d, confidence: 0.8, sourceTitle: 't', sourceUrl: 'u' }] };
  assert.match(reportToText(report), /written right after it: Card networks limit/);
  assert.equal(findDecisionSentences('We decided to keep it.\nOwner\nThe shop opens at nine.')[0].context, '');
});

test('keeps headings out of the decision text', () => {
  const found = findDecisionSentences('Decision\nRetry payment calls at most 3 times.\nConsequences\nDo not remove the retry.');
  assert.deepEqual(found.map((s) => s.text).sort(), ['Do not remove the retry.', 'Retry payment calls at most 3 times.']);
});

test('finds replaced decisions without false alarms', () => {
  assert.equal(findReplacements('Replaces the policy from SHOP-8. Details in ADR-007.').length, 1);
  assert.equal(findReplacements('Cancels the idea from SHOP-12.').length, 1);
  assert.equal(findReplacements('This policy is no longer valid.').length, 1);
  assert.equal(findReplacements('A timeout can no longer turn into a double charge.').length, 0);
  assert.equal(findReplacements('We replaced the checkout button.').length, 0);
});

test('report text marks possible decisions', () => {
  const report = { ...emptyReport({}), decisions: [{ text: 'Maybe retry', confidence: 0.4, sourceTitle: 't', sourceUrl: 'u' }] };
  assert.match(reportToText(report), /possible, not confirmed/);
});

test('report text says when nothing was found', () => {
  assert.match(reportToText(emptyReport({})), /No recorded decision/);
});

test('short answer: decision in force, its reason and what it replaced', async () => {
  const { pickSummary, plainDecision } = await import('../src/frontend/summary.js');
  const url = 'https://x.atlassian.net/browse/';
  const report = {
    query: { issueKey: 'PAY-2' },
    decisions: [
      { text: 'Decision: retry at most 3 times.', issueKey: 'PAY-2', sourceUrl: url + 'PAY-2', confidence: 0.75 },
      { text: 'We chose 3 because the page gives up after 3 s.', issueKey: 'PAY-2', sourceUrl: url + 'PAY-2', confidence: 0.65 },
      { text: 'Decision: retry 5 times.', issueKey: 'PAY-1', sourceUrl: url + 'PAY-1', confidence: 0.75,
        status: 'replaced', replacedBy: { label: 'PAY-2', url: url + 'PAY-2' } },
    ],
  };
  const s = pickSummary(report);
  assert.equal(s.kind, 'current');
  assert.equal(plainDecision(s.decision.text), 'Retry at most 3 times.');
  assert.match(s.reason, /because the page gives up/);
  assert.deepEqual(s.earlier.map((d) => d.issueKey), ['PAY-1']);

  const old = pickSummary({ ...report, query: { issueKey: 'PAY-1' } });
  assert.equal(old.kind, 'replaced');
  assert.equal(old.newer.text, 'Decision: retry at most 3 times.');

  assert.equal(pickSummary({ ...report, query: { issueKey: 'PAY-9' } }), null);
});
