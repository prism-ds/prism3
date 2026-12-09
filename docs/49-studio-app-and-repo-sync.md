# 49 — Studio as the hub: Figma, the repo, and ejected code

> **Status: vision draft for the owner, 2026-12-09. Nothing decided, nothing built.** Every product and
> design call in this doc is the owner's: what Studio becomes, which surface ships first, what a pull
> request carries, and what ejection means. The doc sets out the idea while it is fresh, grounds it in
> what the repo already holds, and ends with questions, each with options.
>
> Facts about Prism3 come from `origin/main` at `63b7af2`, this PR's base. Facts about Figma and GitHub
> come from their public developer docs, read on 2026-12-09 (sources at the end). Anything not checked
> against one of those is marked **Assumption**.

---

## 1. The idea, as raised

On 2026-12-09 the owner asked whether Studio could become a Mac app: one that still connects to and
manages Figma as today, but also connects to a GitHub repo, and manages ejection and syncing updates
across design and dev. The owner added that some of it may be doable from the plugin.

**The thesis.** Studio already edits the one small input that generates everything: the brand's
`design.md`. Today the outputs reach their two destinations by hand. Figma gets them through the
plugin's Update file; code gets them when someone exports tokens and commits them. The opportunity is
for Studio to own both legs, so one brand change flows to each side, and each side reviews it in the
way it already reviews work: a designer in the Updates drawer, a developer in a pull request.

## 2. The problem today

- **Two hand-carried legs.** A brand edit in web Studio ends in a download: Export offers Design
  tokens, Brand brief (the `design.md`) and Component specs (`apps/studio/README.md`, Scope). Someone
  then commits those files to a product repo. In Figma, the plugin writes the same brand through
  Update file. Nothing connects the two, so nothing says whether Figma and code hold the same brand.
- **No record of what a repo holds.** A product repo carries a copy of the tokens with no machine
  record of which engine version, contract version or brand produced it. The stamp exists
  (`$extensions.generator.version` in every emitted tree, `docs/30`), but only the export with
  build metadata keeps it, and that is off by default.
