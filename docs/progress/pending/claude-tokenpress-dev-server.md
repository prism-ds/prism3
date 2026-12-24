## (2026-12-23) — TokenPress exports any text and any token name, and the Studio development server answers any address

**What changed.** TokenPress writes text CSS would misread, such as "One; two" or "Don't", as a CSS string, and keeps a mode's name on its line in the header comment. A token exports whatever its name is, `constructor/size` included. A collection whose file can't be written is named in the export summary, where the summary used to say the export succeeded. The Studio development server answers 400 to a `/docs` address it can't decode.

**Why / what a diff cannot show.**
- **Ordinary files export the same bytes.** Text that already is one CSS value (a label, a font stack, `rgb(…)`) is written as it was. Quoting every text value would have been simpler, and it fails eleven tests.
- **The names had two places to go missing.** The nesting looked a name up on the object, and the merge the CSS format reads did the same. Both now read and write an object's own keys only (`own-keys.ts`).
- **The summary line is DRAFT**: "Couldn't export 1 collection(s): …".
