---
engine: patch
---
The usage-panel template's repair names an `AUTO` line height (#5270). A Field's label or description style switched to an `AUTO` line height after `_Doc-block` was built left its label offset as it was, and nothing said so. The repair now names it in the build's words, `a px line height on <label style> or <body style>`, and no number is guessed for `AUTO`. A build or update run says it once for the template, `_Doc-block kept (⚠ not found: …)`, however many panels it drew. Set up file, on a template already there, says the same. Plugin only; no committed artifact moves.
