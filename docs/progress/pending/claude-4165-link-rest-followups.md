## (2026-12-27) — The review's two follow-ups to the link `rest` rename (#4165)

**What changed.** A change note corrects the earlier one that had the check suggesting `link-default` for `link-rest`; it now goes the other way. The engine's saved-brand check covers all four link families, where it covered `text.link` only.

**Why / what a diff cannot show.** The earlier note (`claude-5995-check-suggestions.md`) was true when it merged, and a merged note isn't edited, so the correction is a note of its own. The repair itself was already right. The gap was that `OLD_LINK_REST` could be narrowed to one family with the suites still green.
