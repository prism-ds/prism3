---
engine: patch
---
Plugin: Update file offers a set when a newer Prism3 draws it differently, even if its settings and the version number are the same (#5879). Before, a change like that waited for the next version, and could be missed for good. The file now records which build of the plugin drew each set. After you change to another build, the first opening takes a moment longer, because each set is compared. No committed artifact moves.
