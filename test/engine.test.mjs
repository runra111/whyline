import test from 'node:test';
import assert from 'node:assert/strict';
import { collectForKeys, searchTopic, dedupe } from '../src/lib/engine.js';
import { statusAppearance } from '../src/frontend/format.js';
import { adfToText, storageToText } from '../src/lib/text.js';
import { reportToText } from '../src/lib/report.js';

const adf = (text) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

function fakeApi({ confluence = true } = {}) {
  const issues = {
    'SHOP-42': {
      key: 'SHOP-42',
      fields: {
        summary: 'Payments fail during evening peak',
        status: { name: 'Готово', statusCategory: { key: 'done' } },
        assignee: { displayName: 'Dana Lee' },
        updated: '2026-11-03T10:15:00Z',
        description: adf('Bank API times out at 19:00-22:00.'),
        issuelinks: [{ outwardIssue: { key: 'SHOP-57' } }],
      },
    },
    'SHOP-57': {
      key: 'SHOP-57',
      fields: { summary: 'Remove payment retry?', status: { name: "Won't do" }, description: null, issuelinks: [] },
    },
  };
  const comments = {
    'SHOP-42': [{ id: '1', author: { displayName: 'Dana Lee' }, created: '2026-11-02T16:00:00Z',
      body: adf('We decided to retry 3 times because a 4th retry creates duplicate charges. See https://x.atlassian.net/wiki/spaces/ENG/pages/98311/ADR') }],
    'SHOP-57': [{ id: '2', author: { displayName: 'Max' }, created: '2026-11-20T08:00:00Z', body: adf('Ok, closing.') }],
  };
  return {
    baseUrl: 'https://x.atlassian.net',
    calls: [],
    async jira(path, options) {
      this.calls.push(path);
      if (path === '/rest/api/3/search/jql') return { issues: [{ key: 'SHOP-42' }] };
      const m = path.match(/issue\/([^/?]+)(\/(comment|remotelink))?/);
      const key = decodeURIComponent(m[1]);
      if (!issues[key]) throw new Error('404');
      if (m[3] === 'comment') return { comments: comments[key] };
      if (m[3] === 'remotelink') return [];
      return issues[key];
    },
    async confluence(path) {
      if (!confluence) throw new Error('Confluence not installed');
      if (path.startsWith('/wiki/rest/api/search')) return { results: [{ content: { id: '555' } }, { content: { id: '556' } }] };
      if (path.includes('/pages/555')) return { id: 555, title: 'Shop opening hours', _links: { webui: '/p/555' },
        body: { storage: { value: '<p>The shop opens at 1 pm. We decided this because of SHOP-12.</p>' } } };
      if (path.includes('/pages/556')) return { id: 556, title: 'Incident notes', _links: { webui: '/p/556' },
        body: { storage: { value: '<p>Root cause in SHOP-42: bank timeouts.</p>' } } };
      return { id: 98311, title: 'ADR-007: Retry policy', _links: { webui: '/spaces/ENG/pages/98311' },
        version: { createdAt: '2026-11-02T16:40:00Z' },
        body: { storage: { value: '<h1>Decision</h1><p>Retry at most 3 times instead of 5, because the bank rate-limits us.</p>' } } };
    },
  };
}

test('text helpers', () => {
  assert.equal(adfToText(adf('a b')).trim(), 'a b');
  assert.equal(storageToText('<p>a &amp; b</p><p>c</p>'), 'a & b\nc');
});

test('collects issue, linked issue, linked page and decisions', async () => {
  const r = dedupe(await collectForKeys(fakeApi(), ['SHOP-42'], {}));
  assert.deepEqual(r.issues.map((i) => i.key), ['SHOP-42', 'SHOP-57']);
  assert.deepEqual(r.pages.map((p) => p.title), ['ADR-007: Retry policy', 'Incident notes']);
  assert.equal(r.pages[0].url, 'https://x.atlassian.net/wiki/spaces/ENG/pages/98311');
  assert.ok(r.decisions.some((d) => d.sourceType === 'jira-comment' && d.author === 'Dana Lee'));
  assert.ok(r.decisions.some((d) => d.sourceType === 'confluence' && /instead of 5/.test(d.text)));
});

