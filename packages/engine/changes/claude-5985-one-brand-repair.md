---
engine: patch
---
**A brand saved in an older shape is repaired the same way everywhere (#5985).** `repairStoredBrand` is one function for every surface that reads a saved brand. The plugin's panel already repaired seven older shapes, and its main thread only three. So a file could open cleanly, then fail in Clean up, lose the contrast column in its style guides, refuse overrides, or build components partly from defaults. The four it now repairs on both sides are an empty link list, a link list without body and caption, an anchor for a button set the brand doesn't have, and an anchor step off its ramp. `repairStoredBrand` replaces `migrateIconNames` and `raiseMinViewport` in the package's main entry. No token name or value moves.
