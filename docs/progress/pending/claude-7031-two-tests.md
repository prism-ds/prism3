## (2026-12-31) — Two checks the reviews of #7003 and #7004 asked for (#7031)

Both cases could break with every check green. One posts Update file, loads another brand, then reports the run as
written: only the posted brand is the file's (#6605). The other picks both Hover and Pressed on a Solid hover fill and
reads Pressed's "Automatic is …", which keeps the picked Hover (#6603). Tests only; neither found a fault.
