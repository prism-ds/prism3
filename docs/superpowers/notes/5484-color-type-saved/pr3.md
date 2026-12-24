## Summary

PR 3 of Theme's Color and Type redesign (Q-CT4 A). You can see what you changed, list it, and put it back. Refs #5484.

## The change

On **Surfaces & fills** and **Interactive**:
- **A row you haven't touched reads "Automatic".** Its shade is in the tooltip, in the spoken name, and in the panel the row opens.
- **A row you changed** has a dot and the shade's name. Its panel says what Automatic is, and has **Reset to automatic**.
- **Each section says how many you changed.**
- **Two filters** at the top: **Changed by you** and **Below contrast**, each with its count for the mode you're in. A row you're working on stays until you close it.
- **The page color can be reset.** It had no way back to its starting color.

On **Type**, a hand-set size, weight or spacing gets the same dot. Type's counts come with its groups.

- [x] Progress fragment: `docs/progress/pending/claude-5484-changed-mark.md`
- [x] Engine bump: none owed, because no engine source changes
- [x] Reader summary: nothing a reader of a component set would notice
- [x] Reuse: the step picker, its reset and the chips. `ui/changed.ts` is new, because the two pages share the mark, the count and the filter

## Words for the owner (DRAFT)

| Was | Now (recommended) | Another version |
|---|---|---|
| Auto · neutral 550 | Automatic | Set for you |
| Override · neutral 300 | ● Neutral 300 | |
| Return to Auto (in a color's panel) | Reset to automatic | Use automatic |
| (new) | Changed by you · 2, Below contrast · 1, All | Your changes, Low contrast, All |
| (new) | 1 changed | 1 set by you |
| (new) | Neutral 550, set for you. / Changed by you. Automatic is Neutral 550. | |
| (new) | Nothing here is changed in Light. Every color is set for you. | |
| (new) | Every color here has enough contrast in Light. | |

**Q-CT21 What color is the dot?** The drawing has the tool's accent. The build only lets that accent and the rail's blue be used where you've decided it, so the dot is ink here.
- **A (recommended).** The rail's blue, with the choices in the next PR.
- **B.** Ink, as built.

**One thing kept that the drawing drops:** the contrast ratio stays on every row that has one, not only on a failure.

## Pictures

PICS

## Escape review

Not a bug fix.

## Gates

GATES

## out/* + fixtures

Byte-identical.

## Notes

**Clashes**
- #6441 (exact brand color) and #6216 (off-white page) may add rows to these pages. A new row says whether it's changed through `Item.changed`.
- #6430 and #6468 edit `chrome.css`, in their own rules.

**Not checked:** inside Figma, and a screen reader.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Fv9GbFDi5yRFuiMwtnonfS
