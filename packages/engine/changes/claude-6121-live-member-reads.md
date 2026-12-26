---
engine: patch
---
Building or updating a large component finds each variant where it last was, in place of reading the set's names from the top every time (#6121). Button asks Figma for about 950,000 fewer layer names. A variant somebody renames, moves or deletes during the build is looked for again by name, and a copy of one is no longer taken for the variant the build was working on. No set is redrawn for this, and no emitted artifact changes.
