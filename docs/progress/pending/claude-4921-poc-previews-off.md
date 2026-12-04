## (2026-12-04) — Vercel: no preview deploys for `poc/*` branches (#4921)

The owner took #4925's §5 proposal: `vercel.json`'s `git.deploymentEnabled` gains `"poc/*": false`. Before this, `poc/*` was unlisted, and an unlisted branch deploys, so `poc/arm-1` and every `poc/<topic>` branch spent Hobby-plan deployments on previews the POC lane does not review (its product, Storybook and web components, is not this site). `main`, `ui/*` and every other prefix are unchanged.

- **Gate.** `check:ignore` (`apps/studio/vercel-ignore-check.mjs`) evaluates each sample branch against every rule with Vercel's minimatch semantics. Its hand-typed branch list gains `['poc/arm-1', false]`, so deleting the entry fails as `branch poc/arm-1 does not deploy`.
- **Scope of the glob.** `poc/*` matches one segment after `poc/`, like every other prefix rule in the file. A nested `poc/a/b` would still deploy; none exists.
- **Not verifiable here:** Vercel's own behavior. The next push to `poc/arm-1` should create no deployment.
