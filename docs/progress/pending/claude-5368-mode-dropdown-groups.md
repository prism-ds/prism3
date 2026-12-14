## (2026-12-14) — Studio's mode select groups its modes by brand (#5368)

**What changed.** In a file with an added brand (#4472), the mode select (the fallback the header shows when the radios don't fit) groups its options under each brand's name with `<optgroup>`. The file's own brand is headed by the name the brand switcher shows, an added brand by its slug read as words ("Brand B"). Every mode keeps its full label under its heading ("Brand B Light"), owner decision A on #5369: a closed select shows only the chosen option's text, so a shortened "Light" read the same for both brands, to the eye and to a screen reader. The headings are existing strings (`shownName`, and `customModeLabel` of the brand slug), so no new words. A one-brand file shows no heading. The radios are unchanged: they stay flat with their full labels, since the issue covers only the dropdown.

**Built in** `apps/studio/src/state/mode-label.ts` (`modeGroups`) and `apps/studio/src/shell/preview.ts`.

**Tested by** test-chrome section `5368`: at 1280 and 380 the default theme's select reads Prism3 (Light, Dark, HC light, HC dark) then Brand B (Light, Dark), and Aurora's select has no heading. Mutation: the select drawn flat again fails both widths by name.

**Right to left.** `<optgroup>` follows the document's direction natively; RTL is deferred (#4823).
