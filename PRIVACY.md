# WhyLine: Privacy Policy

Last updated: 16 December 2026

This policy covers the WhyLine app for Atlassian Jira and Confluence, its Rovo agent and its MCP
tools. WhyLine is an independent open-source project, published at
https://github.com/runra111/whyline. It is not an Atlassian product.

## In short

- WhyLine does not store your data. It reads Jira and Confluence when you ask, and shows the answer.
- It has no server of its own and runs on Atlassian Forge. No code sends your data to the developer.
- No ads, analytics or tracking. We do not sell data.

## What the app reads

When you open the panel, ask the agent or call a tool, WhyLine reads:

- **Jira issues:** summary, description, status, assignee, dates, links and comments with their
  authors' display names.
- **Confluence pages** linked to those issues or found by search: title, text and date.
- **What you type:** commit lines, a file path, a question, an issue key or search words.

This can include personal data, such as the name of the person who wrote a comment.

Every request is made as the signed-in user, so WhyLine cannot show a user anything they could not
open themselves. It has read access only and cannot change issues or pages.

## What the app stores

Nothing. WhyLine uses no Forge storage and no database. Your site's web address is kept in memory
while the app runs.

## Where data goes

| Service | What is sent | When |
|---|---|---|
| Atlassian (Forge, Jira, Confluence) | The requests described above | When you use the app |
| Atlassian Rovo | Your question and the decisions found, with author names and links | When you use the WhyLine agent |
| An MCP client you connect, such as Claude | The results of the tools it calls | Only if your site admin enables the tools and a user connects the client |

Each service handles data under its own terms, for example the
[Atlassian privacy policy](https://www.atlassian.com/legal/privacy-policy). Check the terms of your
MCP client before you connect it.

## Deleting data

WhyLine keeps nothing to delete. Your issues and pages stay in Jira and Confluence, and Rovo and MCP
clients keep their own chat history. A site admin can uninstall the app at any time.

## Changes and contact

Changes to this policy are published in this file.

Questions: open an issue at https://github.com/runra111/whyline/issues. Issues are public, so do not
include personal data or text from your Jira or Confluence.
