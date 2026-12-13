import Resolver from '@forge/resolver';
import { extractIssueKeys, parseCommitLines } from './lib/keys.js';
import { emptyReport, reportToText } from './lib/report.js';

// ---------------------------------------------------------------------------
// Engine (part A). The functions below are stubs: they return the shapes from
// docs/API.md but do not call Jira or Confluence yet.
// ---------------------------------------------------------------------------

// TODO(part A): fetch issues, remote links to Confluence, comments; extract decisions.
async function buildReportForKeys(keys, query) {
  const report = emptyReport(query);
  report.warnings.push(`Engine not implemented yet. Issue keys found: ${keys.join(', ') || 'none'}`);
  return report;
}

export async function whyForCommits({ commits, filePath, question }) {
  const parsed = parseCommitLines(commits);
  const keys = [...new Set(parsed.flatMap((c) => extractIssueKeys(c.message)))];
  return buildReportForKeys(keys, { type: 'commits', commits: parsed, filePath, question });
}

export async function whyForIssue({ issueKey }) {
  return buildReportForKeys(extractIssueKeys(issueKey), { type: 'issue', issueKey });
}

// TODO(part A): JQL text search + CQL search, then the same decision extraction.
export async function searchDecisions({ query, projectKey }) {
  const report = emptyReport({ type: 'search', query, projectKey });
  report.warnings.push('Search not implemented yet.');
  return report;
}

// ---------------------------------------------------------------------------
// Rovo actions / MCP tools: inputs arrive in payload, the answer is text.
// ---------------------------------------------------------------------------
export const whyForCommitsAction = async (payload) => reportToText(await whyForCommits(payload));
export const whyForIssueAction = async (payload) => reportToText(await whyForIssue(payload));
export const searchDecisionsAction = async (payload) => reportToText(await searchDecisions(payload));

// ---------------------------------------------------------------------------
// UI resolver (used by the Jira issue panel, part B): returns JSON.
// ---------------------------------------------------------------------------
const resolver = new Resolver();
resolver.define('getIssueWhy', ({ payload, context }) =>
  whyForIssue({ issueKey: payload?.issueKey || context?.extension?.issue?.key })
);
resolver.define('explainCommits', ({ payload }) => whyForCommits(payload));
resolver.define('searchDecisions', ({ payload }) => searchDecisions(payload));

export const handler = resolver.getDefinitions();
