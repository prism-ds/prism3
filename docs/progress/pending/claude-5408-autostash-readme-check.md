## (2026-12-15) — The #4203 check reads the restore auto-stash README too (#5408)

Since #5399 split `tools/CLAUDE.md` into an index and per-tool READMEs, the restore auto-stash hook's detail lives in
`tools/restore-autostash/README.md`, but `test.ts`'s #4203 check still read only the index. A false "not live until the
owner adds its entry" sentence in the README passed every gate.

- **The new arm** reads the README and asserts, against the same oracle as the index arm (the hook's entry in
  `.claude/settings.json`), that it says "The hook itself is live" and holds neither "not live" nor "live only once".
  Both checks match whitespace, so a sentence the hard-wrapped README breaks across lines is still read. It keys on
  those two phrasings only. On failure it quotes the offending lines.
- **Both directions are checked.** The issue's mutation (the not-live sentence added to the README), the same sentence
  wrapped across two lines, and the opposite one (the live sentence removed) each fail
  `#4203 tools/restore-autostash/README.md` by name.
- **The index arm is unchanged.** It still fails on the old "live only once the owner adds its entry" wording in
  `tools/CLAUDE.md`.
