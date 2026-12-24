## (2026-12-24) — Nine exports nothing used are gone, and two checks cover what they skipped (#4275, #4036, #1959)

**What changed.** Nine of the 13 unused exports #4275 lists are deleted, six in the plugin and three in Studio. The bundler already
left them out, so no built file changes. The style check in `test-prune.ts` reads every brand folder under `out/figma/`, prism3's
too. The deploy check covers a branch with history and no deployment, and a push of the deployed commit itself.

**What is left of #4275's list.** `scanFigma` stays: it is never called, but it makes the compiler prove that the real `figma` fits
the scan. `naturalCompare` stays while `style-guide.ts` is being rewritten (#4488). `specPanelStale` and `ContrastModel` are used now.

**What a diff cannot show.** Skipping the deployed commit is what `vercel-ignore.sh` does today, so the test records it. If Vercel
runs that script on a dashboard Redeploy, the redeploy would be skipped; nobody has confirmed whether it does.
