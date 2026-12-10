## (2026-12-10) — docs/49 records the owner's answers to Q-SA1 to Q-SA13

**What changed.** `docs/49-studio-app-and-repo-sync.md` now carries the owner's 2026-12-10 answers to its thirteen
questions (#5254). Its status line says twelve are answered and Q-SA7 is parked. A new §10.1, `Decided (2026-12-10,
#5254)`, tables the answers, and each question in §10.2 carries its own. The sections the answers settle say so
where they stand: drift is report-only (§3, Q-SA6 A), the plugin's GitHub domain and the Vercel token exchange
(§6, Q-SA2 A, Q-SA3 A), a GitHub App (§8, Q-SA4 A), a framework spike before any pick (§7, Q-SA8 D), brand startup
first (§6, Q-SA9 A), one shared review screen in a Start area (§6, Q-SA10 A, Q-SA13 A), `scan-facts` in both
released plugins (Q-SA11 A), and the adapters in the owner's order, all on the machine (§4.4, §6, §8, Q-SA12 A).
Docs only; nothing is built.

**Two answers needed more than a mark.**
- **Q-SA5 D is the owner's own option.** The pull request carries a full ejection, the starter repo the code POC's
  command-line ejection produces (#3408), started from a friendly screen or by an agent through the same command or
  the MCP. §4.2 now leads with it, keeps the drafted option A's list for the record, and states D's two open points:
  a target repo that already has code, and where an ejection that size runs (browser, app or server). How a client
  ejects is still #625; D names the POC's command line as the source, not the mechanism's answer.
- **Q-SA7 is parked, not answered.** §4.3 opens with the parking and the owner's lean to a clean break, and a new
  §4.3.1 sets out the pros and cons of each. It records the orchestrator's point: a clean break that writes a
  baseline manifest at ejection, each file written and its content hash, keeps tracking cheap to add later, because
  the manifest is the "what was ejected" side of the three-way comparison. Without one, tracking cannot be added to
  an ejection that has already happened.

**The decisions index.** The new heading is indexed in `docs/42` and `packages/engine/schema/decisions-index.json`
(appended with `--accept`, section set to 10.1), and `docs/49` joins `REQUIRED_DECISION_DOCS` in
`lint-decisions-index.ts`, which fails by name (DECISION DOC NOT LISTED) until a doc's first decision is listed.
That makes this PR touch one `.ts` file, so it is not docs-only for CI's exemption.

**Follow-ups to file once this lands:** a Q-SA7 discussion of the pros and cons, a feasibility note on a full
ejection through a pull request (Q-SA5 D), and the Q-SA8 spike, later, with the app.
