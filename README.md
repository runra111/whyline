# WhyLine

**Why is this line of code the way it is?** WhyLine answers from your team's own Jira issues and
Confluence pages, in Jira, in Rovo, and in any MCP-compatible coding agent.

Atlassian Forge app for [Codegeist 2026](https://codegeist2026.devpost.com/), category *Apps for Software Teams*.

> Status: early skeleton. The engine returns stub data; see `docs/`.

## How it works
1. Take the commits that last touched a line (`git blame`).
2. Find the Jira issue keys in their messages.
3. Read those issues, their comments, linked issues and linked Confluence pages.
4. Extract the recorded decisions and reasons, newest first, with sources.

## Surfaces
- **MCP tools** (`rovo:mcp`): `why-for-commits`, `why-for-issue`, `search-decisions`.
- **Rovo agent** "WhyLine".
- **Jira issue panel** with the decisions behind an issue.

## Development
```
npm install
npm test
npm run build
forge deploy && forge install
```

Team docs (Russian): [plan of part A](docs/PART_A.md), [plan of part B](docs/PART_B.md), [API contract](docs/API.md).
