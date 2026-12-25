## (2026-12-24) — The replace question says when its safety download fails (#6258)

**What changed.** With unsaved edits, **New project…** offers two downloads before it replaces the brand. If a file can't be made, the question says so, in Export's words, under the downloads and above **Replace brand**. Before, it said nothing.

**How.** Both downloads run through `runExport` under one key, so the line is about the last one pressed. It goes when a download works, or when the question closes.

**Start.** The issue says Start's own confirm offers the same downloads. It no longer does.

**The brand it writes (#6565).** After a saved brand that didn't open, the question names the example on screen, but **Download design.md** wrote the file's own brand, or nothing where it couldn't be read. It now writes the brand on screen, as **Download tokens** does. The Export page still writes the file's brand there, which is the one worth rescuing.