test('status colour does not depend on the Jira language', async () => {
  const r = await collectForKeys(fakeApi(), ['SHOP-42'], {});
  assert.equal(r.issues[0].statusCategory, 'done');
  assert.equal(statusAppearance(r.issues[0].status, r.issues[0].statusCategory), 'success');
  assert.equal(statusAppearance('В работе', 'indeterminate'), 'inprogress');
  assert.equal(statusAppearance('Бэклог', 'new'), 'default');
  assert.equal(statusAppearance("Won't do", 'done'), 'removed');
  assert.equal(statusAppearance('Done'), 'success');
});

test('works without Confluence and reports unreadable issues', async () => {
  const r = await collectForKeys(fakeApi({ confluence: false }), ['SHOP-42', 'NOPE-1'], {});
  assert.equal(r.pages.length, 0);
  assert.ok(r.warnings.some((w) => w.includes('NOPE-1')));
  assert.ok(r.warnings.some((w) => w.includes('98311')));
});

test('topic search goes through JQL', async () => {
  const api = fakeApi();
  const r = await searchTopic(api, 'payment "retry"', 'SHOP');
  assert.ok(api.calls.includes('/rest/api/3/search/jql'));
  assert.equal(r.issues[0].key, 'SHOP-42');
});

test('a decision replaced or cancelled by a later issue is marked, and its warning dropped', async () => {
  const issue = (key, description, links = []) => ({
    key,
    fields: { summary: key, status: { name: 'Done' }, updated: '2026-12-01T00:00:00Z', description: adf(description),
      issuelinks: links.map((k) => ({ outwardIssue: { key: k } })) },
  });
  const issues = {
    'PAY-2': issue('PAY-2', 'Decision: retry at most 3 times. Replaces the policy from PAY-1. Cancels the idea from PAY-3.', ['PAY-1', 'PAY-3', 'PAY-4']),
    'PAY-1': issue('PAY-1', 'Decision: retry 5 times with a fixed delay.'),
    'PAY-3': issue('PAY-3', 'We decided to also retry card declines.'),
    'PAY-4': issue('PAY-4', 'Supersedes the decision in PAY-9.'),
  };
  const api = {
    baseUrl: 'https://x.atlassian.net',
    async jira(path) {
      const m = path.match(/issue\/([^/?]+)(\/(comment|remotelink))?/);
      if (m[3] === 'comment') return { comments: [] };
      if (m[3] === 'remotelink') return [];
      return issues[decodeURIComponent(m[1])];
    },
    async confluence() {
      return null;
    },
  };
  const r = dedupe(await collectForKeys(api, ['PAY-2'], { type: 'issue', issueKey: 'PAY-2' }));
  const by = (key) => r.decisions.find((d) => d.issueKey === key);
  assert.equal(by('PAY-2').status, undefined);
  assert.equal(by('PAY-1').status, 'replaced');
  assert.deepEqual(by('PAY-1').replacedBy, { label: 'PAY-2', url: 'https://x.atlassian.net/browse/PAY-2' });
  assert.equal(by('PAY-3').status, 'cancelled');
  // PAY-9 has no decision in the report, so that sentence stays a warning.
  assert.deepEqual(r.warnings, ['PAY-4: "Supersedes the decision in PAY-9."']);
  assert.equal('replacements' in r, false);
  const text = reportToText(r);
  assert.match(text, /\(replaced by PAY-2, no longer in force\) Decision: retry 5 times/);
  assert.ok(text.indexOf('retry at most 3') < text.indexOf('retry 5 times'));
});
