---
engine: patch
---
`score-consumption` no longer reads a name built in code as an invented token (#5600): a captured name that ends in `-` or is followed by `${`, and a `${hds.x}` placeholder, are skipped, and the report states that limit. A folder with no token reference still exits 0, and its report now says only that nothing was checked, without the closing "No invented token names." line. Wording is DRAFT (#5600). `CONTRACT_VERSION` is unchanged.
