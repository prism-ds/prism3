## (2026-12-21) — DM Sans is listed at 100 to 900 (#5514)

`KNOWN_WEIGHTS['DM Sans']` held the old static cuts, 400, 500 and 700. Google Fonts' family metadata lists 100 to 1000, each with an italic; 1000 is past the CSS keyword ladder, so the list stops at 900. `regen` moves no committed artifact: the one committed brand on DM Sans (Prism3) ships its headings on `max` at 700, a weight the old list had.

**Arms that leaned on the gap.** The #5224 tie arm moves to Roboto, listed without 600. The Studio's heading sample and disabled Ships boxes used the default theme's display face as their face with gaps; they now load Prism3's brief with display and title on Helvetica, in a case of their own, so they no longer depend on which face the default theme picks.

**Font loading.** The Studio's loader (`ui/web-fonts.ts`) already asks Google for all eighteen cuts, 100 to 900 upright and italic, and Google answers that request for DM Sans with all eighteen. Nothing else ships a font link for a brand face.

**Left for later.** Roboto's list is stale the same way (Google now lists it 100 to 900). Correcting it moves the tie arm again (#5666).
