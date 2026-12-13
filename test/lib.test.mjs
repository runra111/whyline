import test from 'node:test';
import assert from 'node:assert/strict';
import { extractIssueKeys, parseCommitLines } from '../src/lib/keys.js';
import { findDecisionSentences } from '../src/lib/decisions.js';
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

test('report text says when nothing was found', () => {
  assert.match(reportToText(emptyReport({})), /No recorded decision/);
});
