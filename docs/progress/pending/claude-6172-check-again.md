## (2026-12-24) — Check again shows the count that follows a failed one (#6172)

**What changed.** When the count behind the Updates button fails, Check again now makes the open drawer take the next count that lands. The drawer kept saying "Nothing queued" beside a button that read "Updates 2".

**What a diff cannot show.** The drawer holds the count it opened with, so its rows don't move under a person. Following every count after a failed one breaks section `4992-S2`, so only Check again asks for it. Section `6065` also gains the case the review of #6135 found missing: with every recount answered, an edit still waits for its own count. What the drawer says while a count has failed is Q6135.1, still the owner's.
