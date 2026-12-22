## (2026-12-21) — Styles tables name the prop that sets each axis; nesting hosts are partners; hosts drop the unread ring key (#4526, #4529, #4553)

**What changed.** A Styles row whose axis has no prop of its own name now says which prop sets it, followed by that prop's description. Every component that nests another is in the nested one's `commonPartners`. No host binds `focus-ring: color.border.focus` any more.

**The rows that keep a dash.** Ten axes have nothing that sets them: seven fields' one-value `style` (the brand's Field style setting), Image's `status` (it follows the file's loading), and the single-value axes of Page nav and Menu group. They are recorded in the maintainer record as `variants.<axis>`, and `lint-component-docs.ts` types the same ten, so a new dash fails by name. Image has a `loading` prop, which looks like the driver of `status` and is not: it says when the browser fetches the file.

**Why every host loses the key, not the three #4553 names.** The issue's reason is that every host should nest the ring the same way, and its fix drops the `lint-paint` exemptions, which covered sixteen defs. Dropping three would have left two conventions. The ring's color comes from the nested `focus-ring`, so nothing drawn changes, and a host that binds the key again fails `lint-paint`'s reachability arm.

**A trap.** Hosts nest one button family by name, but the three siblings must share one `ai` block (#1223, #2457), so a host of one is listed on all three, as Counter already was. Splitting the list by family fails those two tests.

**Left on purpose.** Button's `codeOnly` ring entry still says `focus-ring` is bound in `tokens`. That text is part of the plan stamp, so correcting it here would mark every built Button set as out of date for a wording fix (`lint-component-surface.ts` caught it). It has its own issue, to ride with a change that moves Button's stamp anyway.
