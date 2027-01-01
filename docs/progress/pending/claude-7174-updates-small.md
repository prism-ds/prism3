## (2027-01-01) — Theme asks nothing in an untouched duplicate of a file (#7174)

Theme keeps, beside the saved brand, a print of every variable and style it wrote, by id, and asks before writing over
one that moved. A duplicate of a file gives its styles new ids, so each of Theme's styles read as one it had never seen.
The print now also holds each style's kind and name. A style under an unknown id is matched to the one of its kind and
name that has gone, and compared by value as before.

- Item 1 of the issue is wording and is the owner's: options are on the issue.
- Items 3 and 4 are left. Neither is a line or two.
- Not checked in real Figma: whether a duplicate also changes variable, collection or mode ids. The report names style
  ids only. A duplicate that changed those too would still ask.
- A print from before this change holds no names, so such a file asks once, as today.
- The same cause reads every style guide table as hand-edited (#7173), which is not touched here.
