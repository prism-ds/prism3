## Summary

PR 2 of Theme's Color and Type redesign (Q-CT3 A). Rows lead with their plain name, and the token name moves one step away, with Copy. Refs #5484.

## The change

- **No row on Color or Type draws a token name.** About 180 lines of small mono text leave the pages.
- **A row that opens** (a color, a size, a weight, a line height) has its token at the foot of what opens, with **Copy**. The panel's title is the plain name.
- **A color row that opens nothing** (a wash, a focus ring, the scrim, the shipped glass, an icon that follows its text) has the token behind an ⓘ beside its name, with **Copy**.
- **Every other token** is in the preview's list, where a press on Color copies it.
- **No setting moves or goes.** I ran #6475's settings test on this branch: SETTINGS_LINE

- [x] Progress fragment: `docs/progress/pending/claude-5484-plain-names.md`
- [x] Engine bump: none owed, because no engine source changes. One retired test arm leaves `packages/engine/test-arms/`
- [x] Reader summary: nothing a reader of a component set would notice
- [x] Reuse: the pickers, the ⓘ and the preview's copy button. `tokenLabel` stays for Motion and Layout

## Words for the owner (DRAFT)

| Was | Now (recommended) | Another version |
|---|---|---|
| Brand ink | Brand text | Brand-colored text |
| On brand (a text color) | Text on brand | Text on the brand color |
| On-fill text | Label on fill | Label on the button |
| Follows text.primary | Follows primary text | Matches primary text |
| display.3xl · 160px | Display 3xl · 160px | |
| Not above title.lg (28px) | Not above Title lg (28px) | |
| (new) | Copy, and Copied | Copy token |

**Q-CT19 Do Motion and Layout follow?** Their rows still show the token under the name.
- **A (recommended).** Yes, in one small PR after #6468 lands, so Theme reads the same on every tab.
- **B.** No, only Color and Type.

**Q-CT20 What do we call "Inverse"?** It's still on these pages as a heading and in names like "Inverse primary".
- **A (recommended).** "On dark sections", as the drawings say, in the settings and the preview together. In Dark mode those sections are light, so that heading would read "On light sections" there.
- **B.** Keep "Inverse".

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
- #6468 (Motion) edits `chrome.css`, in its own rules. Motion's rows are unchanged here.
- #6441 (exact brand color) and #6216 (off-white page) may add rows to these pages. A new color row needs a picker or `tokenNote`, and section `5484-names` names it if it has neither.

**Tests that changed because the page did.** The checks that read a token under a Color or Type label (QA-B2, #3106, #4811, #4187) now read the row's mark and hold that no token is drawn. #2217's arm is retired: it placed the token on a stacked label's line, and no row does that now.

**Not checked:** inside Figma, and a screen reader.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Fv9GbFDi5yRFuiMwtnonfS
