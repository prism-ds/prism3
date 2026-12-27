# prism3-rebind — Prism3 as a published library

Part of the `prism3-rebind` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## 8. When Prism3 is a published library, not local

**Check for a local Prism3 first. In a file that holds Prism3 locally, never import its published twin
by key, because local always wins.** Call `figma.variables.getLocalVariableCollectionsAsync()`: if it
holds Prism3's collections (`core`, `type-sets` and the rest the plugin materialized), the file holds
Prism3 locally. Use sections 1 to 7 and the file's own mains, styles and variables, and skip this
section, even when Prism3's published library is enabled in the file too. An import by key returns the
library's remote twin, and everything placed from it then points at the library instead of the file. The same
goes for a main or a variable reused from an existing instance: reject it if it is `remote` while a local
twin of the same name exists (section 4).

Sections 1 to 7 hold unchanged: attached components, fonts checked first, the rogue-binding audit. What
changes is how Prism3 gets into the file, and how you tell it from the legacy library. Wherever this
skill says "remote" to mean legacy, read "remote, and not one of Prism3's keys".

1. **The library must be enabled in the file first, by a person.** The plugin API can't enable one, and
   `figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync()` lists only collections from
   libraries already enabled. If Prism3's collections aren't in that list, stop and ask the owner to
   enable the library. Don't read an empty list as "no variables".
2. **Collect the keys; the mapping table's Prism3 side is a key.** Variables: list the collections
   (`name`, `key`, `libraryName`), then `getVariablesInLibraryCollectionAsync(collection.key)` for each
   Prism3 collection. Those are descriptors (`name`, `key`, `resolvedType`), not variables, so keep
   `resolvedType` in the row to catch a color row mapped to a number. The plugin API has no listing of
   a library's components or styles from the consuming file: read each component set's, component's and
   style's `key` in the library file itself (read-only; `component-keys` lists the sets and components),
   take them from the owner, or find them with
   a design-system search the bridge offers. A component manifest in the library file (section 2) lists
   each published set's `key`. Treat a key found by search as unconfirmed until its
   import succeeds (step 3). Judge what a set offers (ratios, sizes, states) from its variant
   properties (`componentPropertyDefinitions`, or its `children`), never from its description, which
   can be stale, before calling anything a gap (section 6).
3. **Import everything in the table before the first screen, in its own step.**
   `figma.variables.importVariableByKeyAsync(key)`, `figma.importComponentSetByKeyAsync(key)` (a set;
   place from its `defaultVariant` or the variant the row names), `figma.importComponentByKeyAsync(key)`
   (a standalone component), `figma.importStyleByKeyAsync(key)`. Each rejects when nothing is published
   (or, for a style, no style exists) under that key, or the request fails: catch per key and report it as a failed table row, not a failed
   screen. Imported mains are remote and read-only; override on the instance, never on the main.
4. **Import before you bind.** `setBoundVariable` and `setBoundVariableForPaint` take a `Variable`, and
   a library descriptor isn't one. Bind with the object `importVariableByKeyAsync` returned. For a
   breakpoint mode, take the collection from an imported variable
   (`getVariableCollectionByIdAsync(variable.variableCollectionId)`) and pass it to
   `setExplicitVariableModeForCollection`; read its `modes` rather than assuming names (section 3).
5. **Tell Prism3 from legacy by key, against the whole library, not the table.** The table holds only
   what the design mapped to. Prism3's own internals (the icon inside a button, the variables and
   styles a component binds inside itself) are not in it, and would read as legacy. Build the set of
   Prism3 keys from the library: every variable key `getVariablesInLibraryCollectionAsync` returns for
   each Prism3 collection (a variable is Prism3's when its collection's `key` is one of those
   collections' keys; a hidden collection lists no descriptors, so take its key from
   `getLocalVariableCollectionsAsync()` in the library file), and every component, variant and style key read from the library file or from
   an imported set's `children`. An instance is Prism3's when its main component's key is in the set,
   a style when its `key` is. Resolve a binding's alias with `getVariableByIdAsync(alias.id)` to read
   the variable's `key` and its `variableCollectionId`. Everything remote outside the set is legacy,
   and goes to the same detach guard and audit as before. Never decide by name, and never run the
   detach guard on a node inside a Prism3 instance (section 1).
6. **Fonts: same check, run after the import.** A library component's fonts are known only once it is
   imported. Import first, then compare the `fontName` of each imported text node with
   `figma.listAvailableFontsAsync()` before the first placement.
7. **Only published work is importable.** A change the Prism3 owner made in the library file can't be
   imported until it is published, and the consuming file takes the update in the Figma UI. If a screen
   needs something the owner says is fixed, check it was published and accepted before calling it still
   a gap. In the library file, `getPublishStatusAsync()` on a component, style or variable says whether
   it is unpublished, current or changed since it was published.

Log the library's name, every key imported, every import that failed and its reason.
