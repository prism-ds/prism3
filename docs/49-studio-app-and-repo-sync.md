# 49 — Studio as the hub: brand startup, Figma, the repo, and ejected code

> **Status: vision, with the owner's answers, 2026-12-10. The owner approved the direction on
> 2026-12-09 and answered Q-SA1 to Q-SA13 on 2026-12-10 (§10). Twelve were answered then; Q-SA7,
> whether ejection is tracked, was parked and decided on 2026-12-12: a clean break with a baseline
> manifest (§4.3). Nothing is built.** Every product and
> design call in this doc is the owner's: what Studio becomes, which surface ships first, how a brand
> starts, what a pull request carries, and what ejection means. The doc sets out the idea, grounds it
> in what the repo already holds, and ends with the questions, their options and the owner's answers.
>
> Facts about Prism3 come from `origin/main` at `63b7af2`, this PR's base. Facts about Figma and GitHub
> come from their public developer docs, read on 2026-12-09 (sources at the end). Anything not checked
> against one of those is marked **Assumption**.

---

## 1. The idea, as raised

On 2026-12-09 the owner asked whether Studio could become a Mac app: one that still connects to and
manages Figma as today, but also connects to a GitHub repo, and manages ejection and syncing updates
across design and dev. The owner added that some of it may be doable from the plugin. The same day the
owner added a fourth pillar, and a major one: **brand startup**, a full section of Studio for starting
a brand from whatever already exists, with a Mac app as its natural home.

**The thesis.** Studio already edits the one small input that generates everything: the brand's
`design.md`. Today the outputs reach their two destinations by hand. Figma gets them through the
plugin's Update file; code gets them when someone exports tokens and commits them. The opportunity is
for Studio to own both legs, so one brand change flows to each side, and each side reviews it in the
way it already reviews work: a designer in the Updates drawer, a developer in a pull request.

