## (2026-12-26) — A medium Arabic label stops at 14px, and the brand is told (#5730)

**What changed.** A brand that sets `typography.scripts.arabic.sizes.label.md` under 14px gets 14px, in Figma and in the token files, with a note that says so. Studio shows it as a warning under the Arabic font. Everything that uses that label takes it: medium buttons, tabs and the sign-in button.

**Why this one size.** Google publishes its sign-in button's words at 14px, and since #5730 they follow this label. The owner chose to stop the label itself, not Google's words alone, so the three providers keep matching. No Latin label size can be set by a brand, so Latin has no such case.

**Where it is held.** `checkScripts` settles the size once, on the resolved theme, so both emitters read the same number. The brand's own file keeps the number it set: the warning goes away when someone changes it there. Other sizes are untouched on purpose, small and large labels included, and a test holds that.
