## (2026-12-23) — The MCP fails every contrast pair the CLI fails (#6100)

**What changed.** `theme_brand` and `theme_from_brief` build their contrast report from `contrastChecks`, the list `tree.ts` counts and the CLI exits on, and `export_theme` returns the same report beside the files it writes. They counted a role's own pair alone, 896 checks of 1,020 on the default brand, so a dark primary at 2.77:1 on the third surface came back as all passing with an empty failure list.

**What a diff cannot show.** The CLI still builds its failure lines from a loop of its own, and that is kept on purpose: the test runs both over real stdio and compares them, so the two have to stay two. `export_theme` writes and reports rather than refusing, as the CLI does; whether it should refuse was asked on #6100. The tool list is near its size limit, so the shorter wording of the `contracts` description pays for the new field.
