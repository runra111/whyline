---
name: whyline
description: Before you change, delete or "simplify" code whose purpose is not obvious (magic numbers, retries, timeouts, workarounds, disabled checks, odd ordering), ask WhyLine why it was written that way. WhyLine reads the team's decisions from Jira and Confluence through the WhyLine MCP server.
---

# WhyLine: check the decision before you change the code

Code often looks wrong because the reason for it lives somewhere else: a Jira issue, a comment
in it, or an architecture decision record in Confluence. WhyLine finds that reason for you.

## When to use it

Use WhyLine **before** you edit lines that look:

- arbitrary: magic numbers, limits, timeouts, retry counts, sleeps;
- redundant: a check, a retry, a cache or a copy that "isn't needed";
- wrong or unusual: a disabled test, a workaround, a strange order of calls;
- or when the user asks "why is this here?" or "can I remove this?".

Skip it for code you just wrote in this session, typos, formatting and new code.

## How to use it

1. Find the commits that last touched the lines. Prefer `git log -L`, which follows the lines
   through history; fall back to `git blame`:

   ```bash
   git log -L <start>,<end>:<file> --no-patch --format="%h %s" | head -20
   git blame -L <start>,<end> --porcelain <file> | grep -E "^[0-9a-f]{40} |^summary " 
   ```

2. Call the **`why-for-commits`** tool:
   - `commits`: one commit per line, `<hash> <subject>`, newest first, at most 20;
   - `filePath`: the file, relative to the repository root;
   - `question`: what you are about to do, for example "Can I remove this retry?".

   If the user names a Jira issue instead, call **`why-for-issue`** with its key.
   If there is no commit or key, call **`search-decisions`** with 2–4 keywords.

3. Read the result:
   - **A decision applies** → follow it. If the user's request would break it, stop and tell
     them which decision, why it was made, who made it and the link. Let them decide.
   - **A newer decision replaced an older one** (the result warns you) → follow the newer one.
   - **Nothing found** → say so in one line and continue carefully. Do not invent a reason.

4. When you finish a change that alters a recorded decision, suggest that the user updates the
   Jira issue or the Confluence page so the next person finds the new reason.

## Example

User: "Remove the retry loop in `src/payment.js`, it slows checkout down."

```bash
git log -L 12,20:src/payment.js --no-patch --format="%h %s"
# 9f3c2ab SHOP-1 retry bank payment calls up to 3 times
```

Call `why-for-commits` with `commits: "9f3c2ab SHOP-1 retry bank payment calls up to 3 times"`,
`filePath: "src/payment.js"`, `question: "Can I remove this retry loop?"`.

WhyLine returns ADR-007: *at most 3 retries, because the bank API recovers within a second and
a 4th retry creates duplicate charges*, plus a comment on SHOP-2 where removing the retry was
already rejected. Answer: "I would not remove it: ADR-007 (link) keeps 3 retries because without
them 4% of evening payments failed. Do you still want to change it?"

## Setup

Add the WhyLine MCP server to your client (an Atlassian admin must enable its tools first):

```bash
claude mcp add --transport http whyline https://mcp.atlassian.com/forge/f35e51e7-18bc-4c86-ac31-1a5d1b2446f6
```

The first call opens an Atlassian consent screen; WhyLine then sees only what your own
Atlassian account can see.
