## (2027-01-02) — A damaged record stops no update (#6968)

`holdNames`, added with #7187, parsed a turned-off variant’s record with nothing around it, so one damaged record ended
Update file before it wrote the set, on every later run. It now leaves such a record as it is, which is how every other
reader takes it: the size is kept, as a variant with no record.
