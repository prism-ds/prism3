---
engine: patch
---
The read-back checks now report an alias whose target is no longer in the file. `verifyReadback`, `verifyFloatReadback` and `verifyTypographyReadback` name the variable and mode that hold it, a tinted wash's opacity included, and fail; before, they skipped it and passed the file. In a file with two brands, each brand's own font and size rows are checked for it too. No token name or value changes.
