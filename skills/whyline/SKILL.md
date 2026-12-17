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
   - **Something else was tried before** (a replaced decision, an incident or a hotfix in the result) →
     also tell the user in one or two sentences what it was, what happened and where it is recorded.
     This matters most when their request brings the old value back. Say that one thing caused another
     only if a source says so.
   - **Nothing found** → say so in one line and continue carefully. Do not invent a reason.

4. When you finish a change that alters a recorded decision, suggest that the user updates the
   Jira issue or the Confluence page so the next person finds the new reason.

## Example

User: "Why do we log people out after 15 minutes? Make it 8 hours in `src/auth/session.js`."

```bash
git log -L 6,6:src/auth/session.js --no-patch --format="%h %s"
# 5c20d1f OPS-31 Expire idle sessions after 15 minutes
```

Call `why-for-commits` with that line as `commits`, `filePath: "src/auth/session.js"` and
`question: "Can I raise the session limit from 15 minutes to 8 hours?"`.

Say that WhyLine returns a decision from OPS-31: *idle sessions end after 15 minutes, because the
warehouse tablets are shared between shifts*. Do not edit the file yet. Answer: "I would not change it
for everyone. OPS-31 (link) set 15 minutes because the warehouse tablets are shared between shifts. Do
you still want 8 hours?"

The example only shows the steps. Always answer from what the tool returned, never from this file.

## Setup

Add the WhyLine MCP server to your client (an Atlassian admin must enable its tools first):

```bash
claude mcp add --transport http whyline https://mcp.atlassian.com/forge/f35e51e7-18bc-4c86-ac31-1a5d1b2446f6
```

The first call opens an Atlassian consent screen; WhyLine then sees only what your own
Atlassian account can see.
