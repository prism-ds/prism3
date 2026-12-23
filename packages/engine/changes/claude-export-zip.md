---
engine: patch
---
In Studio and in the plugin, an export of more than one file downloads as one ZIP: `<brand>.tokens.zip` for the token files, `<brand>.shadcn.zip` for the shadcn/ui theme and `<brand>.component-specs.zip` for the component specs (#4303, owner decision #2425 A). An export of one file is still a plain file. The files and their contents are the same as before, and the same export always gives the same ZIP, byte for byte. No emitted artifact changes.
