## (2026-12-29) — Docs: unbound specimens no longer fail Style guides or stop the run (#6865)

A first draw on a machine without every font weight drew all 58 tables with 6 specimens unbound. The
style-guide verdict was `ok: false` for that, Update file takes a step that is not `ok` as failed, and a
failed step ends the run. So Style guides read Failed with no reason, Specs and Cover never ran, and the
row then said "13 sheets up to date" beside a foot saying "1 failed".

Now, where every table asked for is drawn and the only shortfall is unbound specimens, the result carries
`short`: a sentence saying how many and which fonts Figma couldn't load (DRAFT words). The panel ends the
step with problems instead of failed: the run goes on, the receipt row reads "With problems" with that
sentence, Docs' row shows it under "up to date", and the foot names no failure. A failed or skipped table
is still a failure. `ok` stays false, so an agent's `style-guide` result reads as before.

Not fixed here: installing the fonts later does not make Update file draw those sheets again, since it
compares rows, not bindings. And a Docs run's Usage part runs the ordinary in-place update on each set
whose sheet is due, so it writes any variant that update finds different (noted on #6865).

`EXECUTOR_REVISION` 121 → 122, because `style-guide.ts` changed (`lint-executor-revision`). Its
`executor-reach.json` entry is empty: no component set draws differently (`lint-executor-reach`, 78 sets),
so nothing built reads as needing a re-apply. The first push missed that entry, which reads as "every set"
and failed `engine` and two `plugin-shim` shards.

Review found the agent's `update-file` still stopping at unbound specimens, and a stopped run saying its
sheets were drawn. Both fixed: `update-file` reads `short` as the panel does and its verdict says why, and
`short` is never set on a stopped run.

Gates: `test-style-guides-page.mjs` ("#6865 goes on", "row and foot", "receipt") and
`test-style-guide-foundations.ts` ("7: #6865 why", stopped and unmatched), `test-style-guide-page.ts`
("#6865 host", "update-file/goes on", "update-file/says why"). Bundle: +1,480 B `main.js`, +751 B `ui.html`.
