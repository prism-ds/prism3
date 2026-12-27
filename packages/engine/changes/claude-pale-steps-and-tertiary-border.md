---
engine: minor
---
The pale steps of every palette sit where their names say, and `border.tertiary` is as heavy as a form field's border (#3928, #6691; owner decisions Q-VB2 B and Q-BT1 A, 2026-12-26, and 2B, 3A and 4A, 2026-12-27). Step 050 is at CIE L* 95 in every generated ramp and the steps after it space out evenly, so Prism3's gray 050 goes from #E9E9E9 to #F0F1F1 and its 100 from #DBDBDC to #E2E2E3. A brand's own colors and pinned colors stay exact on their steps. On a white page, `foreground.secondary` is step 100 (it was 050) and `foreground.tertiary` is 150 (it was 100), so a selected segment still shows on its track. Prism3's card border, `border.primary`, is 100 in light. `border.tertiary` clears 3:1 on the surfaces a field's resting border does, which is step 450 in light where it was 500; on `background.tertiary` it can be just under 3:1 in light. Every contrast minimum holds in every mode of the example brands. With `exactBrandColor` on, a color slightly too bright for the old page tiers can now clear them, and its light button then takes one step darker under a white label. A red brand's Delete button can land on another step, because the steps it chooses from are lighter: for a few muted reds in dark it goes from a strong red to a pale one. No token is added or renamed.
Reader summary:
- `avatar`: In light the backdrop behind the initials is a slightly darker gray.
- `badge`: In light the quiet neutral badge is a slightly darker gray.
- `image`: In light the fill shown while loading is a slightly darker gray.
- `progress`, `switch-control`: In light the track is a slightly darker gray.
- `segmented-control`: In light the track is a little darker, and the selected option stands out more.
- `skeleton`: In light the placeholder is a slightly darker gray.
