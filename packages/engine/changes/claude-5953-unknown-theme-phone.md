---
engine: patch
---
Below 768px, an element whose `data-theme` the token CSS doesn't know keeps the type of the brand it sits in, instead of taking the file's own brand's (#5953). Only a file whose added brand or mode sets its own type size, weight or slant changes, which among the shipped brands is Prism3 with Brand B: its phone rule names its themes instead of any `[data-theme]`. No value changes.
