# tools/release: a GitHub release, with the plugin ZIPs attached

Every GitHub release has both plugins attached as ZIPs, to download and unzip (#5982, owner decision 2026-12-27).
`prepare.ts` makes them and the release note. **It publishes, tags and pushes nothing.** It writes files and prints the
commands, and the owner runs them (#3147, the owner's Q3147.18 A).

```bash
# A release of this engine version, to download. From an up-to-date main:
npm ci && npm run -w @prism3/plugin build:release
npx tsx tools/release/prepare.ts

# The record of a publish in Figma. N is the version number Figma gave it:
npx tsx tools/release/prepare.ts --figma-version <N>

npx tsx tools/release/prepare.ts --out <dir>    # either one, somewhere other than tools/release/out/
```

| Release | Tag | ZIPs |
|---|---|---|
| To download | `v<ENGINE_VERSION>` | `prism3-studio-<ENGINE_VERSION>.zip`, `prism3-studio-offline-<ENGINE_VERSION>.zip` |
| Figma publish | `studio-r<N>` | `prism3-studio-r<N>.zip`, `prism3-studio-offline-r<N>.zip` |

For a Figma publish, run it after publishing both plugins from `apps/plugin/release/` and
`apps/plugin/release-offline/` (the steps are in `apps/plugin/README.md`, "Releasing to the organization").

It refuses, and writes nothing, when:
- the checkout is dirty, behind `origin/main` or can't be compared with it (the release build's own check,
  `releaseCheck` in `apps/plugin/git-stamp.mjs`);
- either build folder is missing a file, or a bundle's build stamp names another commit, so the ZIPs would not be
  what the release was built from;
- a build for a Figma publish was made without `PRISM3_PUBLISH=1`, or one to download was made with it (#6013). A file
  written by a marked build refuses everyone on another version, so only a real publish carries the mark;
- the tag exists already.

It writes `tools/release/out/<tag>/`, which git ignores:
- the two ZIPs: each folder's `manifest.json`, `main.js` and `ui.html` at the archive's root, as Figma imports them
  (system `zip`);
- `release-note.md`: the draft release note. It gives the commit, `ENGINE_VERSION`, `EXECUTOR_REVISION`, the privacy
  note and the PRs merged since the last tag of the same kind. One to download says which ZIP to choose; one for a Figma
  publish gives Figma's version and how to roll back.

Then it prints, for the owner:

```bash
git tag -a <tag> <commit> -m "Prism3 Studio <name>"
git push origin <tag>
gh release create <tag> --draft --title "Prism3 Studio <name>" --notes-file <note> <zip> <zip>
gh release edit <tag> --draft=false                   # a release to download, once both ZIPs show under Assets
gh release edit <tag> --draft=false --latest=false    # a Figma publish
```

**Keep `--latest=false` on a Figma publish.** Start here sends people to GitHub's latest release, and GitHub gives that to
each new one unless told not to. A Figma publish's ZIPs carry the publish mark, so a file they write refuses everyone on
another version (#6013).

## The check on a published release

Publishing starts the "release zips" workflow (`.github/workflows/release-zips.yml`), which runs `zips.mjs`. It goes red,
naming the problem, when a ZIP is missing, didn't finish uploading, was built from another commit, holds the wrong plugin or files, or is named
for another version. It only reads: it can't add or change a file on a release. The workflow comes from the release's own
tag, so a tag from before it starts no run. Check one of those by hand: Actions, release zips, Run workflow.

## Add the ZIPs to a release

For a release that is already out, with a ZIP missing or wrong. Build from the release's own tag, not from `main`:

```bash
TAG=<the release's tag>
git fetch origin tag "$TAG"
git worktree add --detach ../prism3-release "$TAG" && cd ../prism3-release && npm ci
CI=1 npm run -w @prism3/plugin build:release      # CI=1: main has moved on, and a release build refuses that otherwise
V=$(sed -n "s/^export const ENGINE_VERSION = '\([^']*\)'.*/\1/p" packages/engine/version.ts)
(cd apps/plugin/release && zip -X "../../../prism3-studio-$V.zip" manifest.json main.js ui.html)
(cd apps/plugin/release-offline && zip -X "../../../prism3-studio-offline-$V.zip" manifest.json main.js ui.html)
gh release upload "$TAG" "prism3-studio-$V.zip" "prism3-studio-offline-$V.zip"      # --clobber to replace one
```

Then run the check by hand, as above. This is for a release to download. A `studio-r<N>` record holds the bytes that were
published, so attach the ZIPs `prepare.ts` wrote for it.

**Rollback** is a rebuild of the previous record's tag, published as a new version (`apps/plugin/README.md`,
"Rollback"). Its zip as it is would refuse every file a later release wrote (#6013).

It is a tool the owner runs, not a gate, so it is not in `ci.yml`. The check it shares with the release build is gated
in `apps/plugin/test-git-stamp.ts`, and `zips.mjs` and its workflow in `apps/plugin/test-release-zips.ts`.

## Notes moved from `tools/CLAUDE.md` (#5397)

`prepare.ts` prepares the record of one org-private publish (#3147, Q3147.18 A): it checks the checkout and both release
builds, writes the two zips and a draft release note under `tools/release/out/` (git-ignored), and prints the `git tag`,
`git push` and `gh release create --draft` commands. **It never publishes, tags or pushes; only the owner does.** Like
`figma-bridge/`, it is a tool the owner runs, not a measurement, and it refuses (exit 1) rather than answering 0 when the
checkout or a build is not the one to record. Its gate lives in the plugin: the clean-and-current check it shares with
`build:release` (`releaseCheck`, `apps/plugin/git-stamp.mjs`) is tested in `apps/plugin/test-git-stamp.ts`.
