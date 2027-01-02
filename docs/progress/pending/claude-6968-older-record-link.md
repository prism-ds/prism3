## (2027-01-01) — A renamed property in an older record is not a hand edit (#6968)

Search field's large size, turned off, was kept as "edited by hand (12 variants)". The lookup named `refs` on the value
text, and the likely cause given was that the record predated the link. It does not reproduce that way: a record with no
link there already reads clean (#6175), and it would differ in the text's words as well as in `refs`. A record naming the
property `value`, its name before #5577, reproduces the file's line exactly: 12 variants edited, 28 kept. A size turned
off is not recorded again, so its record keeps the old name for good.

### The fix
`withLateLinks` already proves a difference is Prism3's own by rebuilding the layer without the planned links and
comparing with the record. It now also tries each planned link under a name the rename ledger says the property had.
So it covers every `property-rename` row, not Search field's. A link the plan doesn't make on that layer is never tried.

### What it took away, and had to be put back
After writing a set's properties, an update records its variants again, but leaves the old record on one a person
changed meanwhile. That old record read as edited because it named the property's old name, whatever it held of the
change itself. With the name forgiven, a change the record can't show was read as nobody's and the size removed
(`property/edited inside`). The update now marks such a record `asNamed`, and its links are compared as written.

Review then found two ways that mark could be lost, each ending in a person's variant removed. The next change of the
record's format rebuilt the record without it (`upgradeRecord`). And it was put down one variant at a time after the
rename, so a run stopped between the two left none. It is now put on every turned-off variant linked to a renamed
property in the same turn as the rename, and comes off as each is recorded again.

Not closed, because nothing in a file says it: a variant an earlier version left on its old record, after somebody
changed it during that update, reads as one nobody touched, as it would with a record under today's names.

### For whoever verifies this
- The real file's record was not read. The proof is the stand-in giving the same counts.
- `test-renamed-link.ts` records the variants with the shipped writer while the property has its old name.
- Dropping the "plan makes this link" filter fails only on a link a person ADDED: a link they moved to another property
  reproduces no record either way.
