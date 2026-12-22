## (2026-12-22) — Studio: a custom mode's surfaces edit in place, Reset skips a brand the store refuses, History's day labels keep up (#4274, #5509, #4560)

**What changed.** Three defects from #5057.

- **#4274 (owner decision O3 C).** Previewing a custom mode, Background fills and Contrast's floor are editable and write that mode's own `surfaces.<name>`. The read-only line under the group is gone, because it is no longer true. An added brand's modes are custom modes too, so they edit the same way.
- **#5509.** Reset to last save asks the engine about the file's brand the way the store's rebuild does (`assertEngineTakes`). A stored brand the store would refuse is no last save, so Reset returns to the last load. When the last load is that same brand (the file opened on it), Reset puts its levers back and keeps the last good theme on screen. Before, `resetToSaved` named the refused brand as its own fallback, and threw.
- **#4560.** History repaints when it is shown, so a run from yesterday is no longer under "Today" after midnight.

**Why the restore still checks less (#5509).** The issue asked for three writers to move to `assertEngineTakes`; only Reset did. The `restore-input` reduce and the restore-failure reason ask `brandTheme` alone on purpose. A file's brand that only the resolution refuses then loads as `unresolved`: writes are off, Export holds the brand, and an edit that fixes it turns them back on (#1989, #1994). Asked the stricter way, it would be `rejected`: the demo on screen and nothing in the panel to fix. `engine-takes.ts` now says so.

The issue says no legal brand reaches the gap. That is true of a refusal only `resolvePreview` makes, but `brandTheme` alone also takes a brand `resolveAllModes` refuses, such as an override on a page background. #5509's arm uses that brand, so it needs no stand-in.

**#4560 as it is now.** The issue describes a bare clock time. Since #5198 slice 5 a row shows the clock under a day label, so the stale part is the label. A History tab left open across midnight still waits for its next repaint.

**The plugin's Apply (#4274's open point).** `test-write-brand.ts` L applies twice and reads the file back. A plain custom mode's new page lands on its own `color` mode; an added brand's lands on its mode of the dark twin. Light, Dark and the house brand do not move.
