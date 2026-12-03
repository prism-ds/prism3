## (2026-11-29) — A daily check fails when production stops serving a hosted shadcn registry item (#4660)

The #4634 outage first showed as `/r/<brand>.json` answering 404 while the build produced every item correctly. The
build side was already held by `apps/studio/test-shadcn-registry.ts`; nothing read the items back from the site. The
owner filed it as a low-priority follow-up to the production-freshness monitor (#4658).

### The change

- **`.github/scripts/registry-served.mjs`** reads `/build.json` from production (the #4634 marker, parsed by
  `deploy-freshness.mjs`'s `parseMarker`), then fetches each hosted `/r/<brand>.json` and fails, one `::error::` line
  per item, on no answer, any status but 200, a content type that is not `application/json`, a body that is not JSON,
  or bytes that are not the committed item.
- **`apps/studio/registry-hosted.mjs`** now holds `HOSTED`, the allow-list that was a constant inside
  `build-site.mjs`. The build and the monitor both import it. Moving it was the only way for the monitor to read the
  build's list without running the build, since `build-site.mjs` builds at import.
- **`.github/workflows/deploy-freshness.yml`** runs it as a second step, `if: !cancelled()`, so a red run shows both
  checks.
- **`.github/scripts/test-registry-served.ts`** runs in CI (engine job, `verify.ts`, and the three gate lists). A local
  server on 127.0.0.1 stands in for production and a throwaway repository for the history.
  Its `main/…` cases spawn the script with bare node, as the workflow does, and assert the exit code: 0 when every
  item is served, 1 for a dropped item, a `/build.json` that answers 404 or doesn't answer, SITE_URL unset, a marker
  with no full SHA, or a served commit outside the history. An `::error::` line alone doesn't turn an Actions step red,
  so without these the step that fails the run could be deleted with every test passing (review should-fix).

### Why these choices

- **The expected set never comes from the site** (docs/34). The list is the build's own `HOSTED`, read from main. The
  bytes are the committed regen artifact, read from git at the commit production serves.
- **At the served commit, not main's tip.** Production may lag main by up to a day inside the freshness allowance.
  An item regenerated on main since then isn't stale on a site that hasn't redeployed yet. Lag is the freshness
  check's question. This one asks whether the live deploy serves what its own commit holds.
- **A step, not a new workflow.** It needs the same `/build.json`, the same full-history checkout and the same
  `SITE_URL`, and it watches for the same outage from another file. So it runs at the existing 07:23 UTC slot, and no
  second schedule was needed.
- **The content type is checked** because a rewrite fallback that answers 200 with the page's HTML would otherwise
  only show up as "not JSON".

### Trap for whoever re-verifies

A brand added to `HOSTED` on main but not yet in the served commit's `out/shadcn/` is reported as a `::notice::`, not
a failure. A brand whose item already existed as a fixture and is newly hosted on main will go red until the next
deploy, because the monitor can't tell from the served commit's tree that it wasn't hosted then. That's rare and
clears within a day. Run it by hand with
`SITE_URL=https://prism3-ds.vercel.app node .github/scripts/registry-served.mjs` (green against e9667fa at writing).
