---
engine: patch
---
In the plugin, edits made to a component set after an Update file run that didn't finish are no longer lost on the next run (#5891). When a run stops, each unfinished variant now keeps a record of how it was left, and any later change to it counts as a hand edit in the check and is kept with Keep. If Figma closes during a run, the same holds for every variant the run hadn't reached. For a variant it was part-way through, an added layer is kept, and the check names the variants where another change can't be told from the update's own. No emitted artifact changes.
