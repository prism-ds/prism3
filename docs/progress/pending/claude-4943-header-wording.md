## (2026-12-05) — The Animation styles header names its style-guide-only rows (#4943)

The owner chose option A on #4943's header question. The Animation styles header now reads "32 animation styles in this file, 3 style guide only". Both numbers come from the table's own rows. The first counts the rows that carry a style, as #4952 made it. The second counts the rows whose Plays cell says "Style guide only": State/hover, State/pressed and State/pressed/release. When no row is style guide only, the header keeps the plain sentence, "N animation styles in this file". The effect and gradient tables are unchanged.

`planAnimationStyles`'s doc comment sits above its function again. #4951's Plays-label helpers had landed between them.

**Test.** Section 45 of `test-style-guide.ts`, hand-typed, plan and drawn header:
- `45 #4943 count`: "32 animation styles in this file, 3 style guide only" over 35 rows.
- `45 #4943 count, none style guide only`: a file whose hover and press patterns each hold a style reads "4 animation styles in this file" over 4 rows.

Dropping the second clause, and counting it from the unfiltered style-guide list, each fail by name.

**No executor bump.** The style-guide drawer isn't reached from `write-components.ts`.
