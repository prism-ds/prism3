---
engine: patch
---
The CLI paste path's variable passes now report `codeSyntax` as the number of code syntaxes the host wrote (#4784). Before, each pass counted every variable with a shipped name, so a refused write was still counted and a second paste over a themed file reported the full count again. Now a variable that already holds its value, a refused write and a variable with no shipped name count 0, and a refused write is still named in `misses`. This corrects the #4741 note, which called the count the number stamped. No emission changes.
