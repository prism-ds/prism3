## (2026-12-03) — Arm 1 carries main to bf8ef8b1, with stroke in layout (#3408)

### What changed
- `poc/arm-1` merges `origin/main` (96 commits since a02951ce) with a normal merge, so the Figma geometry record (KPI 2) can be re-captured with the stroke-in-layout executor (#4674). Sixteen files were hand-resolved; the PR body lists each one.
- Main moved the executor to 76 (#4674) and 77 (#4736); arm 1 had taken 76 for its own field change (#4461). The merged executor takes 78. `executor-reach.json` keeps main's 76 and 77 and names the two fields 78 redraws.
- Text field and password field project a plan neither side had, so `component-surface.json` was re-accepted for those two, under this PR's change note.
- Main's #4625 landed the press's reduced duration that arm 1 carried as #4629, so main's prose and test wording win in `button.ts`, `test.ts` and `lint-token-consumers.ts`.
- Main's `check:bound-loads` gate (#4657) runs right after `check:shadcn`, ahead of arm 1's `@prism3/css` and `@prism3/web-components` steps, in the same order in `ci.yml`, `verify.ts`, `CONTRIBUTING.md` §3, `CLAUDE.md` and the PR template.
- `@prism3/css` reads the new `padding + border` reserve (#4599) on a field box at the focus edge: the code's focus edge is an inset outline that takes no layout, so the rest padding token holds the content still, and the generator writes nothing for the reserve. The field parity check holds the focus padding to the rest row's token. The field CSS is byte-identical; `button.css` takes main's #4625 spinner fade on `motion.preset.pop`.
- Main's #4647 lint-chrome-bounds reads every file that launches a browser. Arm 1's twelve browser checks are listed in `EXEMPT`, to be held to a bound in #4840; the two `tools/poc-*` harnesses are exempt as harnesses CI does not run.
- Held for the owner: main's #4681 put the house brand on Hover fill None, which drops the outline wash tokens from the tree. `specs.json` still names them for the outline button's hover and pressed fills, so four checks fail on those four bindings. The rendered fill is already transparent, which is what None means.

### Traps
- The committed Figma geometry record was captured before #4674, so `compare-figma-geometry.ts` still fails its four part-border findings until it is captured again at this merge.
