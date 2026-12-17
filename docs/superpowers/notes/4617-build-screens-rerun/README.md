# #4617: the build-screens test brief, rerun with the shipped skill (code target)

This is the code half of #4617's "Done when": *"A rerun of the same test brief needs no hand CSS beyond what the
ledger lists as stand-in restyling."* The owner scoped it on 2026-12-15 as a one-off run with no harness. One fresh
agent got only the test brief and the shipped skills. Its ledger and result are committed here, and nothing gates
them. The Figma half is a Mac job, drafted on the PR and not run here.

## How it was run

- **One fresh subagent**, started with no conversation context. It worked in an empty folder outside any git
  repository and was told not to read anything outside it. By the lane's account, it read no files outside the
  folder; `REPORT.md` doesn't list the files it read. Network was allowed only for npm, the shadcn CLI and a Playwright browser.
- **The brief** is `BRIEF.md`, from #4617's test-run evidence: an account settings page (header, profile fields and
  Save, three notification switches, a destructive Delete with a confirm dialog, light and dark), for the reference
  brand `ref-legacy`, in React + shadcn/ui + Tailwind with the brand's exported theme.
- **What it was given**, as a consumer of the brand would have it:
  - `skills/`: every shipped skill, copied from `main`.
  - The brand's committed exports: `packages/engine/out/ref-legacy.*` and `out/shadcn/ref-legacy.*`.
  - The component catalog, pages and contracts that `regen` writes to `out/components/`.
  - `apps/studio/README.md` and `packages/tokens/README.md`, the two install docs the skill points to.
- **What it wasn't given:** no MCP server and no CLI. `ref-legacy` has no `design.md` brief, so `cli.ts --css` and
  `--component-specs` can't run for it anyway. There was no owner either: where the skill says to raise a question and
  wait, the agent recorded the question and built the closest reading.

## The result

`app/` holds the hand-written source. It omits `node_modules`, the lockfile and the token CSS that Style Dictionary
generated. `screenshots/` holds the 8 renders: 1280 and 390, light and dark, dialog open and closed. `LEDGER.md` and
`REPORT.md` are the agent's, verbatim. `app/render-check.json` is its rendered-check output. The app builds
(`npm run build`, Vite).

Against the original test (#4617's body), the skill moved these:

| Original finding | This run |
|---|---|
| About 150 lines of hand CSS | 318 lines in one stylesheet (`app/src/styles/prism3-standins.css`), every rule bound to a token role or a spec literal. See the audit below. |
| Stock shadcn off spec: 36px buttons, a 32×18 switch | Measured 44px buttons and a 64×32 switch (28px thumb), restyled from the component contracts |
| A switch-thumb class clash, caught only in screenshots | No clash. The stock size and translate classes were removed from the thumb and the spec thumb drawn in CSS. |
| Keyboard, reduced motion and hover never checked | All three checked in the render (`render-check.json`): Tab order, focus rings, Escape, focus return, fades under reduced motion, hover per token |
| `.dark` and `data-theme` undocumented | One `setMode` drives both (`app/index.html`), as step 2 says |
| The switch-versus-Save conflict surfaced late | Raised in step 1 as an owner question, before the build (`REPORT.md`, question 1) |

## The audit: is any hand CSS outside the Stand-ins ledger?

**Yes.** The agent's "Hand-written CSS" list in `REPORT.md` was checked against the source. No file has an inline
`style`, and the agent added no Tailwind arbitrary value. Every hand-written rule is in
`prism3-standins.css`, in the component class edits listed in `REPORT.md`, or in the token build config.

| Hand-written | Lines | In the Stand-ins ledger? |
|---|---|---|
| `prism3-standins.css` 82–318: text-field, buttons, switch-row, alert dialog, their states, motion and reduced motion | about 240 | **Yes.** Each block maps to a Stand-ins row (`Input` + `Label`, `Button` ×2, `Switch`, `AlertDialog`). |
| The class edits in `src/components/ui/*.tsx` (stock motion, rings and sizes removed) | 14 edits | **Yes.** They are part of each stand-in's restyle. |
| `prism3-standins.css` 9–78: `color-scheme`, `body`, the page shell (`container.narrow`, padding, section gaps), the page and section headings, the secondary text, the form and switch-list columns | about 70 | **No.** The ledger lists the page shell, headings, secondary text and columns under **Composed**: page layout and typography from tokens, with no component. `color-scheme` (9–11) and `body`'s default ink and type (15–20) appear under no ledger heading. |
| `app/tokens/sd.config.mjs`: a stock Style Dictionary config that builds the brand's token CSS (`--refds-*`, one `[data-theme]` block per mode) | 1 file | **No.** The ledger lists it under **Invented**. It stands in for `cli.ts --css`, which needs a brief this brand doesn't have (#4636). |
| `src/index.css` 4–13: the font imports and the token CSS imports, and the removed `@fontsource-variable/inter` import that init wrote | 10 | Setup the skill asks for (step 2), not restyling |

So the criterion isn't met as written. The CSS outside Stand-ins is token-bound page composition, plus a token CSS
build this brand has no other path to. Whether page-shell CSS counts as "hand CSS" under #4617's criterion is reading 1
on the PR.

## What the rerun found

Each item is in `REPORT.md` or `LEDGER.md` and was verified against the repo:

- **The skill's caption size is the house brand's.** `prism3-build-ui` says a field's message "stays 11px at every
  size". `field-message` binds `type.caption.md.default`, which is `core.font.size.11` in `prism3`, `aurora` and `harbor`
  but `core.font.size.10` in `ref-legacy`. Proposed wording is on the PR, for owner approval. The shipped skill is not
  edited here.
- **The switch thumb.** `apps/studio/README.md`'s size table says a 24px thumb. Every committed brand's
  `control.size.md.thumb` is 28px. Filed as #5421.
- **Token CSS for a brand with no brief.** The skill's step 2.3 offers only the CLI (`--css`) and the MCP
  (`export_theme`), and neither runs without a brief. That is #4636's per-brand token CSS gap. Proposed skill wording is
  on the PR.
- **Self-referencing motion variables.** The shadcn CLI mirrors the registry item's 17 `--motion-duration-*` values into
  `@theme inline` as `--x: var(--x)`. In the built app each one still resolves to its real value (measured: press 50ms,
  state 0.1s, fade 0.2s), so it is harmless. Nothing is filed.
- **A red primary beside a red destructive.** `ref-legacy`'s switches are on in its primary, close to the destructive
  red of Delete account, so the screen reads as several red controls. That is #4604's open question
  (primary = destructive) on a real screen. The skill's neutral-routine-action rule kept Save neutral.
