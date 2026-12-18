// The WhyLine engine. All network access goes through `api`, so tests can pass a fake:
//   api.jira(path, options?)       -> parsed JSON (Jira REST, as the user)
//   api.confluence(path, options?) -> parsed JSON or null when Confluence is not available
//   api.baseUrl                    -> "https://<site>.atlassian.net"
import { findDecisionSentences, findReplacements, replacementTargets } from './decisions.js';
import { adfToText, storageToText, excerpt } from './text.js';
import { emptyReport } from './report.js';

const MAX_ISSUES = 8;
const MAX_PAGES = 6;

const pageIdFromUrl = (url) => (String(url).match(/\/pages\/(\d+)/) || String(url).match(/pageId=(\d+)/) || [])[1];

function toDecisions(text, source) {
  return findDecisionSentences(text).map(({ text: t, score, context }) => ({
    text: t,
    ...(context && { context }),
    ...source,
    confidence: Math.min(0.95, 0.35 + 0.2 * score),
  }));
}

// Quotes the sentence, so the reader can judge which decision was replaced by which. The issue
// keys in it are kept as well: markReplaced() uses them to mark the decisions they point to.
function addReplacements(report, text, where, by) {
  for (const sentence of findReplacements(text)) {
    const warning = `${where}: "${sentence}"`;
    report.warnings.push(warning);
    const { kind, keys } = replacementTargets(sentence);
    const targets = keys.filter((k) => k !== by.key);
    if (targets.length) report.replacements.push({ warning, kind, targets, by });
  }
}

// A decision from an issue that a later issue or page replaced gets
// status 'replaced' or 'cancelled' and replacedBy { label, url }. The warning for a replacement
// that could be shown on the decisions themselves is dropped; the rest stay as warnings.
export function markReplaced(report) {
  const resolved = new Set();
  for (const r of report.replacements || []) {
    for (const key of r.targets) {
      const hit = report.decisions.filter((d) => d.issueKey === key);
      if (!hit.length) continue;
      resolved.add(r.warning);
      for (const d of hit) {
        if (d.status) continue;
        d.status = r.kind;
        d.replacedBy = { label: r.by.key || r.by.title, url: r.by.url };
      }
    }
  }
  report.warnings = report.warnings.filter((w) => !resolved.has(w));
  delete report.replacements;
  return report;
}

async function loadIssue(api, key) {
  const fields = 'summary,status,assignee,updated,description,issuelinks';
  const issue = await api.jira(`/rest/api/3/issue/${encodeURIComponent(key)}?fields=${fields}`);
  const comments = await api.jira(
    `/rest/api/3/issue/${encodeURIComponent(key)}/comment?orderBy=-created&maxResults=50`
  );
  let remoteLinks = [];
  try {
    remoteLinks = await api.jira(`/rest/api/3/issue/${encodeURIComponent(key)}/remotelink`);
  } catch {
    // remote links are optional
  }
  return { issue, comments: comments?.comments || [], remoteLinks: remoteLinks || [] };
}

function issueSummary(api, issue) {
  const f = issue.fields || {};
  return {
    key: issue.key,
    summary: f.summary || '',
    status: f.status?.name || '',
    statusCategory: f.status?.statusCategory?.key,
    url: `${api.baseUrl}/browse/${issue.key}`,
    assignee: f.assignee?.displayName,
    updated: f.updated,
  };
}

async function loadPage(api, id) {
  const page = await api.confluence(`/wiki/api/v2/pages/${id}?body-format=storage`);
  if (!page) return null;
  const text = storageToText(page.body?.storage?.value);
  return {
    id: String(page.id),
    title: page.title,
    url: `${api.baseUrl}/wiki${page._links?.webui || `/pages/viewpage.action?pageId=${page.id}`}`,
    text,
    author: page.authorId,
    date: page.version?.createdAt || page.createdAt,
  };
}

async function searchPageIds(api, text, limit) {
  const cql = encodeURIComponent(`type = page AND text ~ "${String(text).replace(/"/g, '')}" ORDER BY lastmodified DESC`);
  const res = await api.confluence(`/wiki/rest/api/search?cql=${cql}&limit=${limit}`);
  return (res?.results || []).map((r) => String(r.content?.id || '')).filter(Boolean);
}

