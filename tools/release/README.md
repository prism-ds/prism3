# tools/release: the release record

`prepare.ts` prepares the record of one org-private publish of "Prism3 Studio" and "Prism3 Studio Offline" (#3147,
the owner's Q3147.18 A). **It publishes, tags and pushes nothing.** It writes files and prints the commands, and the
owner runs them.

```bash
npx tsx tools/release/prepare.ts --figma-version <N>             # N: the version number Figma gave this publish
npx tsx tools/release/prepare.ts --figma-version <N> --out <dir>  # somewhere other than tools/release/out/
```

Run it after publishing both plugins from `apps/plugin/release/` and `apps/plugin/release-offline/` (the steps are in
`apps/plugin/README.md`, "Releasing to the organization").

It refuses, and writes nothing, when:
- the checkout is dirty, behind `origin/main` or can't be compared with it (the release build's own check,
  `releaseCheck` in `apps/plugin/git-stamp.mjs`);
- either build folder is missing a file, or a bundle's build stamp names another commit, so the zips would not be the
  bytes that were published;
- either build was made without `PRISM3_PUBLISH=1` (#6013);
- the tag `studio-r<N>` exists already.

It writes `tools/release/out/studio-r<N>/`, which git ignores:
- `prism3-studio-r<N>.zip` and `prism3-studio-offline-r<N>.zip`: each folder's `manifest.json`, `main.js` and
  `ui.html` at the archive's root, as Figma imports them (system `zip`);
- `release-note.md`: the draft GitHub release note. It gives Figma's version, the commit, `ENGINE_VERSION`,
  `EXECUTOR_REVISION`, the privacy note for the publish page, the PRs merged since the last `studio-r` tag, and how to
  roll back.

Then it prints, for the owner:

```bash
git tag -a studio-r<N> <commit> -m "Prism3 Studio r<N>"
git push origin studio-r<N>
gh release create studio-r<N> --draft --title "Prism3 Studio r<N>" --notes-file <note> <zip> <zip>
```

**Rollback** is a rebuild of the previous record's tag, published as a new version (`apps/plugin/README.md`,
"Rollback"). Its zip as it is would refuse every file a later release wrote (#6013).

It is a tool the owner runs, not a gate, so it is not in `ci.yml`. The check it shares with the release build is gated
in `apps/plugin/test-git-stamp.ts`.

## Notes moved from `tools/CLAUDE.md` (#5397)

`prepare.ts` prepares the record of one org-private publish (#3147, Q3147.18 A): it checks the checkout and both release
builds, writes the two zips and a draft release note under `tools/release/out/` (git-ignored), and prints the `git tag`,
`git push` and `gh release create --draft` commands. **It never publishes, tags or pushes; only the owner does.** Like
`figma-bridge/`, it is a tool the owner runs, not a measurement, and it refuses (exit 1) rather than answering 0 when the
checkout or a build is not the one to record. Its gate lives in the plugin: the clean-and-current check it shares with
`build:release` (`releaseCheck`, `apps/plugin/git-stamp.mjs`) is tested in `apps/plugin/test-git-stamp.ts`.
