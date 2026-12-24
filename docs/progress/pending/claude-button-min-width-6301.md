## (2026-12-24) — Button's page says where a brand's minimum width is, not the default brand's numbers (#6301, #5687)

**What changed.** The three Button pages gave a minimum width of 88, 104 and 128px, which is right only at the default multiplier. The line now gives the rule and points to the brand's component contract and to the MCP server, given the brand. Button's code-only focus ring note drops `focus-ring`, a key #4553 removed. Both wordings are DRAFT.

**Why.** Agents that built the house brand's pages from the docs made a medium Button 104px wide; the brand's own is 80px (#6288, round 2). The brand's contract held both: 80 in its `spec`, and the 104 line in its `docs`.

**What a diff cannot show.** The ring note is part of the Figma stamp, so all three Button sets move in `component-surface.json` with nothing redrawn. #5687 asked to wait for a PR that moves them anyway. They have all moved since 0.240.0, the last release, so this adds no update to the list a file on that release sees. #5641 (a minimum-width token) would remove the first problem at its root, and stays deferred.