// Adds issues, their comments, linked issues and Confluence pages to the report.
export async function collectForKeys(api, keys, query) {
  const report = emptyReport(query);
  const queue = [...keys];
  const seenIssues = new Set();
  const pageIds = new Set();

  while (queue.length && seenIssues.size < MAX_ISSUES) {
    const key = queue.shift();
    if (seenIssues.has(key)) continue;
    seenIssues.add(key);
    let loaded;
    try {
      loaded = await loadIssue(api, key);
    } catch (e) {
      report.warnings.push(`Could not read ${key}: ${e.message}`);
      continue;
    }
    const { issue, comments, remoteLinks } = loaded;
    const summary = issueSummary(api, issue);
    report.issues.push(summary);

    const description = adfToText(issue.fields?.description);
    report.decisions.push(
      ...toDecisions(description, {
        sourceType: 'jira-description',
        sourceTitle: `${issue.key} ${summary.summary}`,
        sourceUrl: summary.url,
        issueKey: issue.key,
        author: summary.assignee,
        date: summary.updated,
      })
    );
    addReplacements(report, description, issue.key, { key: issue.key, url: summary.url });
    for (const c of comments) {
      const body = adfToText(c.body);
      const source = {
        sourceType: 'jira-comment',
        sourceTitle: `${issue.key} comment`,
        sourceUrl: `${summary.url}?focusedCommentId=${c.id}`,
        issueKey: issue.key,
        author: c.author?.displayName,
        date: c.created,
      };
      report.decisions.push(...toDecisions(body, source));
      addReplacements(report, body, `${issue.key}, comment${source.author ? ` by ${source.author}` : ''}`, {
        key: issue.key,
        url: source.sourceUrl,
      });
      for (const url of body.match(/https?:\/\/\S+/g) || []) {
        const id = pageIdFromUrl(url);
        if (id) pageIds.add(id);
      }
    }
    for (const l of issue.fields?.issuelinks || []) {
      const other = l.inwardIssue || l.outwardIssue;
      if (other?.key && !seenIssues.has(other.key)) queue.push(other.key);
    }
    for (const r of remoteLinks) {
      const id = pageIdFromUrl(r.object?.url);
      if (id) pageIds.add(id);
    }
  }

  await addPages(api, report, [...pageIds].slice(0, MAX_PAGES));

  // Pages that mention the requested keys without an explicit link. Confluence search splits
  // "SHOP-1" into "shop" and "1", so keep only pages whose text really contains the key.
  const known = new Set(report.pages.map((p) => p.id));
  const mentionIds = new Set();
  for (const key of keys.slice(0, 3)) {
    try {
      for (const id of await searchPageIds(api, key, 5)) if (!known.has(id)) mentionIds.add(id);
    } catch {
      // Confluence may not be installed; Jira results are still useful.
    }
  }
  const keyRe = new RegExp(`(?<![A-Za-z0-9-])(${keys.map((k) => k.replace(/[-]/g, '\\-')).join('|')})(?![0-9])`);
  await addPages(api, report, [...mentionIds].slice(0, MAX_PAGES - report.pages.length), (page) => keyRe.test(page.text));
  return report;
}

async function addPages(api, report, ids, accept = () => true) {
  for (const id of ids) {
    let page;
    try {
      page = await loadPage(api, id);
    } catch (e) {
      report.warnings.push(`Could not read Confluence page ${id}: ${e.message}`);
      continue;
    }
    if (!page || !accept(page)) continue;
    report.pages.push({ id: page.id, title: page.title, url: page.url, excerpt: excerpt(page.text) });
    report.decisions.push(
      ...toDecisions(page.text, {
        sourceType: 'confluence',
        sourceTitle: page.title,
        sourceUrl: page.url,
        date: page.date,
      })
    );
    addReplacements(report, page.text, page.title, { title: page.title, url: page.url });
  }
}

// Free-text search across Jira (JQL) and Confluence (CQL).
export async function searchTopic(api, query, projectKey) {
  const clean = String(query || '').replace(/["\\]/g, ' ').trim();
  const jql = `${projectKey ? `project = "${projectKey}" AND ` : ''}text ~ "${clean}" ORDER BY updated DESC`;
  const found = await api.jira('/rest/api/3/search/jql', {
    method: 'POST',
    body: { jql, maxResults: 5, fields: ['summary'] },
  });
  const keys = (found?.issues || []).map((i) => i.key);
  const report = await collectForKeys(api, keys, { type: 'search', query, projectKey });
  try {
    const ids = await searchPageIds(api, clean, 4);
    const known = new Set(report.pages.map((p) => p.id));
    await addPages(api, report, ids.filter((id) => !known.has(id)).slice(0, MAX_PAGES - report.pages.length));
  } catch {
    // no Confluence
  }
  return report;
}

export function dedupe(report) {
  const seen = new Set();
  report.decisions = report.decisions.filter((d) => {
    const k = d.text.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  report.warnings = [...new Set(report.warnings)];
  return markReplaced(report);
}
