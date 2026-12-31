## (2026-12-30) — The token download says which brand each overlay is (#6232)

A file with an added brand downloads one overlay per mode, and the handoff files carry no `$extensions`, so only the
file names said whose each was. Studio and the plugin panel now add `<brand>.brands.json`, the list the CLI and
`export_theme` already write (`treeBrands`). A file with one brand downloads the same files as before.

`treeBrands` is now exported from the engine's root entry, since surfaces import nothing deeper. No engine output
changes. The committed `prism3` brand has an added brand, so both export tests compare the new file with
`out/prism3.brands.json` byte for byte.
