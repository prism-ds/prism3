## (2026-12-22) — The site serves the skills at `/.well-known/skills/`, and one command installs them (#5168)

**What changed.** `build-site.mjs` copies `skills/` to `public/.well-known/skills/` unchanged and writes `index.json` beside it (`skills-hosted.mjs`), so `npx skills@1.12.1 add https://prism3-ds.vercel.app` installs them. The root README, `docs/public/llms.txt` and the Studio README give the command (wording DRAFT for the owner). A change under `skills/` now triggers a deploy (`vercel-ignore.sh`).

**The format is the installers', not ours.** Checked on 2026-12-22 in two places. The `skills` installer (npm `skills` 1.12.1, `dist/_chunks/wellknown.mjs`) asks for `index.json` under `/.well-known/agent-skills/` and `/.well-known/skills/`. The draft it follows, Agent Skills Discovery (`cloudflare/agent-skills-discovery-rfc`), used `/.well-known/skills/` in v0.1.0 (README at commit d9532a1): `{ skills: [{ name, description, files }] }`, each file at `<name>/<path>`. v0.2.0 moved to `/.well-known/agent-skills/` and takes a skill with more than one file only as an archive with a digest. This serves v0.1.0, because the issue asks for that address and for plain files that match `skills/`. The installer still reads it; the draft tells readers to treat an index without `$schema` as v0.1.0.

**Measured.** The installer, run against the built `public/` on a local server, listed all seven skills and installed them; the installed folders are identical to `skills/`. `dist/main.js` does not change.

### Not done, and traps

- **Not checked in production.** Nothing here proves the host serves a folder whose name starts with a dot. After the deploy, fetch `/.well-known/skills/index.json`.
- **No plugin package, and no listing in a skills directory.** Each needs an account or a published package. Left for the owner.
- One malformed entry makes the installer drop the whole index, so `test-skills-served.ts` holds every entry's name, files and description.
- An installed skill still names repo paths (`packages/engine/cli.ts`). They resolve in a clone, not in the project the skill was installed into.
