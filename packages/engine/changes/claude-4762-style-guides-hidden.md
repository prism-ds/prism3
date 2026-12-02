---
engine: patch
---
Plugin: style guides join Update file by an explicit add, as components do (#4762). Docs › Style guides has an add button that queues the tables in view; a saved setting alone no longer counts. Update file lists Style guides, ticked, while a queued table is not in the file yet or a drawn table no longer matches its tokens, and draws exactly those tables; a first run with nothing added offers none. A run that draws a queued table takes it out of the queue. The Update file badge counts Style guides as one item while the row is listed. To tell staleness, the plugin's list of the file's style-guide tables now says, for each, whether the file holds it and whether a run would redraw it. No committed artifact moves.
