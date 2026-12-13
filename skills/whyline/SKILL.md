---
name: whyline
description: Before changing or deleting code whose purpose is unclear, ask WhyLine why it was written that way. Uses the team's Jira and Confluence through the WhyLine MCP server.
---

# WhyLine: check the decision before you change the code

Use this when a line looks odd, redundant or wrong (magic numbers, retries, workarounds,
disabled checks) and you are about to change or remove it.

1. Find the commits that last touched the lines:
   `git blame -L <start>,<end> --porcelain <file>` or `git log -L <start>,<end>:<file> --format="%h %s"`.
2. Call the `why-for-commits` tool with one commit per line (`<hash> <message>`), the file path
   and your question.
3. If a decision is returned, follow it, or tell the user which decision your change would
   break and link the source. Do not silently override a recorded decision.
4. If nothing is found, say so and continue carefully.

Draft: finished in part A.
