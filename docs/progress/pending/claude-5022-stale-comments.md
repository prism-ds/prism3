## (2026-12-07) — Stale code comments, batch #5022: five issues closed, comments only

Six code comments said something the code no longer does. Each was checked against `main` before it was changed. No string, value or behavior moves, and `regen.ts` writes no artifact, so there is no change note.

- **#1907, `verify.ts`.** The `chromiumPrecondition` header, the #935 preflight header, the `plugin-verdict` row and the `smoke` row counted "two browser gates". Ten gates now declare that precondition. The comments name no count: the `precondition` field is the list. The issue's second half (the `mode-audit.mjs` "exits 1 only through `ok()`" sentence) is moot, because S8.3 deleted that suite (#1897).
- **#2910, `apps/studio/src/shell/pages.ts`.** The Components page comment said Button options sit in the preview pane's Buttons block. Since #2815 they sit in the levers pane, after the Buttons section's sets, behind its disclosure line (#2844, #2905). The headers of `domains/components.ts` and `preview/components.ts` already said so.
- **#4908, the same file.** The Contrast tab's intro comment still called the intro a DRAFT. The approval is on #4837 (owner decision, 2026-12-03). The words on screen now are CT1 from #4805's copy pass, which the owner approved the same day on #4805. The comment cites both. No string changed.
- **#4521, `packages/engine/components/index.ts`.** Tag's registry comment said it nests `icon-button-neutral`. Tag draws its remove control inline and composes only `focus-ring` (`tag.ts`).
- **#4544, `packages/engine/examples/harbor.design.md`.** The comment said omitted families take "the system fallback stacks". harbor emits Inter, padded with its fallback stack. Since #4806 an omitted code face ships no code category, so harbor emits no JetBrains Mono either, which the issue still listed.
- **#4839, `apps/studio/src/export-settings.ts`.** Two comments cited #618 "reading 1" as the rule. The owner decided the other way on 2026-12-02: no jargon on screen, in descriptions as well as labels. Both comments now point at that rule. Whether "alias" and "token" in the `dtcg` description pass it is copy, so it stays with the owner. The issue noted that `main.ts`'s paraphrase ("recognizable terms in labels") is still true, so it was left as written.

### Held and filed

- **#1837 is held, not changed.** Since #4014 `main.ts` reads `window` at import on the web host, so "imports under `tsx`" would still be false. It waits for #5013, as the comment on #1837 records.
- **The Button options file's own header** (`domains/button-options.ts`, "WHERE THEY ARE DRAWN") repeats #2910's stale claim. It is outside #2910's record, so it is filed as #5112, under #5022.

### Checked

Four guide citations fingerprint blocks that hold two of these comments: Tag's in `components/index.ts` and the `dtcg` description's in `export-settings.ts`. `lint-guide-claims` failed them as FINGERPRINT. Each claim was reread against its block: 74 component sets, a base file plus one overlay per mode, and DTCG or brand brief exports. All three still hold, so the four citations were stamped again (`build-components.md`, `features.md`, `index.md`).

Nothing gates a code comment's claims. Comments in `apps/studio/src` ship in the unminified bundles, so `lint-us-english` and `lint-voice` scan them. Mutation: "colour" was written into the changed `pages.ts` comment and both bundles were rebuilt. `lint-us-english` then failed by name on the built bundles. The mutation was reverted.
