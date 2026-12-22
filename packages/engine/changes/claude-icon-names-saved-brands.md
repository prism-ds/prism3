---
engine: minor
---
Studio and plugin: a brand already saved with one of the 23 removed icon names opens again (#5729). Each old name in its `icons` block, in the keys and values of `map` and in the keys of `glyphs`, becomes the name that replaced it, and a note says which names changed. If the brand also sets the new name, that setting stays and the note names the one left out. This replaces the advice in the note for #5131 to correct a saved brand by hand. Opening a brand writes nothing: in a Figma file, Update file saves the new names; on the web, the next edit does. A new or imported brand that uses an old name is still refused, with the name to use. The engine exports `migrateIconNames` for this. No committed artifact moves.
