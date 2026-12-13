import Resolver from '@forge/resolver';
import api, { assumeTrustedRoute } from '@forge/api';
import { extractIssueKeys, parseCommitLines } from './lib/keys.js';
import { reportToText } from './lib/report.js';
import { collectForKeys, searchTopic, dedupe } from './lib/engine.js';

// ---------------------------------------------------------------------------
// Network adapter for the engine: every call runs as the current user, so
// WhyLine never shows anything the user could not open themselves.
// ---------------------------------------------------------------------------
let cachedBaseUrl;

async function call(fetcher, path, options = {}) {
  const res = await fetcher(assumeTrustedRoute(path), {
    method: options.method || 'GET',
    headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText || ''}`.trim());
  return res.status === 204 ? null : res.json();
}

async function forgeApi() {
  const user = api.asUser();
  const jira = (path, options) => call(user.requestJira.bind(user), path, options);
  if (!cachedBaseUrl) {
    const info = await jira('/rest/api/3/serverInfo');
    cachedBaseUrl = info.baseUrl;
  }
  return {
    baseUrl: cachedBaseUrl,
    jira,
    confluence: (path, options) => call(user.requestConfluence.bind(user), path, options),
  };
}

// ---------------------------------------------------------------------------
// Engine entry points (return WhyReport, see docs/API.md)
// ---------------------------------------------------------------------------
export async function whyForCommits({ commits, filePath, question }) {
  const parsed = parseCommitLines(commits);
  const keys = [...new Set(parsed.flatMap((c) => extractIssueKeys(c.message)))];
  const query = { type: 'commits', commits: parsed, filePath, question };
  if (!keys.length) {
    return {
      query, issues: [], pages: [], decisions: [],
      warnings: ['None of these commit messages mention a Jira issue key, so there is no recorded decision to look up.'],
    };
  }
  return dedupe(await collectForKeys(await forgeApi(), keys, query));
}

export async function whyForIssue({ issueKey }) {
  const keys = extractIssueKeys(String(issueKey || '').toUpperCase());
  return dedupe(await collectForKeys(await forgeApi(), keys, { type: 'issue', issueKey }));
}

export async function searchDecisions({ query, projectKey }) {
  return dedupe(await searchTopic(await forgeApi(), query, projectKey));
}

// ---------------------------------------------------------------------------
// Rovo actions / MCP tools: inputs arrive in the payload, the answer is text.
// ---------------------------------------------------------------------------
const asText = (fn) => async (payload) => {
  try {
    return reportToText(await fn(payload || {}));
  } catch (e) {
    return `WhyLine could not complete the lookup: ${e.message}`;
  }
};
export const whyForCommitsAction = asText(whyForCommits);
export const whyForIssueAction = asText(whyForIssue);
export const searchDecisionsAction = asText(searchDecisions);

// ---------------------------------------------------------------------------
// UI resolver (Jira issue panel, part B): returns JSON.
// ---------------------------------------------------------------------------
const resolver = new Resolver();
resolver.define('getIssueWhy', ({ payload, context }) =>
  whyForIssue({ issueKey: payload?.issueKey || context?.extension?.issue?.key })
);
resolver.define('explainCommits', ({ payload }) => whyForCommits(payload));
resolver.define('searchDecisions', ({ payload }) => searchDecisions(payload));

export const handler = resolver.getDefinitions();
