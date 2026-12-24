## (2026-12-23) — Remap in the plugin's left rail: choose, scan and see what isn't from the brand (#5563)

**What changed.** A seventh rail area after Docs, plugin only: the scope control with the page's frames beside it, a scan with Stop, and a found list by category. Below 466px the area tiles tighten from 53 to 45px with 20px icons, the rail's last step, so seven areas, Agent and More fit at 380 × 420.

**Development builds only, by a flag that was already there.** The page can't match or apply yet. `PRISM3_DEV` is false in both releases, so esbuild drops the rail entry and the page, and `lint-release-bundle.ts` holds that by two markers. The alternative, a hidden tile, would have shipped the code and left the proof to a test that opens the panel. The cost: the browser suites open the development build, so their rail lists now name seven areas while a release draws six.

**Layers are counted once.** The drawing's "355 layers" of a 212-layer frame came from adding up each value's layers. The list says "uses" for that sum, and "layers" only for a number of different layers, never more than were read, and a line under the list says what a use is. A test holds it on a scan where the sum is nearly three times the count.

**Which values are the brand's is decided on the main thread.** Prism3's styles carry no root in their names, so a local style is the brand's only when its name is one the theme writes. The plans that know those names are the plugin's writers, which the panel does not bundle, so the scan's answer carries the ids.

**What Remap does** is a line under the title until a scan, then an ⓘ beside it, and always the ⓘ in a window under 520px tall (S3 A, S4 C). Both are drawn and one is hidden, so a resize needs no redraw. The page asks for the window's height itself: the chrome stylesheet refuses a raw length, media queries included.

**The found list says only what is true (review of #6184).** The share reads 100% only when every use is on the brand, and 0% only when none is. When every value sits on layers that are left out, the list names why and gives no share. That is asked of the values, not the layers: a plain frame around instances is itself readable, so "every layer is left out" would have missed the common case. A tick counts only the layers it can bring in.

**A release carries none of Remap's styles or messages either.** By the time this merged, `main` was 1,322 B under the panel's ceiling and Remap took 3,065. The build step that leaves the plugin's rules out of the website (#6269) now takes class families for each build: `DEV_ONLY`, Remap's, goes from a release and from the website. The rail's tighter step became a class of that family, because only a seventh area needs it. When Remap ships in a release, those rules come back and the panel needs about 2.4 KB of room.

**Left for the next parts.** The step line, the match and its preview, Apply and History. 