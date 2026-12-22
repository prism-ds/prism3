## (2026-12-22) — `llms.txt` answers at the site's root, and the docs name the Updates drawer (#5171, #5076)

**What changed.** The site serves `/llms.txt` and a generated `/llms-full.txt`, and `/docs/llms-full.txt` beside the
`/docs/llms.txt` that was already there. Three guides, `commands.json` and the comments it is generated from now say the
Updates drawer, its Queue or its Clean up tab where they said Update file was a place.

**Why the root file is not a plain copy.** `llms.txt` links its pages relative to itself, so the same bytes at the root
send every link to a 404. The root copy is the same text with those links pointed under `/docs/`. `docs/public/llms.txt`
stays the one file to edit.

**What `llms-full.txt` holds.** `llms.txt`, then each markdown page it links, in its order, without the citation comments.
The two reference JSON files stay links: they are data, and would add 227 KB to an 85 KB file. Like the guide pages, it is
drawn at build time and by the dev server from one function, and never committed.

**What holds it.** `test-docs-route.ts` fetches every link in each file, checks that every guide is in the full file whole,
and compares the site build with the dev server byte for byte. It caught a page's own `#anchor` links on its first run:
in a joined file they point at nothing, so they now carry their page's path.

**Left as they are, on purpose.** "Update file" stays where it names the button or its run. The `style-guide-select` refusal
"to queue the selected tables for Update file" is a running string, not docs. `ecosystem.json` still has the retired
checklist wording, filed as #5793.

**Trap.** Production is not checked here. After the deploy, fetch `/llms.txt` and `/llms-full.txt`.
