## (2026-12-03) — Arm 1 carries main to bf8ef8b1, with stroke in layout (#3408)

### What changed
- `poc/arm-1` merges `origin/main` (96 commits since a02951ce) with a normal merge, so the Figma geometry record (KPI 2) can be re-captured with the stroke-in-layout executor (#4674). Sixteen files were hand-resolved; the PR body lists each one.
- Main moved the executor to 76 (#4674) and 77 (#4736); arm 1 had taken 76 for its own field change (#4461). The merged executor takes 78. `executor-reach.json` keeps main's 76 and 77 and names the two fields 78 redraws.
- Text field and password field project a plan neither side had, so `component-surface.json` was re-accepted for those two, under this PR's change note.
- Main's #4625 landed the press's reduced duration that arm 1 carried as #4629, so main's prose and test wording win in `button.ts`, `test.ts` and `lint-token-consumers.ts`.
- Main's `check:bound-loads` gate (#4657) runs right after `check:shadcn`, ahead of arm 1's `@prism3/css` and `@prism3/web-components` steps, in the same order in `ci.yml`, `verify.ts`, `CONTRIBUTING.md` §3, `CLAUDE.md` and the PR template.

### Traps
- The committed Figma geometry record was captured before #4674, so `compare-figma-geometry.ts` still fails its four part-border findings until it is captured again at this merge.