Brand startup is the same thesis one step upstream. Before there is a `design.md`, there are Figma
files, web pages, guideline PDFs, tone-of-voice PDFs and repos, or nothing at all. Studio reads them,
maps every value to a lever with where it came from, and asks a person to confirm. The confirmed
result is the `design.md` everything else flows from.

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
- **No way in without a `design.md`.** The engine compiles a brand input, but nothing in a shipped
  surface builds one from what a client already has. The pieces exist for Figma files only, and only
  for maintainers: the facts scan, the seed and the bridge capture (§4.4). Web pages, PDFs and repos
  have no reader (epic #2852), and an author with no brand yet has no way in (#5225).
- **Ejection cuts the cord.** `docs/19` §2 defines eject as "copy the self-contained package + the
  brand's tokens into the client's repo and cut the cord". A team that ejects has no way to learn what
  moved upstream (#3411 names this gap), and no way to take a fix without re-copying over its own edits.

## 3. The vision

Studio becomes the place a brand starts, the place it lives, and the place its changes leave from. A
brand starts from its sources, or from nothing, and ends in one review screen. After that, a brand
change is made once, in Studio, as a `design.md` edit. From there:

```
     Figma files · web pages · guideline PDFs · tone-of-voice PDFs · repos · no brand yet
                                  │
                one review screen: every value → a lever, with provenance;
                   conflicts start open, with a proposal preselected
                                  │
                        design.md (edited in Studio)
                                  │
                         engine (pure, in Studio)
                 ┌────────────────┴────────────────┐
        Figma leg (plugin)                  Repo leg (GitHub)
   Updates drawer: Queue, Keep /       a pull request: the full ejection,
   Overwrite / Accept as baseline      the starter repo (Q-SA5 D)
                 │                                  │
     read back by TokenPress              read back by the code-to-token
     (drift: Figma → design.md)           mapping (drift: code → design.md)
```

`design.md` stays the source on both legs. Drift is **reported** back to Studio as a proposed
`design.md` change, never written straight from one leg to the other. That keeps `docs/07` §2's
exclusion intact: no code→Figma round trip. The owner confirmed report-only drift on 2026-12-10
(Q-SA6 A).

## 4. The four pillars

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
who starts it.

**The main path is the desktop bridge (owner, 2026-12-09).** An outside Mac app reads and writes the
file through the Prism3 plugin over the local bridge (`tools/figma-bridge`), which exists today: the app
talks to the bridge, and the bridge drives the plugin running in the open file through the agent link
(`docs/public/guides/agent-link.md`). Every read and write runs inside the plugin, with the full plugin
API, so the app needs no Enterprise-only REST. The app reaches that API through the plugin's named
commands: a release build runs no free-form code (`run-code` stays in the dev build, Q3147.4 A), so
anything new the app needs is a command the plugin adds. The link's commands already cover the theme:
`apply-theme` writes it, and `update-file` updates the out-of-date sets as a check followed by a
confirm. The link is off until the designer turns it on, and a designer can stop an agent's run from
the Updates drawer.

The path has three limits, and the app has to work within them:

- **Figma must be open, with the plugin running in that file** and its Agent link on. With Figma or the
  plugin closed, the app reaches nothing in Figma; the repo side still works. Only the network build,
  "Prism3 Studio", has the bridge's socket; "Prism3 Studio Offline" offers the mailbox only.
- **One file at a time, today.** One plugin holds the bridge (#3297): with the link on in two files, the
  one that connected last holds it, and the other waits. Routing commands by file is a proposal (#3299,
  in batch #5036).
- **Pairing stays local-only, and the plugin approves the app.** Today the bridge listens on loopback
  only, and a connection is not the plugin until it proves a pairing token: the first time, the
  designer enters the server's one-time code in the plugin, which keeps the token in
  `figma.clientStorage` (#3204). An app that hosts the bridge keeps both rules: no port that leaves the
  machine, and nothing sent to a file until the plugin in it has paired.

**Assumption:** a person would want to review the theme write before it lands; today `apply-theme` has
no preview step, so a Studio-started theme write may need one.

### 4.2 The repo: a brand change opens a pull request

- **Connect a repo.** Studio stores a repo, a branch and a path for the brand's files.
- **The pull request carries a full ejection (owner, 2026-12-10, Q-SA5 D).** The owner chose an
  option of their own over the three drafted: the pull request carries the starter repo that the code
  POC's ejection produces from its command line (#3408, its ejection scenario): tokens, token CSS,
  Storybook setup and the rest. A person starts it from a friendly screen in Studio. An agent can start
  the same ejection, through the same command or the MCP. It goes past the draft's recommendation, A,
  which carried:
  - the new `design.md`;
  - the regenerated tokens (the consumer set: `<brand>.base.tokens.json` plus one overlay per mode,
    as Export writes today);
  - the token CSS, built the way `packages/tokens` builds it (`sd.ship.mjs`, stock Style Dictionary);
  - a body with the contract and version notes: `ENGINE_VERSION` and `CONTRACT_VERSION` before and
    after, any guaranteed name added or removed (`token-contract.json`), and a link to that engine
    version's release notes (`docs/public/releases/`, #2650).

  How a client ejects is still decision #625 (a command line, a template repo or a documented copy);
  D names the POC's command line as the source of the starter repo.
- **Two points stay open for D.**
  - **A target repo that already has code.** An empty repo raises no question here: the pull request
    adds the whole starter repo. A repo with its own code raises what the pull request does where a file
    it would write already exists, and where in the repo the ejection lands. Unanswered.
  - **Where the ejection runs.** A full ejection is far larger than a token export, and it runs
    Style Dictionary and sets up Storybook. It could run in the browser, in the Mac app, or on a
    server. Which one, given its size, is unmeasured. The assumption below, about building the
    token CSS in the browser, is the smallest part of this question.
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

### 4.3 Ejection: a clean break with a baseline manifest

**Decided (owner, 2026-12-12, Q-SA7).** Ejection is a clean break: Studio tracks nothing and owes no
update path. The ejection also writes a baseline manifest, so tracking can be added later. §4.3.1
keeps the pros and cons.

- **The manifest records what was taken.** For each file the ejection wrote, its path and content
  hash, plus the engine and component-contract versions at ejection. It lives in the client repo as
  one small file beside the code. Its file shape is specified when ejection is built.
- **Nothing reads it yet.** The manifest is the "what was ejected" side of a three-way comparison.
  Without it that side is lost when the pull request merges, and tracking could not be added to an
  ejection that has already happened.

**A later possibility, not the plan.** The tracked option, as drafted, is what the manifest keeps
open. Later engine updates would arrive as reviewable diffs, not overwrites: for each ejected file,
Studio would compare what was ejected, what the team has now, and what the engine generates now,
then offer the choices the Updates drawer offers for Figma hand edits (#5198, #5200): **Keep**,
**Overwrite**, or **Accept as baseline**. It would land as a pull request with the per-file choices
in its body. Adding it is a new owner decision.

**Dependency.** The component code an ejection carries is decided but not built: the code POC's arm 1 ships
`@prism3/web-components` and `@prism3/css` (`docs/35` §9.1), generated from the defs export
(`docs/19` §10.1). What ships today is the token CSS (#3408 S1). So the ejection can start with
tokens and add components when the POC reports.

#### 4.3.1 Tracked or a clean break: pros and cons

Set out for the discussion Q-SA7 was parked for, and kept as the record.

**A clean break** (the owner's lean, and `docs/19` §2's "cut the cord").
- *For:* the team owns its code outright, which is why some teams eject at all (§9). Studio keeps no
  record in the client repo and owes no update path. The ejection is simpler to build and to explain.
- *Against:* a team learns nothing about what moved upstream (#3411), and takes a fix only by
  re-ejecting over its own edits or copying it by hand.

**Tracked** (the draft's recommendation, A).
- *For:* engine updates arrive as reviewable diffs, with the same Keep / Overwrite / Accept as
  baseline choices designers already have in the Updates drawer. #3411's gap closes.
- *Against:* it reverses "cut the cord" (§9). It puts a lockfile in the client repo and a three-way
  comparison in Studio, and the cord it keeps is one some teams eject to be rid of.

**A clean break that records a baseline manifest keeps tracking cheap to add later** (orchestrator,
2026-12-10). If the ejection writes a manifest, each file it wrote and that file's content hash,
tracking can be added later: the manifest is the "what was ejected" side of the three-way comparison.
Without a manifest, that side is lost when the pull request merges, and tracking cannot be added to an
ejection that has already happened. Recording one costs one small file and does not track anything
by itself.

**Decided 2026-12-12: the middle path.** The owner chose the clean break's ownership, with the
manifest so that tracking stays addable. Teams that eject to be rid of the cord get none, and the
choice to add one later is not closed.

### 4.4 Brand startup: from whatever exists to a confirmed `design.md`

A full section of Studio for starting a brand. It is the largest pillar, because every other pillar
assumes a `design.md` already exists.

**The sources.**
- **An existing Figma file**, bound to another library or to none: scanned, then a theme inferred from
  the scan (#2853, the third file state of #1145).
- **Web pages, brand-guideline PDFs, tone-of-voice PDFs and repos:** epic #2852's source adapters,
  planned for later. None is built.
- **No brand yet:** the intake #5225 plans for the `prism3-theme` skill, ready work but not built. It asks three words the brand
  should feel like and two it must never be, its competitors and its languages, then proposes two or
  three starting color and font pairings. Whether it moves into Studio is the owner's call (#5225).

**One review screen for every source.** Each source ends in the same screen, the mapping and review
screen #2075 left for later. The owner's Q-FS2 A (on #2852) says the web and PDF adapters feed that
same screen, so it is source-agnostic. On it:
- every value is mapped to a lever, with its provenance: the source, the evidence and a confidence;
- every conflict, such as a 10px spacing that snaps to 8px, starts open with a proposal preselected,
  and the draft cannot be used until each is confirmed; an explicit "accept all" is allowed (#2853 Q6 A);
- values with no lever to land on are listed as having no home, never dropped.

The confirmed result is a `design.md` the engine compiles, which then enters the three pillars above.

**What exists, at `origin/main`.**

| Piece | What it does | Status |
|---|---|---|
| File facts report (#3685) | `packages/engine/file-facts.ts`: a deterministic, read-only scan of one Figma file into a JSON evidence report: variables and alias chains, styles, and raw usage of colors, fonts, sizes, radii and spacing, each marked bound or raw. It proposes nothing. | built |
| Scope and inventory (#4633) | format 0.2: a scan reads the selection, the current page, or named pages and layers, and lists the top-level frames with their backgrounds and modes | built |
| Resumable capture (#4700, #4718) | the scan runs page by page in byte-bounded slices; through the desktop bridge, the plugin keeps the run in memory between calls, and the agent pastes nothing | built, in the plugin's **dev build only** (`scan-facts`) |
| Seed from a facts report (#3936) | `packages/engine/file-seed.ts`: proposes a primary, an accent, families, density, radius and the action palette, each with a confidence and evidence, and writes a `design.md` | built; 26 of 28 checks on the four repo rows, which are training rows |
| Theme-inference spike (#4618) | [`docs/superpowers/theme-inference-spike.md`](superpowers/theme-inference-spike.md): every lever's evidence, the draft and sidecar shape, the review flow in words | research; the owner answered Q1–Q10 all A on #2853 (2026-11-27) |
| Theme quality (#3022) | accuracy beyond color, a provenance ledger (authored, derived, defaulted, adjusted) and a fidelity corpus | open |

**What the owner has already decided** (#2853, Q1–Q10, all A, 2026-11-27). The ones that shape this
pillar:
- **The draft** is an engine-native `design.md` with a provenance comment on each value, plus a JSON
  sidecar holding the evidence and the conflicts (Q4).
- **The entry point** is an agent-run report first. A plugin start option comes only after the
  corpus is scored, and shows only on files with no Prism3 theme (Q7). The external corpus rows are
  still pending (`docs/superpowers/2075-seed-comparison-findings.md`), so no Studio or plugin screen is
  due yet.
- **The scope** is the selection, or the current page when nothing is selected (Q1).
- **The file's own dark** sets the modes from the pairs found; departures are reported, not written (Q9).
- **No copy is read**, and status colors on files with no variables stay hue-only (Q10).

**Why a Mac app is the natural home.**
- **Local files.** A designer drops in PDFs, a folder of brand assets, or a repo checkout. A web page or
  a plugin iframe can take a single file, but not a folder or a working copy.
- **Long scans.** A large file's capture runs page by page over many calls. In the app it runs in the
  background and outlives the plugin window; today a maintainer drives it from a terminal.
- **The bridge.** The facts capture already runs through the desktop bridge (#4718). An app that hosts
  the bridge hosts the capture with it.

**Assumption:** the web, PDF and repo adapters can run locally, in the app. Reading a PDF's text and
images, or a web page as rendered, may need a model or a browser engine. The owner decided on
2026-12-10 that every adapter runs on the machine (Q-SA12 A). Choosing A over C rules out a network
call where local reading falls short, so an adapter that can't read its source locally has no
fallback in this plan.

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
| Consumer change log | #3411 | what a tracked ejection would report to a team |
| Code-to-token mapping | #5227 | the code drift reader |
| File facts, seed and bridge capture | #3685, #4633, #4700, #4718, #3936 | the Figma source for brand startup (§4.4) |
| Theme inference and its decisions | #2853, [spike](superpowers/theme-inference-spike.md) | the review screen's shape: draft, sidecar, conflicts |
| Brand from existing sources | #2852, #3022, #5225 | the other sources, provenance, and the no-brand path |

## 6. Sequencing: each phase ships alone

Two tracks. They share the app at the end but nothing before it, so they can run in either order or
side by side. **The owner put brand startup first** (2026-12-10, Q-SA9 A), and web and plugin before
a Mac app (Q-SA1 B).

**The sync track (pillars 4.1–4.3).**

1. **Plugin: open a pull request after Update file.** The plugin's UI iframe can call any domain its
   manifest lists (`docs/18` §2), so adding `https://api.github.com` would let it commit the brand's
   files and open a PR once Update file finishes. It needs a token (§8). It changes the
   manifest's stated promise, "makes no other network calls"; the owner accepted that for "Prism3
   Studio" on 2026-12-10 (Q-SA2 A). The offline plugin stays as it is. What the PR carries is the
   full ejection (§4.2, Q-SA5 D).
2. **Web Studio: GitHub sign-in and "Open a pull request" in Export.** The same PR, from the browser.
   This needs a small server, because web Studio has none today (§8): a token-exchange function on
   the existing Vercel project (Q-SA3 A). What the PR carries is the full ejection (§4.2, Q-SA5 D).
3. **Drift reports.** Figma drift from the TokenPress read-back; code drift once #5227 lands. Each
   shows as a proposed `design.md` change in Studio.
4. **The ejection manifest**, tokens first, components once the POC's packages exist. It is written
   with the ejection (§4.3, Q-SA7); tracking is not part of it.
5. **The Mac app**: local files and a real git working copy, background drift checks with a nudge,
   tokens in the Keychain, and the desktop bridge, the main path to Figma (§4.1), started by the app
   instead of by hand with `npx tsx tools/figma-bridge/server.ts`.

The Figma leg needs no new mechanism: the bridge and the agent link in §4.1 exist today, driven by an
agent with the bridge started by hand. Phase 5 changes who starts the bridge, not how the file is
reached.

Phases 1–4 deliver the sync without an app. The app is what makes it ambient: it runs when Studio is
closed, and it works on the repo the developer already has checked out.

**The brand-startup track (pillar 4.4).**

1. **Finish what #2853 decided, with no new surface:** score the external corpus rows, extend the seed
   lever by lever, write the draft and sidecar with its conflict list, and produce the agent-run report
   (the spike's §8 steps 2–4). This is the gate Q7 A set before any screen.
2. **The review screen, in Studio and the plugin.** One source-agnostic screen, shared by Studio's web
   and plugin builds from the start (Q-SA10 A), first fed by the Figma scan, plus the plugin's start
   option on files with no Prism3 theme (Q7 A). It lives in a Start area beside Theme, Components, Docs
   and Export, with sources added as they ship (Q-SA13 A). The plugin's scan command is in the dev
   build only today (#4718); it ships in both released plugins, "Prism3 Studio" and the offline
   plugin, when the review screen ships (Q-SA11 A). The no-brand intake can join here if the owner
   moves it into Studio (#5225).
3. **Source adapters**, each feeding the same screen, in the owner's order (Q-SA12 A): guideline PDF,
   then web page, then tone-of-voice PDF, then repo (#2852), all run on the machine.
4. **In the Mac app:** drop in files, folders and repos, and run long scans in the background through
   the bridge the app hosts. This shares phase 5 of the sync track.

## 7. Architecture options for the app

All three keep the engine as it is: a pure, dependency-free core bundled into a surface. The rule
binds the engine, not its surfaces: Studio already carries Playwright as a dev dependency, and the
bridge carries the MCP SDK.

| | **Tauri** | **Electron** | **Native wrapper** (Swift, `WKWebView`) |
|---|---|---|---|
| Runs web Studio's UI | yes, in the system WebView | yes, in bundled Chromium | yes, in the system WebView |
| Runs the bridge, the path to Figma (§4.1; Node today) | needs a Node sidecar, or a rewrite in Rust | in process, as is | needs a Node sidecar, or a rewrite in Swift |
| Git and files | through Rust, or shelling out to `git` | Node, or shelling out to `git` | Swift, or shelling out to `git` |
| Keychain | through a plugin | through Electron's `safeStorage` | direct, Keychain Services |
| Bundle size | small | large | smallest |
| Other platforms later | Windows and Linux | Windows and Linux | Mac only |
| New language in the repo | Rust | none | Swift |

**Assumption:** the bundle size and Keychain rows are from general knowledge of each framework, not
measured on this repo. A spike would measure an empty shell plus Studio for each.

The bridge row weighs most. The bridge is the main path to Figma (§4.1), and the facts capture already
runs through it, so whichever option hosts the bridge hosts both. It is Node today.

**The owner chose a spike first** (2026-12-10, Q-SA8 D): it measures Electron, Tauri and a native
wrapper before any is picked, and comes later, with the app (Q-SA1 B). The draft's leaning, kept as
the spike's starting hypothesis: Electron is the shortest path, because the bridge and
the Studio build are already TypeScript on Node and run unchanged; its cost is bundle size. Tauri is
the better long-term fit if size or memory matters and the bridge can move to a sidecar. A native
wrapper is smallest but Mac-only, and adds a language nobody on this repo writes today.

## 8. Security and auth

- **GitHub: an App, not a personal access token.**
  - A *GitHub App* is installed on the repos a team chooses, with only the permissions it asks for, and
    its user tokens can expire and be renewed. An *OAuth app*, once authorized, "has access to all of
    the user's or organization owner's accessible resources". GitHub's own guidance: "In general,
    GitHub Apps are preferred over OAuth apps." A *personal access token* is pasted by hand and lives
    as long as the user sets it. Decided: a GitHub App (owner, 2026-12-10, Q-SA4 A), so Studio can
    only touch the repos a team installs it on.
  - **The token exchange needs a secret and a server.** GitHub's web flow lists `client_secret` as
    Required when the code is exchanged for a token (`POST https://github.com/login/oauth/access_token`).
    A secret can't be kept in a static site or a plugin iframe, so neither web Studio nor the plugin can
    finish sign-in alone; each needs a small server that holds the secret. (The same page also says
    "CORS pre-flight requests (OPTIONS) are not supported at this time", under its first step, the
    authorize request. The secret, not CORS, is the reason.) That is new infrastructure for a
    product that has no backend today. The owner chose a small token-exchange function on the
    existing Vercel project (2026-12-10, Q-SA3 A).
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
- **Client source material.** Brand startup reads a client's PDFs, files and repos. The facts report
  already carries no file name, file key or timestamp (#3685), and the spike keeps corpus ids in the
  private capture. The same rule applies to every adapter: sources stay on the machine (owner,
  2026-12-10, Q-SA12 A), and nothing from them lands in this public repo.
- **Write scope.** Studio opens pull requests and never pushes to a default branch. Merge stays with the
  repo's own review and CI.

## 9. Risks

- **The manifest promise.** "Prism3 Studio" tells every designer it makes no other network calls. A
  GitHub domain changes that, and the Community listing shows it (`docs/18` §2).
- **A second store of truth.** If the repo's `design.md` and the Figma file's saved brand (`figma.root`
  shared data, #131) can both be edited, Studio has two sources to reconcile. §3 keeps one source by
  routing all drift through a proposed `design.md` change.
- **Ejection that never disconnects.** Tracking ejected code would reverse `docs/19` §2's "cut the cord".
  Some teams eject in order to own the code outright.
- **A backend.** Web sign-in brings hosting, secrets, uptime and a privacy statement to a product that
  has none of those today.
- **Generated component code does not exist yet.** The ejection pillar waits on the POC (#3408).
- **Inference is unmeasured where it matters most.** The seed's scores are on training rows, and a file
  with no variables has never been scored (`docs/superpowers/2075-seed-comparison-findings.md`). A review
  screen built before the corpus is scored would ask designers to trust picks nobody has measured.
- **No lever for some of what a file says.** The spacing base is a fixed 8px and there is no free type
  ratio (spike §0), so some brands arrive with many snaps to confirm. If the corpus shows that is
  common, it is a lever question, not a screen question (#2853 Q2 A).

## 10. Questions for the owner

Each answers with one letter. Recommendations are marked as drafted on 2026-12-09. Q-SA9 to Q-SA13 are
about brand startup and how it is sequenced against the sync pillars.

### 10.1 Decided (2026-12-10, #5254): the owner's answers to Q-SA1 to Q-SA13

The owner answered on 2026-12-10. Each question below carries its answer.

| Q | Answer |
|---|---|
| Q-SA1 What Studio becomes | **B**: web and plugin first, a Mac app later |
| Q-SA2 Network in the plugin | **A**: "Prism3 Studio" adds `api.github.com`; the offline plugin stays offline |
| Q-SA3 A server for web sign-in | **A**: a small token-exchange function on the existing Vercel project |
| Q-SA4 GitHub auth | **A**: a GitHub App |
| Q-SA5 What the pull request carries | **D**, the owner's own: a full ejection, the starter repo, opened as a pull request, from a friendly screen or by an agent; two points open (§4.2) |
| Q-SA6 Drift handling | **A**: report only, as a proposed `design.md` change |
| Q-SA7 Ejection tracking | **Decided 2026-12-12**: a clean break that writes a baseline manifest (§4.3) |
| Q-SA8 App framework | **D**: a spike measuring Electron, Tauri and a native wrapper first |
| Q-SA9 Brand startup against sync | **A**: brand startup first |
| Q-SA10 Where the review screen lives first | **A**: Studio's web and plugin builds together, one shared screen |
| Q-SA11 The scan in the released plugin | **A**: `scan-facts` ships in both released plugins when the review screen ships |
| Q-SA12 Other sources | **A**: guideline PDF, then web page, then tone-of-voice PDF, then repo, all run on the machine |
| Q-SA13 A Start area before the app | **A**: yes, a Start area beside Theme, Components, Docs and Export |

**Follow-ups to file:** a feasibility note on a full
ejection through a pull request (Q-SA5 D, §4.2), and the Q-SA8 spike, later, with the app.

### 10.2 The questions as asked

- **Q-SA1. What Studio becomes.** A) stays web and plugin; sync arrives there only. B) web and plugin
  first, a Mac app later (**recommended**: phases 1–4 ship value with no app). C) the Mac app first.
  **Answered 2026-12-10: B.**
- **Q-SA2. Network in the plugin.** A) "Prism3 Studio" adds `api.github.com`; the offline plugin stays
  offline (**recommended**). B) a third plugin build with GitHub. C) no GitHub from the plugin; PRs come
  from Studio only.
  **Answered 2026-12-10: A.**
- **Q-SA3. A server for web sign-in.** A) a small token-exchange function on the existing Vercel
  project (**recommended**, if Q-SA1 is A or B). B) no server: web Studio asks for a token pasted in. C)
  no GitHub in web Studio at all.
  **Answered 2026-12-10: A.**
- **Q-SA4. GitHub auth.** A) a GitHub App (**recommended**). B) an OAuth app. C) a personal access token.
  **Answered 2026-12-10: A.**
- **Q-SA5. What the pull request carries.** A) `design.md` plus tokens plus token CSS, with version
  notes (**recommended**). B) `design.md` only, with the repo's own build generating the rest. C) tokens
  and CSS only.
  D) *added by the owner:* a full ejection, the starter repo the POC's command-line ejection produces
  (tokens, token CSS, Storybook setup and the rest), opened as a pull request, started from a friendly
  screen or by an agent through the same command or the MCP. **Answered 2026-12-10: D**, with two
  points open: a target repo that already has code, and where the ejection runs (§4.2).
- **Q-SA6. Drift handling.** A) report only, as a proposed `design.md` change (**recommended**; keeps
  `docs/07` §2). B) offer one-click fixes on either leg.
  **Answered 2026-12-10: A.**
- **Q-SA7. Ejection.** A) tracked ejection, with Keep / Overwrite / Accept as baseline per file
  (**recommended**). B) ejection stays a clean cut, as `docs/19` §2 says; sync covers packages only. C)
  both, chosen per team at eject.
  **Parked 2026-12-10; decided 2026-12-12: B, with a baseline manifest** written at ejection, so
  tracking can be added later. Pros, cons and the middle path: §4.3.1.
- **Q-SA8. The app's framework, if Q-SA1 is B or C.** A) Electron. B) Tauri. C) a native wrapper. D)
  a spike measuring all three first (**recommended**).
  **Answered 2026-12-10: D.**
- **Q-SA9. Brand startup against sync: which goes first.** A) brand startup first, since every other
  pillar needs a `design.md` and #2853 is already under way (**recommended**). B) sync first, since it
  serves brands that already exist. C) side by side, one lane each.
  **Answered 2026-12-10: A.**
- **Q-SA10. Where the review screen lives first.** A) Studio's web and plugin builds together, as one
  shared screen (**recommended**: the one-UI rule, `docs/22` §1). B) the plugin first, as #2853 Q7 A
  describes, and web Studio later. C) wait for the Mac app.
  **Answered 2026-12-10: A.**
- **Q-SA11. The scan in the released plugin.** A) ship `scan-facts` in "Prism3 Studio" and the offline
  plugin when the review screen ships (**recommended**: it reads the open file and makes no network
  call; it added 45,039 bytes to the dev build's `main.js`, #4718). B) keep it in the dev build, so only the app and maintainers run scans. C) ship it in the
  network build only.
  **Answered 2026-12-10: A.**
- **Q-SA12. The other sources: order, and where they run.** A) guideline PDF first, then web page, then
  tone-of-voice PDF, then repo, all run on the machine (**recommended**, on an assumption not yet
  measured: a guideline PDF states more levers than a web page does). B) web page first. C) allow a network call where local reading falls short, with the
  owner deciding per adapter whether a client's document may leave the machine.
  **Answered 2026-12-10: A.**
- **Q-SA13. A brand-startup section in Studio before the Mac app.** A) yes: a Start area beside
  Theme, Components, Docs and Export, with sources added as they ship (**recommended**). B) no: brand
  startup waits for the app, which can take folders and run long scans.
  **Answered 2026-12-10: A.**

## Sources

- Figma, Variables REST API: <https://developers.figma.com/docs/rest-api/variables/>, read 2026-12-09.
- GitHub, Authorizing OAuth apps (web flow, device flow, CORS):
  <https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps>, read 2026-12-09.
- GitHub, Differences between GitHub Apps and OAuth apps:
  <https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps>,
  read 2026-12-09.
- Figma plugin network model: `docs/18` §2, sourced from Figma's plugin docs there.
