## (2026-12-24) — Components' search counts sets as sets (#6350, part of #5484)

**What changed.** On Components, the line beside the search field counted component sets as settings ("2 settings match"). It now counts what the list shows: "3 sets match", "1 setting matches", or "2 sets, 1 setting" when both do. With no match it reads "No set on this page matches". Every other page's line is unchanged. The new words are DRAFT, for the owner.

**Why / what a diff cannot show.** The page reported one number, its rows and its settings added together, and a family of two sets was one row, so the number was wrong as well as the word. The page now reports the two apart. When both match, the line leaves "match" out: at 760 the full sentence squeezed the field until the word typed in it was cut. The shared settings card still counts once however many of its settings match, as before.

Studio's web page grows by 148 bytes gzipped.
