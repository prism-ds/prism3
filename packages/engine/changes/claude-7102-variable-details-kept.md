---
engine: patch
---
Theme keeps a description, scopes, a web code name or a "hide from publishing" switch somebody set on one of Prism3's variables, and its result names the variable (#7102). Before, each run put them back and said nothing. In a file last written by an earlier version, the first Theme can't tell whose a difference is, so it writes Prism3's and names those variables.