- **Drift is invisible until someone looks.** Figma drift is readable today: TokenPress exports a
  file's variables back to DTCG, and the plugin's read-back parity test shows that export matches the
  emission by path (#2351). Code drift has no reader yet; mapping hard-coded values back to tokens is
  #5227, ready but not built.
- **Ejection cuts the cord.** `docs/19` §2 defines eject as "copy the self-contained package + the
  brand's tokens into the client's repo and cut the cord". A team that ejects has no way to learn what
  moved upstream (#3411 names this gap), and no way to take a fix without re-copying over its own edits.

## 3. The vision

Studio becomes the place a brand lives and the place its changes leave from. A brand change is made
once, in Studio, as a `design.md` edit. From there:

```
                        design.md (edited in Studio)
                                  │
                         engine (pure, in Studio)
                 ┌────────────────┴────────────────┐
        Figma leg (plugin)                  Repo leg (GitHub)
   Updates drawer: Queue, Keep /       a pull request: design.md, tokens,
   Overwrite / Accept as baseline      CSS, contract and version notes
                 │                                  │
     read back by TokenPress              read back by the code-to-token
     (drift: Figma → design.md)           mapping (drift: code → design.md)
```

`design.md` stays the source on both legs. Drift is **reported** back to Studio as a proposed
`design.md` change, never written straight from one leg to the other. That keeps `docs/07` §2's
exclusion intact: no code→Figma round trip.

## 4. The three pillars

### 4.1 Figma: plugin-first, as today

The plugin stays the only writer to a Figma file. Two facts make this the only practical choice:

- **The REST API's variables endpoints are Enterprise-only, for reading as well as writing.** Figma's
  Variables REST API page sets the plan to Enterprise for both `GET` and `POST`, and says "To use this
  API, you must have a Full seat in an Enterprise org". `POST` also needs a Full seat or admin and edit
  access. So a Studio that reads variables over REST would work only for Enterprise teams. The idea as first
  framed assumed reads were open to every plan; Figma's docs say otherwise.
- **The plugin already writes everything the theme needs** (variables, styles, component sets), with
  the run guard, the as-built record and the hand-edit model behind it (`docs/18` §3, `docs/22` §4).

So the Figma pillar is mostly what exists: the plugin's Update file and the agent link. What changes is
who starts it. A Mac app could host the desktop bridge and drive the plugin through the agent link,
which already exists (`docs/public/guides/agent-link.md`): `apply-theme` writes the theme, and
`update-file` updates the out-of-date sets as a check followed by a confirm. The link is off until the
designer turns it on, and a designer can stop an agent's run from the Updates drawer.
**Assumption:** a person would want to review the theme write before it lands; today `apply-theme` has
no preview step, so a Studio-started theme write may need one.

### 4.2 The repo: a brand change opens a pull request

- **Connect a repo.** Studio stores a repo, a branch and a path for the brand's files.
- **A brand change opens a pull request** carrying:
  - the new `design.md`;
  - the regenerated tokens (the consumer set: `<brand>.base.tokens.json` plus one overlay per mode,
    as Export writes today);
  - the token CSS, built the way `packages/tokens` builds it (`sd.ship.mjs`, stock Style Dictionary);
  - a body with the contract and version notes: `ENGINE_VERSION` and `CONTRACT_VERSION` before and
    after, any guaranteed name added or removed (`token-contract.json`), and a link to that engine
    version's release notes (`docs/public/releases/`, #2650).
- **Drift, both ways.**
  - *Figma → design.md:* TokenPress reads the file out to DTCG; a by-path diff against the emission
    shows what a designer changed by hand. This is what `test:readback-parity` (#2351) already
    asserts in the shim.
  - *Code → design.md:* the code-to-token mapping (#5227) sorts each raw value as exact, semantic,
    ambiguous or a gap. It starts as a section of the `prism3-build-ui` skill; whether it becomes a
    tool is the owner's call (#5227).

**Assumption:** the token CSS can be built in the browser or the app. Today `sd.ship.mjs` runs under
Node with Style Dictionary. Whether Style Dictionary bundles for a browser, or the app runs it in a
Node sidecar, is unmeasured.

### 4.3 Ejection: tracked, so updates arrive as diffs

- **Record what was taken.** When a team ejects generated components into its codebase, Studio
  records which components, at which engine and component-contract versions, and the files' content
  hashes. The record lives in the client repo, for example as a small lockfile beside the code.
- **Later engine updates arrive as reviewable diffs, not overwrites.** For each ejected file, Studio
  compares three versions: what was ejected, what the team has now, and what the engine generates
  now. It then offers the same three choices the Updates drawer offers for Figma hand edits
  (#5198, #5200): **Keep** the team's edit, **Overwrite** it with the engine's output, or **Accept
  as baseline**, so later updates compare against the team's version.
- **It lands as a pull request**, like the repo pillar, with the per-file choices in its body.

**Dependency.** The component code this tracks is decided but not built: the code POC's arm 1 ships
`@prism3/web-components` and `@prism3/css` (`docs/35` §9.1), generated from the defs export
(`docs/19` §10.1). What ships today is the token CSS (#3408 S1). So ejection tracking can start with
tokens and add components when the POC reports.

## 5. What exists now that this builds on

| Piece | Where | What it gives this vision |
|---|---|---|
| Engine, pure and dependency-free | [`docs/07`](07-e2e-journey.md) §3 | runs in any surface: browser, plugin iframe, app |
| Web Studio, static, no backend | [`apps/studio/README.md`](../apps/studio/README.md) | the UI the app would wrap; imports and exports `design.md` |
| One UI in web and plugin | [`docs/22`](22-plugin-plan.md) §1 | the app can reuse it a third time |
| Plugin write path and network model | [`docs/18`](18-plugin-and-host-architecture.md) §1–§2 | network only from the UI iframe, only to listed domains |
| Updates drawer and hand-edit choices | #4992, #5198, #5200 | the review model for both legs |
| Agent link and desktop bridge | [`tools/figma-bridge/README.md`](../tools/figma-bridge/README.md), [agent-link guide](public/guides/agent-link.md) | a local process that drives the plugin, with pairing |
| TokenPress | [`apps/tokenpress/README.md`](../apps/tokenpress/README.md) | reads Figma out to DTCG: the Figma drift reader |
| Read-back parity | #2351 | proof that the Figma read-back matches the emission by path |
| Versions and contract | [`docs/30`](30-versioning-and-compatibility.md) | what the PR body reports |
| Shippable token CSS | #3408, [`docs/35`](35-naming-and-packaging.md) §9.3 | the CSS the PR carries |
| Eject boundary | [`docs/41`](41-internal-and-ejected.md), [`docs/19`](19-code-library-and-dx.md) §2 | what crosses into a client repo |
| Consumer change log | #3411 | what a tracked ejection reports to a team |
| Code-to-token mapping | #5227 | the code drift reader |

## 6. Sequencing: each phase ships alone

1. **Plugin: open a pull request after Update file.** The plugin's UI iframe can call any domain its
   manifest lists (`docs/18` §2), so adding `https://api.github.com` would let it commit the brand's
   files and open a PR once Update file finishes. It needs a token (§8). It changes the
   manifest's stated promise, "makes no other network calls", so it is an owner call (Q-SA2). The
   offline plugin stays as it is.
2. **Web Studio: GitHub sign-in and "Open a pull request" in Export.** The same PR, from the browser.
   This needs a small server, because web Studio has none today (§8).
3. **Drift reports.** Figma drift from the TokenPress read-back; code drift once #5227 lands. Each
   shows as a proposed `design.md` change in Studio.
4. **Ejection tracking**, tokens first, components once the POC's packages exist.
5. **The Mac app**: local files and a real git working copy, background drift checks with a nudge,
   tokens in the Keychain, and the desktop bridge hosted in the app instead of a separate
   `npx tsx tools/figma-bridge/server.ts`.

Phases 1–4 deliver the sync without an app. The app is what makes it ambient: it runs when Studio is
closed, and it works on the repo the developer already has checked out.

## 7. Architecture options for the app

All three keep the engine as it is: a pure, dependency-free core bundled into a surface. The rule
binds the engine, not its surfaces: Studio already carries Playwright as a dev dependency, and the
bridge carries the MCP SDK.

| | **Tauri** | **Electron** | **Native wrapper** (Swift, `WKWebView`) |
|---|---|---|---|
| Runs web Studio's UI | yes, in the system WebView | yes, in bundled Chromium | yes, in the system WebView |
| Runs the bridge (Node today) | needs a Node sidecar, or a rewrite in Rust | in process, as is | needs a Node sidecar, or a rewrite in Swift |
| Git and files | through Rust, or shelling out to `git` | Node, or shelling out to `git` | Swift, or shelling out to `git` |
| Keychain | through a plugin | through Electron's `safeStorage` | direct, Keychain Services |
| Bundle size | small | large | smallest |
| Other platforms later | Windows and Linux | Windows and Linux | Mac only |
| New language in the repo | Rust | none | Swift |

**Assumption:** the bundle size and Keychain rows are from general knowledge of each framework, not
measured on this repo. A spike would measure an empty shell plus Studio for each.

**Leaning, for the owner to confirm or reject:** Electron is the shortest path, because the bridge and
the Studio build are already TypeScript on Node and run unchanged; its cost is bundle size. Tauri is
the better long-term fit if size or memory matters and the bridge can move to a sidecar. A native
wrapper is smallest but Mac-only, and adds a language nobody on this repo writes today.

## 8. Security and auth

- **GitHub: an App, not a personal access token.**
  - A *GitHub App* is installed on the repos a team chooses, with only the permissions it asks for, and
    its user tokens can expire and be renewed. An *OAuth app*, once authorized, "has access to all of
    the user's or organization owner's accessible resources". GitHub's own guidance: "In general,
    GitHub Apps are preferred over OAuth apps." A *personal access token* is pasted by hand and lives
    as long as the user sets it. Recommendation: a GitHub App, so Studio can only touch the repos a team
    installs it on.
  - **The token exchange needs a secret and a server.** GitHub's web flow requires the client secret
    when the code is exchanged for a token, and its docs say "CORS pre-flight requests (OPTIONS) are not
    supported at this time". So neither web Studio, a static site, nor the plugin iframe can finish
    sign-in alone; each needs a small server that holds the secret. That is new infrastructure for a
    product that has no backend today.
  - **The Mac app can use the device flow**, which GitHub offers for apps without a browser. It must be
    turned on in the app's settings, and it needs no server.
- **Figma.** The plugin needs no Figma token: it runs as the designer, inside Figma. A Figma token is
  only needed for REST, which §4.1 limits to Enterprise. So the default design needs none.
- **Where tokens live.**
  - *Mac app:* the Keychain.
  - *Plugin:* `figma.clientStorage`, per person and per machine, as the bridge's pairing token is today.
    **Assumption:** `clientStorage` is local storage, not a secrets store; a GitHub token there is
    readable by the plugin's own code only, but is not encrypted by Figma. Unverified.
  - *Web Studio:* a server-held session, or nothing kept between visits.
  - *The bridge's pairing secret* is a user-only file today (mode 0600, `tools/figma-bridge/README.md`).
    The app could move it to the Keychain.
- **Write scope.** Studio opens pull requests and never pushes to a default branch. Merge stays with the
  repo's own review and CI.

## 9. Risks

- **The manifest promise.** "Prism3 Studio" tells every designer it makes no other network calls. A
  GitHub domain changes that, and the Community listing shows it (`docs/18` §2).
- **A second store of truth.** If the repo's `design.md` and the Figma file's saved brand (`figma.root`
  shared data, #131) can both be edited, Studio has two sources to reconcile. §3 keeps one source by
  routing all drift through a proposed `design.md` change.
- **Ejection that never disconnects.** Tracking ejected code reverses `docs/19` §2's "cut the cord".
  Some teams eject in order to own the code outright.
- **A backend.** Web sign-in brings hosting, secrets, uptime and a privacy statement to a product that
  has none of those today.
- **Generated component code does not exist yet.** The ejection pillar waits on the POC (#3408).

## 10. Questions for the owner

Each answers with one letter. Recommendations are marked; every one is yours to change.

- **Q-SA1. What Studio becomes.** A) stays web and plugin; sync arrives there only. B) web and plugin
  first, a Mac app later (**recommended**: phases 1–4 ship value with no app). C) the Mac app first.
- **Q-SA2. Network in the plugin.** A) "Prism3 Studio" adds `api.github.com`; the offline plugin stays
  offline (**recommended**). B) a third plugin build with GitHub. C) no GitHub from the plugin; PRs come
  from Studio only.
- **Q-SA3. A server for web sign-in.** A) a small token-exchange function on the existing Vercel
  project (**recommended**, if Q-SA1 is A or B). B) no server: web Studio asks for a token pasted in. C)
  no GitHub in web Studio at all.
