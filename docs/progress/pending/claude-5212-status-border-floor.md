## (2026-12-09) — Status borders rate against the contrast floor, and field borders stop counting the hover wash (#5212)

**What changed.** Two owner decisions of 2026-12-09, following the #5193 fix review (owner points 1 and 2):

1. **Status borders rate against the contrast floor.** `border.<status>` takes the lowest step that clears the non-text bar on the floor (`background.secondary` in every example brand), the same ground every status ink is rated against, and on the page. #5193 rated them on the page alone, which put light `border.info` on 400: 3.28 on the page, but 2.70 on `background.secondary` and about 3.05 on cards. Each status border now names the floor's tier as its `against`.
2. **Field status borders drop the #1782 hover wash.** Under SC 1.4.11 a text input's adjacent color is the background outside it, and a wash inside the field does not change that contrast. Fields have drawn no hover wash since #2926 anyway. The three field statuses now clear the control floor, the page and the inset. The wash ground had no other consumer in `modes.ts`; the wash token itself is unchanged.

**What moves.** Light: `border.info` 400 → 450 (Harbor 450 → 500); the field statuses go to 450 in the reference brand and Aurora (from 500 / 550 / 500 and 500 / 500 / 550) and to 500 in Harbor (from 550). Dark: every status border is 550 (from 450 / 500 / 450 in the reference brand, 450 in Aurora and Harbor). Prism3 moves only light `border.info` (400 → 450); its field statuses were already on 450 and 550. High contrast rates on its family's standard floor at 4.5:1, as its inks do, so its status borders move one or two steps; see the PR's table. The reference brand's light `inverse.border.focus` moves info 450 → 400, because the moved ring avoids every resting border and `border.info` now holds 450.

**The reference brand's record.** `REF_LEGACY_KNOWN_DIVERGENCES` gains an eleventh group: all sixteen status-border rows, each authored 500 (hc-dark success 450) against the page. The seventh group's nine field-status rows and the tenth group's two `border.info` rows move into it.

**Gates.** `test.ts`'s #5185 rule 4 table is rewritten as literal arms for the two rules (9a, 9b), with a corpus sweep (9c) that recomputes each status border from emitted hexes on a typed floor and checks no lighter step clears. #3339 (b) no longer asks the field statuses to clear the hover wash under a `page` interactive ground.

**Trap for re-verification.** In high contrast the floor a status border is picked on is the family's standard floor (neutral 050 or 900), not HC's flat page, so the reported pair (`background.secondary`, which is the page in HC) is looser than the pick. That is the inks' existing rule, applied to borders.
