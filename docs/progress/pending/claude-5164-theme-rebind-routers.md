## (2026-12-24) — prism3-theme and prism3-rebind are short entries with reference files (#5164)

**What changed.** The last long skills follow the split of `prism3-build-ui` (#5749), so every shipped skill's entry is held to 120 lines and 10,000 bytes by `lint-skills` check 13.

| Skill | Was | Entry | Beside it |
|---|---|---|---|
| `prism3-theme` | 319 lines, 38,874 bytes | 101 lines, 5,812 bytes | `author.md`, `levers.md`, `arabic-and-second-looks.md`, `sources.md`, `mcp-and-figma.md` |
| `prism3-rebind` | 683 lines, 63,055 bytes | 74 lines, 5,355 bytes | `before-you-write.md`, `screens.md`, `traps.md`, `finish.md`, `library.md`, `rebuilt-pages.md` |

**What a task reads.** A plain brief reads the theme entry and `author.md`: 10,547 bytes, 73% less. One that needs a lever by name adds `levers.md`, 22,700 bytes of table. A rebind of a file that holds Prism3 locally leaves out `library.md` and `rebuilt-pages.md`: 49,613 bytes, 21% less.

**Rebind keeps its section numbers.** Other skills, the docs and the skill itself point at "section 8", so each section kept its number and the entry's table says which file holds it. The never-detach rule, section 1, stays in the entry.

**Moved, not rewritten.** A script moved whole sections and compared the old lines with the new files. Four pointers in `prism3-theme` changed, because each named text that now sits in another file. The new text is each entry's table and each reference file's header (wording DRAFT for the owner).

**Trap.** An agent that reads `prism3://skills/prism3-rebind` from the Figma bridge gets the entry alone. Each other file is at `skill://prism3-rebind/<file>`, which the entry says.

**The Arabic example names its parent.** In one long file it followed the typography settings, so `scripts: { arabic: … }` read as one of them. In its own file it read as a top-level setting, which the engine refuses, so it is now `typography: { scripts: … }` (review of #6343).
