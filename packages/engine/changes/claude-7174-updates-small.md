---
engine: patch
---
In a duplicated file, Theme no longer stops to ask whether the variables and styles are still the saved brand's when
nothing in them changed (#7174). A duplicate gives every style a new id, so Theme now also knows its styles by name. A
style a person changed still asks. A file last written by an earlier version asks once more.
