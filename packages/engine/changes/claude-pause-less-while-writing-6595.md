---
engine: patch
---
Update file hands control back to Figma less often while it writes a set, after 200 ms of work rather than 50, so a large update spends less of its time waiting. Figma can take up to 150 ms longer to answer a click during that time. Stop works as before, at the end of the set being written.
