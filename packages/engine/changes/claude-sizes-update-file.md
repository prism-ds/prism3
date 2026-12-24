---
engine: patch
---
Plugin: Update file removes the sizes a brand turned off with `componentSizes` (#5556). They are listed under **Sizes
turned off**, counted apart from deprecated variants, and removed only when **Remove sizes turned off** is checked and
nothing in the file uses the size. A size in use stays, marked deprecated, with a list of where it is used. So does one edited, added to or placed while the update runs. So does one whose record can't show whether a person edited it. Turned back
on, a size that stayed is adopted and loses its mark, and one that was removed is built fresh. Files that use the
published library can't be checked, and the row says so before anything is removed.
