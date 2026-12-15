import test from 'node:test';
import assert from 'node:assert/strict';
import { collectForKeys, searchTopic, dedupe } from '../src/lib/engine.js';
import { statusAppearance } from '../src/frontend/format.js';
import { adfToText, storageToText } from '../src/lib/text.js';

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
