---
engine: patch
---
Plugin: a build now records Icon in the file's as-built record, as it records every other set (#4899). Icon is built as separate components, not as one set, so the build's record step skipped it. On a new file, after Set up file, Theme and a component that uses Icon, Update file showed "1 set not checked yet: built before Prism3 kept a record". Update file now reads Icon as up to date there. No committed artifact moves.
