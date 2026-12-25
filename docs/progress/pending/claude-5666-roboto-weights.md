## (2026-12-24) — Roboto keeps a 200, a 600 or an 800 (#5666)

**What was wrong.** `KNOWN_WEIGHTS` listed Roboto's old static cuts, 100, 300, 400, 500, 700 and 900. Google Fonts ships 100 to
900, so a derived 200, 600 or 800 was moved to a neighbor, and Studio's Type page turned those picks off.

**The other faces.** Each face in the list that Google Fonts carries was compared with its metadata on this date
(`fonts.google.com/metadata/fonts`), and so was each face marked as having no italic. Only Roboto differed. DM Sans and Nunito
also have a 1000 there, past the CSS ladder, and it stays out as #5514 left it. Clash Display, Helvetica, Helvetica Neue,
Arial, Georgia and Times New Roman aren't on Google Fonts and weren't checked.

**The trap.** The #5224 tie test needs a listed face with a gap of two equal halves. It used DM Sans, then Roboto, and each
turned out to have no gap. It uses Lato now, at 800, between its 700 and 900.
