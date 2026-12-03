## (2026-12-03) — Copy pass: the owner-approved descriptions land, without jargon (#4805)

**What changed.** The 75 strings drafted on #4805 and approved by the owner on 2026-12-03 ("all pages: approve all") land as drafted: page intros and section descriptions in `apps/studio/src/shell/pages.ts`, the `*_COPY` and tip objects in `apps/studio/src/domains/*.ts` and `shell/documentation.ts`, and the preview descriptions in `apps/studio/src/preview/**`. P4–P12 and I10 change the engine lever `tip`s in `packages/engine/levers.ts` (the #4193 pattern), so the plugin shows the same lines; each lever's longer `description` stays for agents. The owner's choices are applied: P11 says amber, L2 drops "Names follow the count", C3 drops the list of field sets. The copy follows the voice standard's 2026-12-02 rule that descriptions carry no jargon either (#4838).

**Decisions inside the lane.**
- Where a description is also drawn by a preview section (`Text color`, `Border`, `Icon`), both copies change, so the levers pane and the preview read the same.
- `S63.scaleTip` and `LAYOUT_DRAFT.breakpointsTip` stay: `test-lever-tips.ts` pins them to the manifest word for word.
- Held, because other lanes are changing them: the Shape & depth strings, `FLOOR_COPY` and the Contrast-tab descriptions and tips, the Usage panels, the code-family note, Reset.

**Trap for whoever re-verifies.** C1 changes `pages.ts`'s Components intro, as drafted, but that page draws `GROUPS_COPY.intro` (`state/component-groups.ts`) instead, which still says "the engine defines". It carries a count, so it needs its own draft; it was filed as a separate issue rather than guessed here.