- **Q-SA4. GitHub auth.** A) a GitHub App (**recommended**). B) an OAuth app. C) a personal access token.
- **Q-SA5. What the pull request carries.** A) `design.md` plus tokens plus token CSS, with version
  notes (**recommended**). B) `design.md` only, with the repo's own build generating the rest. C) tokens
  and CSS only.
- **Q-SA6. Drift handling.** A) report only, as a proposed `design.md` change (**recommended**; keeps
  `docs/07` §2). B) offer one-click fixes on either leg.
- **Q-SA7. Ejection.** A) tracked ejection, with Keep / Overwrite / Accept as baseline per file
  (**recommended**). B) ejection stays a clean cut, as `docs/19` §2 says; sync covers packages only. C)
  both, chosen per team at eject.
- **Q-SA8. The app's framework, if Q-SA1 is B or C.** A) Electron. B) Tauri. C) a native wrapper. D)
  a spike measuring all three first (**recommended**).

## Sources

- Figma, Variables REST API: <https://developers.figma.com/docs/rest-api/variables/>, read 2026-12-09.
- GitHub, Authorizing OAuth apps (web flow, device flow, CORS):
  <https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps>, read 2026-12-09.
- GitHub, Differences between GitHub Apps and OAuth apps:
  <https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps>,
  read 2026-12-09.
- Figma plugin network model: `docs/18` §2, sourced from Figma's plugin docs there.
