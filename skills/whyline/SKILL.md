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

User: "Raise `MAX_RETRIES` to 5 in `src/payments/paycore.js`, checkout fails too often."

```bash
git log -L 4,4:src/payments/paycore.js --no-patch --format="%h %s"
# 7d41e0c SHOP-10 Cap payment retries at 3 (ADR-007)
# b82f5a9 SHOP-8 Retry PayCore requests 5 times with 1s delay
```

Call `why-for-commits` with both lines as `commits`, `filePath: "src/payments/paycore.js"` and
`question: "Can I raise MAX_RETRIES from 3 to 5?"`.

WhyLine returns the decision in SHOP-10 and ADR-007 (*at most 3 retries with exponential backoff
and one idempotency key per order*) and warns that it replaced the 5 retries from SHOP-8.
Answer: "I would not raise it. The team already had 5 retries (SHOP-8) and replaced them with 3 in
SHOP-10 and ADR-007 (links): the checkout page gives up after 3 s, and 99.6% of transient errors
succeed by the third attempt. Do you still want to change it?"

## Setup

Add the WhyLine MCP server to your client (an Atlassian admin must enable its tools first):

```bash
claude mcp add --transport http whyline https://mcp.atlassian.com/forge/f35e51e7-18bc-4c86-ac31-1a5d1b2446f6
```

The first call opens an Atlassian consent screen; WhyLine then sees only what your own
Atlassian account can see.
