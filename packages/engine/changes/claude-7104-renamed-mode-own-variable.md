---
engine: patch
---
A variable mode somebody renamed in Figma keeps updating under the new name (#7104). Before, Theme added a second mode beside it, and the layers set to theirs stopped following the brand. Right-to-left sets find a renamed Arabic mode too (#7144). In a file last written by an earlier version, Theme can't tell which mode was renamed: it adds the mode as before and says so. And a variable somebody made under a name Theme writes is no longer written over (#7105): Theme stops and offers Skip or Rename, as it does for a style.
