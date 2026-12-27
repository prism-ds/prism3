## (2026-12-27) — The pale steps sit where their names say, and the tertiary border matches a field's (#3928, #6691)

**What changed.** `ramp.ts` places 050 at CIE L* 95 in every generated ramp, and the steps after it space out evenly (Q-VB2 B).
`border.tertiary` clears 3:1 on the surfaces a field's resting border does (Q-BT1 A): neutral 450 in light, where it was 500.
On a white page `foreground.secondary` and `foreground.tertiary` are 100 and 150 (2B). Prism3's card border goes from 050 to 100.

**Q-VB1 was withdrawn while this was open.** The default brand's light page stays white, so the 2026-12-08 decision on #5185 stands.
On the white page, 050 alone took the selected segment to 1.06:1 from its track. That is what 2B answers.

**Ref Legacy.** Its red 150 and 200 and its amber 150 went over the 3.5 bar (3.95, 3.70, 3.74) and are now in `KNOWN_OUTLIERS` with
their own ceilings (1A). Their lightness is closer than before, 85.0 against 84.9 for red 150; what is left is color strength.

**When 050 gives way.** A base color on 025 that is nearer 050's lightness, or one on a later step that is lighter than 050, leaves
050 on the old line. Without that, two steps share a color, or a base placed far from its own lightness throws.

**The remap matcher's first guess is right a little less often.** `test-remap-match.ts`'s two floors go from 92% to 91% and from 85% to
84% (measured: 92.53 → 91.75 and 85.95 → 84.02). The matcher didn't change. A field's border and `border/tertiary` are one color in
light now, and it offers plain page roles first. The right role is in the first three as often as before.

**Link states in dark.** On four made-up test brands two states are closer than the usual limit: resting to hover on the two palest (3.28 and
3.16, limit 4), and pressed to visited on two more (4.47 and 5.01, limit 6). The owner accepted it (#6691, 2026-12-27), so each has its own limit, typed by name.

**For whoever re-verifies.** Most typed values that moved in `test.ts` are palette steps lighter by a unit or two of L*. The three rules
each have an arm tagged `#6691` or `#3928`, with typed hexes and surfaces.
