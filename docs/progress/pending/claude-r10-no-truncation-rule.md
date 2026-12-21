## (2026-12-21) — Text never truncates unless the full text is reachable: the rule in the skill, and an arm that holds it (#1758)

Owner direction of 2026-09-28 on #1757, codified. The build-component skill gains a section next to the
`contentModel` overflow bullets: wrap by default; "reachable" means keyboard, touch, screen reader and 200% zoom
(WCAG 1.4.4, 1.4.10); a `title` does not qualify; a tooltip qualifies only if focusable and dismissable (1.4.13);
a native single-line input is exempt. Each rule carries its reason.

### The change

- **Arm.** `test.ts` splits every def's strings into sentences and fails one that says `truncat` or `ellipsis`
  with no negation or reachability clause, unless it sits under a `docs.dont` key. The admitted list is typed in the
  arm, not derived (docs/34): Breadcrumb's two defs (#5078), the pagination gap glyph, the spinner's text ellipsis and
  menu-item's trailing "…". A planted-sentence probe proves the scan fails, and a second check fails an admission whose
  def no longer has a hit.
- **One def sentence.** Button's label note said "truncation, wrap and line-height are controllable"; it now says wrap
  and line height. That was the only unexplained hit.
- **Open for the owner.** Breadcrumb's current-page truncation stays admitted, not rewritten; the PR asks if it is intended.
