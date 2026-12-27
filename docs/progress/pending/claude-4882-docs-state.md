## (2026-12-23) — The plugin can say what each Docs output is in a file, and why it is out of date (#4882, PR 2)

**What changed.** The panel can ask the main thread for the file's Docs state (`docs-state-request`) and gets one answer for style guides, usage, specs and the cover: what is drawn, what is to draw, what is out of date and why, why the last draw failed, and, when asked, what somebody edited by hand. Nothing on screen reads it yet: Docs becomes one page in PR 3.

**Can the host say why, for all three outputs? Yes, with no new record in the file.** Style guides: from the rows each one keeps, so a changed value, an added or removed token, a rename and an earlier look are told apart. Usage panels: from the as-built ledger, so a newer drawing, new words, new text sizes, a moved component and a draw that did not land are. Specs only in two: a newer drawing, or "the component or the brand's settings changed". A spec keeps one hash of its whole plan, so a finer reason would need a new record on each one.

**One rule with Update file.** `dueOf`'s test of a usage panel is now `panelBehind`, which also names the reason, and the rest call the rules Update file's rows call. `test-docs-choices.ts` § 8 asks for the state at every step of its runs, new files and older ones, a person's and an agent's, and holds what it owes to what the rows list.

**What it costs.** Update file's read already searched every page. The first answer reuses that read, loads no page, and makes about 4,700 host calls on the 76-component stand-in. The style-guide catalog used to read the file again for every request, so the state hands it the read it has. Hand edits need every drawn layer walked, about 230,000 calls there against 1.7 million for the hand-edit pass at open, so they are asked for apart, come as a second answer, and end when a write or a newer request starts.

**A trap.** `node:` anywhere in `main.js` fails the plugin build, as an object key does once minified. The edited layers' id is `layer` for that reason.

**Kept while the plugin is open.** A failure's reason is not saved in the file. After a reopen the item reads as to draw, which is true, without the reason.

**Ported onto a later `main`.** Two things moved under it. The words a usage panel is checked against are now the whole family's (#5968), so `panelBehind` takes the set, the ledger and today's entries, not one pair of entries. And the panels grew: the largest is about 3,500 host calls on the stand-in, so the hand-edit walk, which yields between sheets only, now takes a half slice (`PACE_MS / 2`). On the full slice one turn made 8,298 calls against the cap of 8,000.

