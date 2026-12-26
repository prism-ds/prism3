## (2026-12-26) — A page an agent can set a file up from (#6310)

**What changed.** `docs/public/agent-connect.md`, linked from `llms.txt`: the two scripts that write a request and read its answer, the smallest brand, the order of work, the starter set, how long to wait, and what each refusal means. `apps/plugin/agent-connect.ts` writes its scripts and lists from `agent-snippets.ts` and `STARTER_SET`; `test-agent-connect.ts` fails when they fall behind, and follows the page from an empty file to a theme and two components.

**Why / what a diff cannot show.**

- The page's scripts are the tested snippets with stand-in values turned into names, so one copy serves every request. The id is made inside the script: an id used twice in a file is never run, which an agent copying a fixed one would meet on its second request.
- The read returns less than it reads. Button's answer is about 60,000 characters, nearly all build report and logs. It is still a whole read, so Prism3 is told the answer was read; a `path` read would not say so.
- `file-setup` is sent once. The runbook sends it again after the theme for the Cover, but the Cover is now drawn only when one is added in Docs, so a second run did nothing on an empty file.
- On `main`, `apply-theme` does not refuse over unsaved changes in the panel; only `set-override` does. #6074 makes it refuse in the same words, which is why the page quotes the words and not the command, and why the suite reaches them through `set-override`.
- `test-start-here.ts`'s empty file moved to `empty-file.ts`, unchanged, so both suites use one. It holds no variable until the theme step writes them, unlike the hosts that are given a brand's variables up front.
- Not run in Figma. The stand-in can't say whether an app's Figma connection may write these notes, or how fast they reach the open plugin.
