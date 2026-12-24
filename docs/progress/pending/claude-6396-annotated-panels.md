## (2026-12-24) — A usage panel with someone's note on it is kept when it's redrawn (#6396)

**What changed.** An update that redraws a usage panel keeps an edited one aside as "(edited)". "Edited" came from the panel's print, which reads no annotation, prototype link, web link, export setting, dev status, lock, dash, mask or strikethrough. A panel with only one of those was replaced and the note went with it, unsaid. It now counts as edited. Spec panels follow the same rule.

**No new print.** Neither draw writes any of these, so finding one is proof enough, in whatever form the panel was recorded. Panels already in a file are covered, and none reads as edited because of an upgrade.

**What a panel inherits is not an edit.** A panel's blocks are instances, so a note on `_Doc-block` itself shows on every panel. Each is read against the same layer in the main component, by the rule #4513 set for bold. In an example, only a note, a lock and an export setting count: its prototype links are the documented set's.

**The limit.** Prism3 links words in a panel to layers in the file, with an underline. A person's own link to a layer looks the same, so it still isn't noticed. A link to a web page is.

**Trap.** `panelUnedited` and `printMatches` both have to ask. A panel recorded before prints had a form never reaches the second.
