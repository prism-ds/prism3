## (2026-12-26) — The deploy check covers a branch with history and no deployment, and the deployed commit (#1959)

**What changed.** Two cases in `vercel-ignore-check.mjs`, and a comment in `vercel-ignore.sh`. The script behaves as before.

**What a diff cannot show.** A script that fell back to `HEAD^` passed every case, because the only "no previous deployment" case
ran on the root commit. Skipping the deployed commit is what the script does today, so the test records it. If Vercel runs the
script on a dashboard Redeploy, the redeploy would be skipped; nobody has confirmed whether it does.
