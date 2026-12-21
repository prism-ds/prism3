## (2026-12-21) — MCP `export_theme` gains a `consumer` option for the handoff set (#2553)

**What changed.** `export_theme` takes an optional boolean `consumer`. With `consumer: true` it writes what a client team receives: `<id>.base.tokens.json` and one overlay per other mode, with no `<id>.tokens.json` and no unprefixed `tokens.json` or `ai-metadata.json`. Left out or `false`, the output is byte-identical to before: agents keep the single-file tree (owner decision Q256 A) beside the base and overlay set. The option is a boolean on the existing tool (owner decision Q-B A on #5034); the name `consumer` is DRAFT but pre-approved.

**Why the sidecar moves.** `<id>.ai.json` says it is the companion to a token file and that "every token in that tree has one entry here". In consumer mode the tree is not written, so `tokensFile` names `<id>.base.tokens.json`, the file that holds every default-mode token. `ai-metadata.ts` is untouched: it already takes `tokensFile` as an option.

**Contract.** An added optional input field: no break. No guaranteed token name moves, so `CONTRACT_VERSION` is unchanged; the component contract and `EXECUTOR_REVISION` do not move. The argument check now also refuses a present boolean argument that is not one, so `consumer: "false"` is an error rather than read as true.

**Trap for a later reader.** The default `include` already writes the base and overlay files beside the tree (#4144), so "consumer" is about what is left out, not what is added. A test that only checks the overlay files exist cannot fail on this option; the arm checks that the tree and the unprefixed copies are absent.

**Left alone.** The `prism3-build-ui` skill diff is one sentence in the MCP paragraph; the #5163 skill wording is a separate PR.
