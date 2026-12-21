---
engine: minor
---
A brand can choose which sizes each component keeps, with the new optional `componentSizes` field (DRAFT name): a list of sizes per component id. Medium is always kept. The other sizes build no design-file member and leave that brand's component export, so its docs and `.ai.json` list only the brand's sizes. Every size token stays, so neither contract version moves. A size another component nests is kept for it: Button small stays for Toast, Banner and Password field, with only its text members. With the field absent, every output is unchanged.
