## (2026-12-29) — An older file of a brand with Arabic isn't asked about when nobody changed it (#6905)

**What changed.** `older-file.ts` no longer compares the percentage of a line height or letter spacing that is linked to a variable. The link and the variable are still compared.

**The cause.** Arabic, not two brands. With `scripts.arabic` on, every text style links its line height and letter spacing to a variable, and Figma reads such a field as pixels (#1356). The value record's print was taken with the percentage Theme wrote before the link, and that percentage is nowhere in the file. So every text style of an untouched file failed its print, and the first Update file asked. A file themed by the real 12-23 build (`017e8ae2`), read by today's check, had 51 text styles that didn't match in one brand and 52 in two. Without Arabic it had none, in one brand or two.

**Why the tests passed.** The stand-in file kept the percentage after the link. `file-shim.ts` now gives pixels there, as Figma does, so every suite over it does too.

**The percentage is taken from today's rows, the style's own first.** A style this version names otherwise has no row of its own, so any row's will do. That lets nothing by: a value typed by hand takes the link off, a link moved to another variable has another name, and a variable's own value is compared by itself.

**A link is known by its variable, not the variable's name.** The review of this PR linked a style by hand to a variable of the same name in a copied collection. The check saw the name it wanted, compared Prism3's own variable, and Theme put the link back with no question. `main` did that already for a font family in a brand without Arabic. A link now counts only where it goes to the very variable the record's value was compared with. The collection's name isn't enough, since Figma lets two collections share one.

**What it still can't tell.** If a later version gives a Latin line height a percentage no row has today, an Arabic file from before the stamps would ask once.
