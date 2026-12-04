---
engine: patch
---
Spec panels draw their color tables legibly (#4883). Each color cell, value cell and row hugs its height, so a row is one line tall and a value cell shows its swatch and hex whole instead of clipping them to a 1px strip. A member that binds no color on its own layers no longer gets a table that reads "Same as rest" with no rest to compare against (owner decision Q4883.1 B): one line under the Color section's intro names those members, or counts them when there are more than five, and when every member binds nothing the section says so in one line, pointing to the nested parts' own tables where the set nests any. A state that binds exactly what rest binds still reads "Same as rest". Every spec panel drawn before this reads as due again.
