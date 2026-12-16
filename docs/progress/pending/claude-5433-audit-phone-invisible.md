## (2026-12-15) — Rebind audit: "Phone" is a breakpoint word, and an invisible paint is not a raw color (#5433)

Found in a rebind run (#4617): the consistency audit split "X / Desktop" and "X / Phone" into two pages, so checks 2 and 3 never compared their widths, and check 4 reported a 0%-opacity stroke four times.

- **`skills/prism3-rebind/consistency-audit.js`:** `phone` joins the mobile words, both in the classifier and in the strip that forms the page key. Check 4 skips a paint whose `opacity` is 0, beside the `visible: false` skip it had. A paint at any other opacity is still read.
- **`SKILL.md`** lists `phone` among the mobile words, and says check 4 does not read a hidden or 0%-opacity paint.
- **Test:** a new `#5433` section in `apps/plugin/test-consistency-audit.ts`. It has three pages, one with a `Phone` frame and a price pairing drift, and dividers carrying a 0%-opacity stroke, a 0%-opacity fill, a hidden stroke and a 50%-opacity raw stroke, and a filter button instance whose root carries the 0%-opacity raw `#000000` placeholder stroke that the filled and text members of 21 component sets keep (#4599; owner scope, 2026-12-15). Only the 50% stroke is reported.
