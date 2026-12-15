# WhyLine

**Why is this line of code the way it is?** WhyLine answers from your team's own Jira issues and
Confluence pages, in Jira, in Rovo, and in any MCP-compatible coding agent.

Atlassian Forge app for [Codegeist 2026](https://codegeist2026.devpost.com/), category *Apps for Software Teams*.

![WhyLine panel in a Jira issue](docs/panel.png)

*The issue panel, shown with sample data.*

## How it works
1. Take the commits that last touched a line (`git blame`).
2. Find the Jira issue keys in their messages.
3. Read those issues, their comments, linked issues and linked Confluence pages.
4. Extract the recorded decisions and reasons, newest first, with sources.

## Surfaces
- **MCP tools** (`rovo:mcp`): `why-for-commits`, `why-for-issue`, `search-decisions`.
- **Rovo agent** "WhyLine".
- **Jira issue panel** with the decisions behind an issue.

## Try it in 5 minutes

You need a Jira Cloud site where you are an admin. Confluence and Rovo are optional: without
Confluence WhyLine reads Jira only, and the agent needs Rovo to be available on the site.

**1. Install.** Open the installation link from our Devpost page, pick your site and install
WhyLine into **Jira**. If the site has Confluence, connect it too when you are offered it.

**2. Add a decision to find.** In any Jira project create two issues. If their keys are not
`SHOP-1` and `SHOP-2`, use your own keys in the text below.

| Issue | Summary | Description |
|---|---|---|
| `SHOP-1` | Retry failed payments | Decision: retry failed payment requests up to 5 times with a fixed 1 s delay. |
| `SHOP-2` | Cap payment retries at 3 | Replaces the policy from SHOP-1.<br>Decision: retry a failed payment at most 3 times, always with the same idempotency key.<br>The checkout page gives up after 3 seconds, and 99.6% of errors are gone by the third attempt. |

Then link them: in `SHOP-2` choose **+** → *Linked work item* → `SHOP-1`.

**3. See the panel.** Open `SHOP-2`, click the **apps** button (next to **+** under the title) and
choose **WhyLine**. The panel shows both decisions, newest first, and a yellow banner saying that
`SHOP-2` replaced the policy from `SHOP-1`. Jira asks you to allow access the first time.

**4. Ask the Rovo agent.** Open Rovo chat, switch to the **WhyLine** agent and ask:

> a1b2c3d SHOP-2 Cap payment retries at 3. Can I raise the limit to 5?

It should advise against it, give the recorded reason and link to the issues. Ask about something
nobody wrote down and it should say that no decision was found.

**5. Ask from your coding agent** (the MCP part): see the next section.

## Use it from Claude Code, Cursor or any MCP client
1. A site admin enables WhyLine's tools: *Atlassian Administration → Apps → Sites → your site →
   Connected apps → WhyLine → View app details → Tools*.
2. Add the server and sign in to Atlassian when asked:
   ```
   claude mcp add --transport http whyline https://mcp.atlassian.com/forge/f35e51e7-18bc-4c86-ac31-1a5d1b2446f6
   ```
   In the Claude app, add the same address under *Settings → Connectors* as a custom connector.
3. Copy [`skills/whyline/SKILL.md`](skills/whyline/SKILL.md) into your agent's skills folder
   (for Claude Code: `.claude/skills/whyline/SKILL.md`). It tells the agent to check the recorded
   decision before changing code that looks odd.
4. In a repository whose commit messages contain Jira keys, ask *"Why is this value 3? Can I change
   it?"*. Without a repository, paste a commit line like the one in step 4 above.

## Limits
- Commits need Jira issue keys in their messages. Without a key, use `search-decisions`.
- Decisions are found by wording ("Decision:", "we decided", "because", …) in English and Russian.
  Ideas such as "maybe we should…" are marked as possible, not as decisions.
- One answer covers up to 8 issues and 6 Confluence pages.
- WhyLine only reads. It runs as the signed-in user, so it never shows what that user cannot open.

## Development
```
npm install
npm test
npm run build
forge deploy && forge install
```

Team docs (Russian): [plan of part A](docs/PART_A.md), [plan of part B](docs/PART_B.md), [API contract](docs/API.md).

[Privacy policy](PRIVACY.md) · [Terms of service](TERMS.md) · [MIT License](LICENSE)
