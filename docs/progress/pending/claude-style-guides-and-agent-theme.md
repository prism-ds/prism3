## (2027-01-01) — Three approved plugin fixes land as one, at one executor revision (#5961, #7045, #7050, #6494, #7075, #7097)

**What changed.** #7114, #7123 and #7116 each asked for the next `EXECUTOR_REVISION`, so each merge would have sent the others back. They land together at 138, which names no set. Each fix keeps its own entry and change note.

**Why / what a diff cannot show.** They were reviewed apart, so a new section of `test-style-guide-page.ts` (`together/…`) makes one edit each protects in one file, then has an agent send a theme and draw the style guides twice, through the real agent link. The limit of 225 reads a row in `test-style-guide-sheets.ts` holds unchanged: #7123's last commit had already saved the read the two needed.
