## (2026-12-28) — Switch row can be right to left (#6818)

**What changed.** A brand can list `switch-row` in `rtlComponents`. It gets `rtl/switch-row`, 4 variants, and a hidden
`_rtl/switch-control`, 16 variants, so thirteen components and their parts come to 421 variants, from {{ENGINE_VERSION}}.

**The row mirrored already; its switch did not.** `rtlSets` points a nested name at a right-to-left set only for a listed
component or one of `RTL_PARTS`. Listing the row alone would have traded the label and the switch and left the thumb on the
left-to-right sides. Switch control is now one of the parts. Checkbox control and Radio control stay as they are, since they
look the same from either side.

**Parts are cut to the right-to-left states too.** Before, a hidden part was built whole; Field label and Field message have
no other state, so they are unchanged. Switch control would have come with hover, pressed and focus, which the row's set
doesn't offer elsewhere.

**No executor change,** so no executor revision. The thumb's side is its track's alignment, which the mirror already swaps.

![Switch row beside its right-to-left set, and the hidden control, light and dark](../../assets/6818-switch-row-rtl.png)

Drawn in Chromium from what the plugin builds in the stand-in host, with Prism3's colors. The text is in a system font, not
the brand's.
