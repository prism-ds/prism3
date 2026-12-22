## (2026-12-22) — Kept hand edits name every setting in plain words (#5685)

**What changed.** The line that lists what kept hand edits hold back printed Figma's own key for any change that was not a paint or a bound value: `counterAxisSizingMode → AUTO`. It now reads `height → hug contents`. A side is named from the layer's own direction, so the same key reads `width` on a column. `changeWords` (`apps/plugin/src/update-apply.ts`) has a word for each setting (`PLAIN_FIELD_WORD`), and its values use the words Figma's panel does.

**The leak was wider than the issue.** Measured from the plans, 55 fields can reach that line, and nearly all of them printed a key, a host constant or raw JSON: `clipsContent → clipsContent true`, `minWidth → minWidth 120`, `paddingPx → {"paddingTop":9,…}`. All of them have a word now. A field that gains no word later is named by its layer alone, as the verdict's other kept-edit clause does, never by its key.

**The check reads the plans, not the word list.** `kept report/plain fields` walks every definition's plans for each field the readback compares and every value given to it, so a new field with no word fails by name.

**One setting a side.** Figma stores a side in two fields, so a layer could read both `width → fill container` and `width → fixed`. Where a layer's held changes fill a side, its sizing mode is now said as that fill, once, so the count matches Figma's panel. The hand edit is still kept and reported (`kept report/one word a side`).

**Two places still show a key.** A set whose kept edits were recorded by an earlier version keeps the old text in its record until those edits are resolved. The check's own difference lines (`Prism3 expects AUTO, the file has FIXED`) are a separate line with their own draft wording, and are not changed here.

**Wording is DRAFT** for the owner. No engine change note: only the plugin's text changes.
