# @prism3/plugin — the Figma plugin

The Figma **write host** over the Prism3 engine (see `../../docs/18-plugin-and-host-architecture.md`
and `22-plugin-plan.md`). The organizing goal is **one UI, many front doors**: the same vanilla
`apps/studio/src` control UI that drives the web Studio runs verbatim inside this plugin's iframe; only
the write step below it is plugin-specific.

## Run

```bash
npm ci               # from the repo root (workspaces) — installs @figma/plugin-typings
npm run build -w @prism3/plugin      # → apps/plugin/dist/main.js + apps/plugin/dist/ui.html (shared UI inlined)
npm run watch -w @prism3/plugin      # rebuild on change (watches apps/plugin/src + apps/studio/src)
npm run typecheck -w @prism3/plugin  # both contexts (main + ui)
npm test -w @prism3/plugin           # every suite in apps/plugin/suites.json and apps/plugin/suites/, each held to its assertion floor (in-memory shims)
```

Then in Figma: **Plugins → Development → Import plugin from manifest…** → pick `apps/plugin/manifest.json`.
The UI iframe is a single self-contained HTML file (the bundled shared UI is inlined) — required because
the iframe has no server to fetch from. Its one runtime request is a brand's web font (see "Two plugins").

## Two plugins: Prism3 Studio and Prism3 Studio Offline (#3138)

One codebase builds two plugins, with distinct names and ids so both can be loaded at once:

| Build | Folder | Name and id | Network |
|---|---|---|---|
| Network | `release/` | Prism3 Studio, `prism3-theming-plugin` | `fonts.googleapis.com`, `fonts.gstatic.com` and the desktop bridge at `ws://localhost:17331` only, no `*` |
| Offline | `release-offline/` | Prism3 Studio Offline, `prism3-theming-plugin-offline` | `["none"]`, for client files and locked-down setups |

`npm run build:release -w @prism3/plugin` builds both (`build.mjs --release`, then `--release --offline`). The offline
build is the same code with `PRISM3_NETWORK` false, so esbuild drops every network branch; `manifest-offline.json` holds
its name, id and `networkAccess`. Every network feature degrades there: the preview's brand faces fall back with a label, and the
agent link drops the desktop bridge and keeps the file mailbox. The dev build (`dist/`, `manifest.json`) has the network
build's domains and adds the dev-only code (`PRISM3_DEV`), such as the agent link's `run-code`.

**Privacy.** The network build sends a brand face's family name to Google Fonts when the preview can't paint that face,
and Google receives the user's IP address with it. Nothing from the file is sent. The offline build makes no network
calls. The panel says which at the foot of the Appearance menu (and of More's, when a short window folds the rail's foot), and each manifest's `reasoning` says it to Figma. The
network build's note is the owner's approved wording (#3147, Q3147.7 A and Q3147.17 A), and `lint-network-reach.ts`
holds each build's bundle to its own note.

**The gates.** `lint-network-reach.ts`: the offline bundles carry no request primitive and no allowed host, and the
network build's every named host is one of its listed domains or reference-only. `lint-release-bundle.ts` holds both
releases to the dev-only markers and the offline manifest to `["none"]`.

**Installing each build.** Run `npm run build:release -w @prism3/plugin`. Then, in the Figma desktop app, **Plugins →
Development → Import plugin from manifest…** and pick `apps/plugin/release/manifest.json` (Prism3 Studio) or
`apps/plugin/release-offline/manifest.json` (Prism3 Studio Offline). To share one, send its folder: the three files,
`manifest.json`, `main.js` and `ui.html`. To publish privately to an organization, publish from the imported network
build in Figma; the manifest's `reasoning` is the text Figma shows for the network access. Tune the brand with its settings,
then choose **Update file** (on the top bar), leave **Theme** ticked and choose **Update file** in the dialog, to
materialize the whole generated system — every variable collection, with its modes, that the generated
`docs/public/reference/figma-conventions.json` lists, the shadow, gradient, grid and text Styles, and the font
variables (#237, see below) — into the current file; the panel reports any existing Prism3 theme
found on boot.

## Releasing to the organization (#3147, the owner's Q3147.15 to Q3147.21, all A)

A release to download, with no publish in Figma, is a GitHub release with both plugins attached as ZIPs (#5982):
`tools/release/README.md` has its steps. The steps below are for a publish in Figma.

Only the owner publishes. Nothing in this repository publishes, tags or pushes a release.

- **When.** On demand, by the owner, and only after `npm run verify` is green on that commit. At most one publish a day.
  Nothing publishes on a schedule (Q3147.19).
- **Both plugins.** "Prism3 Studio Offline" is published org-private too, from the same commit and at the same time, for
  teams whose admins don't allow plugins with network access (Q3147.20).
- **The id.** Keep `prism3-theming-plugin` (Q3147.15). If Figma's publish refuses it and issues its own id, use the issued
  id, and bring that back to #3147 first: it revises Q3138.7 A, and every machine pairs the bridge again.
- **If Figma refuses `ws://localhost:17331`** in a published plugin's `allowedDomains`, publish without it (the fonts
  hosts only). The bridge stays in the owner's dev import until Figma allows it. Record what Figma said on #3147
  (Q3147.21).
- **A clean, current build only** (Q3147.16). `build:release` refuses to build when the build stamp's commit is
  `-dirty` or `git-unavailable`, when the checkout is behind `origin/main`, or when it cannot tell (`git-stamp.mjs`,
  `releaseCheck`; tested in `test-git-stamp.ts` with stand-in git). It writes nothing when it refuses. A dev build keeps
  #3239's warning. Under `CI` (GitHub Actions, and every gate `verify.ts` runs) the release build is a gate, never
  published, so it warns with the same reasons and builds.
- **The privacy note** (Q3147.17) is in the plugin at the foot of the Appearance menu, and of More's when the rail is folded. Paste the same text into the publish
  page's description: it is printed in the release note below.

**Each publish:**
1. On an up-to-date `main`: `npm ci`, then `npm run verify` is green.
2. `PRISM3_PUBLISH=1 npm run -w @prism3/plugin build:release`. It refuses a dirty or stale checkout. Then run
   `npx tsx apps/plugin/lint-release-bundle.ts` and `npx tsx apps/plugin/lint-network-reach.ts`.
3. In Figma desktop: **Plugins → Development → Import plugin from manifest…** → `apps/plugin/release/manifest.json` (the
   release folder, not `dist/`). Run it once in a scratch file and check the menu stamp's commit.
4. **Plugins → Development → Manage plugins in development → Prism3 Studio → Publish.** Choose the organization
   (private), not Community. Add the privacy note to the description.
5. If the organization's admins restrict plugins, ask them to approve it. Their screen shows the domains and `reasoning`.
6. Repeat steps 3 to 5 for `apps/plugin/release-offline/manifest.json` (Prism3 Studio Offline).
7. Record it (Q3147.18): `npx tsx tools/release/prepare.ts --figma-version <N>`, where N is Figma's version number. It
   checks the checkout and both builds, writes the two zips and a draft release note, and prints the `git tag`,
   `git push` and `gh release create --draft` commands for you to run (`tools/release/README.md`).

**Only a published release locks older versions out** (#6013, owner decision 2026-12-23). `PRISM3_PUBLISH=1` in step 2
marks the build, and an older Prism3 then doesn't write to a file the marked one wrote. A build without it, such as a
release folder you share or a dev build, marks nothing. Publish a marked build soon after you import it: until then, the
files it writes refuse everyone on the published plugin, so try it only in a scratch file.

**Rollback:** check out the previous record's tag and run `PRISM3_ROLLBACK=1 npm run build:release -w @prism3/plugin`,
then publish that as a new version, with a note that says "rollback to r<N>". Users get it the next time they open the
plugin. Don't publish the previous record's zip as it is: a build doesn't write to a file a newer build wrote (#6013,
`src/build-stamp.ts`), so it would refuse every file the bad release touched. The flag stamps the rebuild as the newest.
A tag from before #6013 has no stamp and no flag: its zip works as it is.

## Two contexts (the load-bearing split)

A Figma plugin runs in two isolated JS contexts that talk **only** by message passing (docs/18 §1):

| | Main thread (sandbox) | UI iframe |
|---|---|---|
| `figma.*` (document, variables, nodes) | ✅ only here | ❌ |
| DOM / rendering | ❌ | ✅ |
| entry | `src/main.ts` → `dist/main.js` (`manifest.main`) | `src/ui/` → `dist/ui.html` (`manifest.ui`) |
| tsconfig | `tsconfig.main.json` — plugin-typings, **no `dom` lib** | `tsconfig.ui.json` — DOM, **no plugin-typings** |

The split tsconfigs make context violations **compile errors**: a `document` reference in the main
thread or a `figma.*` reference in the UI won't typecheck. `src/messages.ts` is the pure shared wire
contract (two discriminated unions, one per direction) that compiles under both.

## The typed bridge

`src/bridge-main.ts` is the main thread's thin typed wrapper over the raw channel, and the UI side posts through `apps/studio/src/write-adapter.ts` — the
figma-plugin-dev skill's React `usePluginMessage` hook adapted to a vanilla `addEventListener`
wrapper (docs/22 §3). Every message is a variant of `UiToMain` / `MainToUi`; `assertNever` makes
each handler's `switch` exhaustive, so a new message type can't be silently dropped.

## Scope (#107 — the scaffold)

- ✅ `manifest.json` — `documentAccess: "dynamic-page"`, `networkAccess.allowedDomains: ["none"]`
  (the engine is bundled; nothing loads at runtime), `editorType: ["figma"]`, `api: "1.0.0"`. Since #3138 that
  `["none"]` belongs to the offline build; see "Two plugins" above.
  Verified against the current Figma plugin docs (2026-07).
- ✅ Two-context split + split tsconfigs (violations proven to fail compilation).
- ✅ Typed `postMessage` bridge with a placeholder UI that exercises the round-trip both ways
  (`ui-ready` → `main-ready`; button `ping` → `main-pong`).

## Scope (#108 — the write adapter)

- ✅ **`src/write-figma.ts` — `applyWritePlan(plan, figma.variables)`**: the live executor for the
  engine's host-neutral `WritePlan` (`../../packages/engine/write-plan.ts`). Same pure colour-materialisation
  core the CLI paste-path (`materialise-to-figma.ts`) uses; a real executor instead of a JS-string emitter.
- ✅ **Idempotent** find-by-name → update in place (via the async `getLocalVariables*Async` getters
  required under `dynamic-page`). Three passes: `core-palette` (hidden primitives) → `color` create
  (N modes, literal fallbacks) → `color` aliases (**per-mode** binding — the collapse-guard).
- ✅ **Colour only** (`core-palette` + `color`), #108's scope when it landed. Today's write is listed in
  [What gets written](../../docs/public/guides/apply-a-theme.md#what-gets-written). The theme is the bundled Ref Legacy
  fixture (`refLegacyThemeFrom(refLegacyMeasured)`, JSON inlined) — `buildFigmaColor` bundles with **zero `node:`
  builtins** thanks to the node-free `packages/engine/emit-figma-color.ts`. A UI button fires `apply-theme`.
- ✅ **Tested** without a live Figma: `test-write.ts` drives the executor against an in-memory
  `figma.variables` shim (twice — idempotency), asserting the materialisation contract. `npm test`.

## Scope (#109 — the read adapter)

- ✅ **`src/read-figma.ts` — `readFigmaVariables(figma.variables)`**: the inverse of `applyWritePlan`.
  Reads `core-palette` + `color` back into the engine's host-neutral `ReadbackSnapshot`
  (`../../packages/engine/read-back.ts`), resolving each alias to its target variable NAME. Uses the same
  async getters, and shares the `VariablesApi` port with the write executor.
- ✅ **`verifyReadback(snapshot, declared)`** (pure, engine) — ports the `materialise-to-figma` verify contract:
  modes distinct (collapse-guard), aliases resolve, slot scopes, field family present, retired/renamed
  roles absent, bare `foreground/danger` present, primitives hidden. A live health-check for a themed file.
- ✅ **Bridge** — on `ui-ready` the plugin runs the read-back and verify and posts `seed-info`, a summary the
  shared UI shows: whether an existing Prism3 theme in the file passes the contract. Since #5713 it also fails on a
  broken size or font link (`verifySeed`, `src/seed-modes.ts`), over rows the read already held, so opening makes no
  extra host call. Motion variables aren't read back (#5736). The snapshot itself stays
  main-side; the knobs are restored from the brand input the file stores (`restoreToUi`, #131).
- ✅ **Tested**: `test-readback.ts` drives write→read→verify on the shim (`npm test` runs both harnesses).

## Scope (#110 — one build, two outputs: the no-fork capstone)

- ✅ **The iframe IS the shared `apps/studio/src` UI** — `apps/plugin/build.mjs` bundles `../../apps/studio/src/entry.ts` (via `src/ui/entry.ts`) into
  `dist/ui.html` (host=figma), retiring the placeholder. The same source the standalone web app builds;
  not a second UI. `tsconfig.ui.json` repoints at the shared UI so the DOM-clean/no-plugin-typings check
  runs on what's bundled.
- ✅ **Host selected at BUILD time** via `PRISM3_HOST` (esbuild `--define`; `apps/studio/src/prism3-host.d.ts`).
  Both hosts paint the preview the same way, in a full DOM; the COMMIT seam (`hostCommit`,
  `apps/studio/src/write-adapter.ts`) differs — web downloads via the export bar, figma posts the live
  `BrandInput` to the main thread. esbuild DCEs the unused branch.
- ✅ **Write path = #108 verbatim**, only the theme source changed (bundled Ref Legacy → live UI knobs):
  `apply-theme` carries a `BrandInput`; the main thread runs `buildWritePlan(buildFigmaColor(brandTheme(input)))`
  → `applyWritePlan`. On boot it runs #109 read-back → a `seed-info` panel.
- ✅ **Read-SEED is informational** — the `seed-info` panel reports whether an existing theme's contract
  holds; the actual knob-rehydration is #131 (below), not this snapshot (resolved values can't be
  reverse-engineered into knobs).

## Scope (#131 — persist `BrandInput` → true knob round-trip)

- ✅ **Persist on apply** — after a successful `applyWritePlan`, the main thread writes the live
  `BrandInput` into `figma.root` shared-data (namespace `prism3`, key `brandInput`), so the knobs travel
  with the file, not just the resolved variables.
- ✅ **Rehydrate on boot** — `ui-ready` runs `restoreToUi()` (independent of the #109 seed): reads the
  blob back, and if trusted posts `restore-input`; the shared UI loads it via `loadBrand`, so re-opening a
  themed file boots on that brand instead of the default `aurora`.
- ✅ **Versioned + defensive** — pure `packages/engine/persist-input.ts` (`PERSIST_VERSION`) tags the blob;
  `deserializeBrandInput` returns `null` only on genuine absence (nothing ever stored). A NON-EMPTY
  blob it can't trust — parse error, no recognizable version stamp, or a version this build doesn't
  understand — THROWS `UnrecognizedPersistedInputError` instead (#480), and `restoreToUi` catches it
  and posts `restore-input-error` so the UI tells the designer the file needs re-import rather than
  silently opening on defaults. The blob is PUBLIC shared-data (any plugin can write it), so once past
  the version check the envelope guard is still deliberately shallow — the SHAPE gate is downstream:
  the restore handler runs `brandTheme` (as Import does) and keeps defaults on reject, so a
  versioned-but-malformed payload can't crash the boot render. Bump the version on an incompatible
  `BrandInput` change (#480 is the stamp/refusal floor only — no migration for old shapes is built;
  that's a deliberately separate decision, see `docs/00-progress.md`).
- ✅ **Knobs only** — restore does NOT re-write `figma.variables` (they're already in the file). The port
  (`apps/plugin/src/persist-figma.ts`) is a minimal `SharedDataPort`, shim-tested in `test-persist.ts`.

## Scope (#146 — write beyond colour: the FLOAT-variable axes)

- ✅ **Eight FLOAT collections** materialise alongside colour: `core-dimension`, `space`, `radius`,
  `size`, `border-width`, `focus`, `opacity`, and `layout`. An apply now writes the geometric layer,
  not just colour.
- ✅ **Node-free extraction** — `buildFigmaDims` + `buildFigmaLayout` moved to `packages/engine/emit-figma-dims.ts`
  (like the colour core), so they bundle into the plugin main thread (0 `node:` builtins preserved).
- ✅ **Pure plan + executor** — `buildFloatWritePlan(theme)` reshapes both builders into a uniform
  `FloatCollectionPlan[]`; `applyFloatPlan` runs the same two-pass shape as the colour write, binding
  cross-collection aliases (space→dimension, size→dimension/space, radius→dimension, layout grid→space)
  against one global name map. Idempotent find-by-name; `layout` carries one mode per breakpoint,
  `radius` a `wireframe` mode when the brand opts in.
- ⏭ **Typography + shadow/gradient** land in their own lanes (below) — they're Figma *Styles* and a
  mixed font-variable collection, distinct from the FLOAT axes here.

## Scope (shadow/gradient — write beyond variables: Figma Styles)

- ✅ **The first non-variable write** — shadow → **Effect Styles**, gradient → **Paint Styles** (via
  `createEffectStyle`/`createPaintStyle`, not `figma.variables`). New `apps/plugin/src/write-styles.ts`
  `StylesApi` port + `applyStylesPlan` (idempotent find-by-name), run after the FLOAT write.
- ✅ **Shadow → BOTH style sets** — `shadow/*` (light) + `shadow-dark/*` (dark), exactly as the engine
  emits them (Effect Styles can't carry Figma modes; a component swaps the pair by mode).
- ✅ **Gradient → Paint Styles with BAKED resolved stops** + Figma `gradientTransform` (the emit's
  `angle`/`center` → a 2×3 affine via `gradientTransformFor`). Node-free `packages/engine/emit-figma-styles.ts`
  + pure `buildStylesPlan`. Live-verified: a linear gradient + shadow render on a real rect.
- ⏭ **Variable-linked gradient stops** (bind `ColorStop.boundVariables` to `palette/*` so gradients
  re-theme live) — a fast-follow; this lane bakes resolved colours.

## Scope (#237 — write typography: core-font/type-sets variables + Text Styles)

- ✅ **The last write axis** — the plugin now materialises the whole generated system. Font VARIABLES
  (`core-font` per-mode: STRING family + FLOAT size/weight + FLOAT weight-role aliased; `type-sets`
  mobile/desktop) via the widened `VariablesApi` + `applyVarCollectionPlan` (mixed STRING+FLOAT, per-row
  `resolvedType`). Node-free `packages/engine/emit-figma-font.ts` + pure `buildFontVarPlan`/`buildTextStylePlan`.
- ✅ **Text Styles** — new `apps/plugin/src/write-text-styles.ts` `TextStylesApi` port + `applyTextStylePlan`.
  fontFamily/fontSize/fontWeight bound to the font vars via `setBoundVariable`; fontStyle/lineHeight/
  letterSpacing/case/decoration baked. Run after the font vars (bound targets must exist first).
- ✅ **Font fallback = SKIP-WITH-WARNING** — `loadFontAsync` is the first write that loads a resource; if
  a family/style isn't available in that Figma, the style is skipped + reported (never substituted, never
  a throw that aborts the write). The font variables write regardless.
- ⏭ **Variable-linked gradient stops** (#236) and per-(category,size) links remain the only deferred bits.

## Scope (#113 — offer the font list the host can actually load)

- ✅ **The reader + its port** — node-free `apps/plugin/src/list-fonts.ts`: a structural `FontsApi` (so the global
  `figma` satisfies it with **no cast**) and `listFamilies`, which dedupes `listAvailableFontsAsync()` to
  sorted family names. It deliberately does **not** catch — the caller owns the failure mode. Shim-tested
  via `apps/plugin/test-list-fonts.ts` (dedupe, sort, empty-list, rejection stays a rejection).
- ✅ **Pushed on boot** — `main.ts` sends the new `{ type: 'font-list'; families }` message on `ui-ready`,
  wrapped in a try/catch that stays silent: if the list cannot be read the UI simply keeps its free-text
  input. Forwarded to the shared UI through the `figmaCommit` seam in `apps/studio/src/write-adapter.ts`, which
  filters the array to strings at the boundary.
- ✅ **A native `<datalist>`, chosen over a custom combobox** — the browser's own keyboard and
  screen-reader behavior instead of a hand-rolled `role="combobox"` + `aria-activedescendant`. **Cost taken
  knowingly:** the dropdown is browser chrome and cannot be themed to match the dashboard. Names travel as
  `option.value`, never `innerHTML` — they are external input.
- ✅ **A hint, never a constraint** — an unlisted, free-typed name still commits. `BrandInput` is a portable
  specification and may legitimately name a face this machine lacks, so there is deliberately **no
  validation on commit**; rejecting unlisted names would break the feature, not tighten it. `hostFonts`
  never enters `BrandInput` and is never persisted — it is an environment fact about one machine.
- ✅ **Host-conditional guidance copy** — the "find the name in Font Book" advice is correct on web and
  *wrong* in Figma, where the authoritative list is in the field. Both notes branch on `hostFonts.length`,
  never on a runtime host check.
- ⏭ **Per-style/weight validation** (which would retire the hardcoded weight map), the web-side
  `queryLocalFonts()` arm, and per-mode family override selects are deferred; #113 stays open.

## Scope (#1554 — file setup: the page-per-component scaffold)

The plugin's **first page-creation code** — until this, every write path hard-coded `figma.currentPage`
and `figma.createPage` appeared nowhere. Two pieces:

- ✅ **A `file-setup` action** (`file-setup` message → `main.ts` `fileSetup`) — scaffolds the file's PAGE
  structure and builds the two template assets. Its own action, not a flag on `apply-theme`/`build-components`
  (the #652 one-action-per-canvas-write rule). Idempotent: a re-run finds pages by name and never duplicates.
- ✅ **Page-aware `build-components`** — a built set now lands on ITS section page
  (`resolveComponentPage` finds-or-creates the `↳ <family>` page in the right slot) instead of
  `figma.currentPage`. Threaded through `applyComponentPlan`'s new `targetPage` option; absent still means
  `currentPage` (the pre-#1554 default, and what every shim test exercises).

### The layout rules (the taxonomy)

The structure is **config, not hardcoded logic** — `src/file-taxonomy.ts` holds it as data so the page
list + section mapping edit in one place. `src/file-setup.ts` reads it; it hardcodes none of it.

```
Cover
───                    (native Figma divider page — figma.createPageDivider)
Foundations            (empty section-header page — left-rail label only)
  ↳ Primitive tokens   (empty placeholder — file-setup creates it)
  ↳ Semantic tokens    (empty placeholder)
  ↳ Icons & assets     (icon def — created on demand by the build)
  ↳ Grids & layouts    (empty placeholder)
───
Components
  ↳ Buttons            (button, button-destructive, button-neutral)
  ↳ Icon button        (icon-button + destructive + neutral)
  ↳ Checkbox           (checkbox control/row/group)
  ↳ Radio              (radio control/row/group)
  ↳ Switch             (switch control/row)
  ↳ Select · ↳ Text field · ↳ Textarea · ↳ Veil
───
Subcomponents
  ↳ Image Placeholder · ↳ Focus Ring · ↳ Field Label · ↳ Field Message · ↳ Spinner
───
Sandbox
  ↳ File Components     (holds _Section-header, _Headings, _Label, _inverse-backdrop — plugin-only template assets)
```

Rules, all enforced in the config + `test-file-setup.ts`:
- **One component FAMILY per page** — all Button variants under one `↳ Buttons` page.
- **Section-header pages are EMPTY** — `Foundations`/`Components`/`Subcomponents`/`Sandbox` are left-rail
  labels only, no content.
- **Dividers are native** — `figma.createPageDivider()` (default name `---`, `isPageDivider` true), matched
  back by the flag, not the name (so a repeated `---` is not an idempotency hazard). One before each section.
- **The canvas is #F7F7F7** (#6692), written when a page is made. Update file also sets it on a page Prism3 made that
  is still exactly the white it was given before; a page with any other color stays. Each page is marked in its shared
  plugin data (`prism3` / `pageCanvas`) when it is made or an update has been over it, and a marked page is never
  recolored, so white set by hand stays too. In a file from before the mark, white set by hand before its first update
  can't be told from Prism3's own and is recolored that once. A divider has no canvas.
  A run's result counts the pages it recolored, wherever the panel says it (#6883).
- **Figma's own empty "Page 1" goes** (#6686), last, once Prism3's pages are there. It is the only page a setup or a build
  deletes: it must have that name in English, no layer and no guide, and not be the only page. A canvas
  color someone chose doesn't keep it, and neither does a pinned comment, which a plugin can't read. A component build does the
  same in a file with no Cover.
- **`↳ ` prefix** (U+21B3 + space) on every component page; `Cover` and the section headers have none.
- **Components and Subcomponents pages are alphabetical** (#2568, owner decisions Q260 A and Q265 B), each
  section within itself, by visible name without the `↳ `, case-insensitive — the section's `alphabetical`
  flag, so the lists above are not their file order. No page ever crosses from one section to the other. A new page
  is inserted after the last of the section's pages that sorts before it. The in-place Update's dry run lists
  the pages out of order ("Component pages: N to reorder (…)", `pagesOutOfOrder`) and its apply moves them
  (`reorderPages`): the fewest pages, each after the last in-order page that sorts before it. A page whose name
  is no taxonomy leaf is a designer's and is never moved; no page is created or deleted, and no other section
  moves. Foundations and Sandbox keep the config's order.
- **The split that decides ownership:** a leaf with NO defs (the Foundations placeholders, `File Components`)
  is pre-created by `file-setup`; a leaf WITH defs is created ON DEMAND by the page-aware build, so an unbuilt
  component leaves no empty page. `Icons & assets` (the `icon` def) is the one Foundations leaf on the build's side.
- **Coverage is asserted, not restated:** `assertCoverage` reads the real `componentDefs` registry and fails
  by name if a def is neither mapped to a leaf nor in `EXCLUDED_DEFS` (empty today, so every registered def maps). A def added
  to the engine and forgotten here is caught, not silently dropped onto the designer's current page.

### Variable order, and what the plugin cannot do about it (#2860)

The order of variables in a collection is the order Figma's variable picker and panels list them, and the emission
writes the colour variables in one canonical order (`packages/engine/color-order.ts`): the families, then the roles a
designer reaches for first, the statuses always brand, success, warning, danger, info, and every inverse group in its
default group's order. A file built fresh from the emission reads in that order.

**The Plugin API has no call to move a variable.** It moves styles (`moveLocal*StyleAfter`) but not variables, so the
plugin cannot reorder or regroup an existing file's variables: new ones land at the end of the collection, and only a
person can drag them into place. So the Update check **lists** the colour variables that are out of order and moves
nothing ("Color variables: N out of order (…)"), naming the fewest to drag: the longest run already in order stays, the
rest are listed. A variable the canonical order does not name, a designer's own, is neither listed nor counted. The check
reads the order the host returns, which is host behaviour no shim here can confirm.

### The two file components

`_Section-header` and `_Headings` are **plugin-only template assets** (owner-confirmed), NOT engine defs —
they never touch `packages/engine/components/`, `index.ts`, or the component gates. Built by a targeted
constructor (`src/file-components.ts`, direct Plugin-API node building), placed on `↳ File Components`. Fonts
(Inter Regular/Bold/Semi Bold) load up front; an unavailable face is reported, never substituted silently.
Their exact per-variant typography is host-verified, not shim-verified — the same posture as
`createNodeFromSvg` (a Node shim modelling the numbers back would check the file against itself).

**The page header (owner decisions, 2026-09-27).** After `build-components` lands a set on its `↳ <family>`
page, `src/page-header.ts` places ONE `_Section-header` instance on that page: Size=Medium, FIXED width at the
content's width, HUG height, x on the content's left edge and its bottom 80px above the content's top (a
literal — a page-level `y` is not a bindable field). The title is the family (the leaf's first def's `name`
up to its first `.`: `Button`, `Checkbox`); the description is that def's `summary`. A rebuild finds the
header by its main component and adds no second one; it never touches Size, width or position, and writes
text only while it still reads the placeholder. A file with no `_Section-header` set skips the header and
the build result says so. The agent link shares this handler; the `use_figma` paste path
(`src/mcp-steps.ts`) does not place a header. Gated by `test-page-header.ts`.

**The canvas furniture (#2406 Q171, #2188 Q172/Q173; on every def since #2502, Q212 A).** File setup also builds `_Label` (the owner's
Prism 2 label: `Text` = Top | Left | Right | Bottom, `surface` = default | inverse, a `Show bracket` boolean, #9747FF
and #E0C7FF as literal colors) and `_inverse-backdrop` (a component whose fill binds the brand's
`color/inverse/background/primary`) onto `↳ File Components`, each on its own, so a file set up earlier gets them on
its next setup (`src/furniture-templates.ts`). After a build or an in-place update lands a set,
`src/canvas-furniture.ts` places `_Label` instances on the set's parent, outside the set: a column label above each
grid-axis value, nested row brackets to the left for the outer row axes (none for on/off axes), one "Inverse" bracket
outermost, and an `_inverse-backdrop` instance behind the inverse rows. For a def with a `surface` row axis, the engine's
`planSetLayout` groups `surface` outermost, so the inverse rows are one band. A set laid out before that reads as moves
in the update's dry run (`gridMoves` in `src/update-plan.ts`, Q173), and the apply re-lays its grid with every id kept;
until then it gets no furniture, so it never carries one backdrop per band. Labels and backdrops are tagged
`prism3`/`furniture`: a rebuild or update clears and redraws them, prune removes those whose set is gone, and they never
enter the set, so the update's hand-edit check and the as-built record never read them. The switch is
`CANVAS_FURNITURE` (engine), on for every def that builds a set; Icon and Spinner build single components and have
none. A row thinner than its label (the 1px horizontal Divider, #2568 Q258 A) keeps the label's own height, centered
on the row, with `Show bracket` off; every other row label spans its rows. Sets side by side keep `SET_GAP` (160) of white space between them, measured
from the outer edge of one set's labels and backdrop to the next set's (#2723, Q335 A): a build places a new set again
once its labels are drawn (`seatNewSet`), and Update moves a set that sits too close, or exactly where the earlier
400-frame rule put it. Gated by `test-canvas-furniture.ts`, which draws every def and measures the 160 on every
shared page.

**Which components get a usage panel or a spec (#5410).** Docs keeps one choice for each: None, All components or Chosen
components, by family lead (`src/output-choice.ts`, kept in the Docs record, `src/doc-settings.ts`). The panel, an agent's
`docs-select` and every draw read it. Specs words it as None, All and Only some, and Draw specs now draws one sheet whatever it says (#7131). A record from before the choice reads as Chosen with the specs the file holds, settled by
the file's next in-place update or specs draw. A spec with no usage sheets under its set takes their place (#5412); a draw the choice leaves out is
refused (#5416). `test-docs-choices.ts` holds it. Style guides have the same choice, by table key, and an agent's `style-guide`
is refused whole if it asks for a table left out (`agentStyleGuide` in `src/main.ts`; `test-panel-actions-command.ts`).

**Specs sheets (#4365, #4488 PR 7, #6803).** One sheet for each set, 2200 wide, from the shared Docs parts, and one way to draw it:
`specSheet` in `src/main.ts` reads the component (`src/component-facts.ts`, `src/component-records.ts`), the panel plans the sheet
(`src/component-sheet-plan.ts`), and `src/component-sheet.ts` draws it. Update file, an agent's `draw-specs` and **Draw sheet for
selection** all go through it.

- **A set of this file with a definition** gets its sheet in the row under it, 80 right of the usage sheets (`src/spec-panel.ts`). The
  row is one box: where something is in its way, the whole row goes under it, so a sheet is never refused for its place. One drawn from
  the selection is kept up to date like any other.
- **Any other component,** somebody's own or a library's, gets its sheet on the open page, clear of what is there. Nothing keeps it up to
  date, counts it or offers to remove it.
- **When** (`specKey`): none drawn, an earlier look, or another definition, brand or build of the set. It reads each variant's stamp and no
  layer, so a hand edit to the set doesn't make its sheet due.
- **For agents** is the end of a sheet whose component has a definition in this file (#7135): a table of facts (`src/agent-facts.ts`), then the
  component's spec as JSON in one text layer. The layer is cut to 12 lines (`maxLines`) and holds all of it. A right-to-left set's own sheet
  has neither: its component's sheet does.
- **No word on a sheet names Prism3** (#7134), because a client may read it. `test-agent-facts.ts` holds this section and that.
- **Counting:** Docs and Update file count components, a family as one (`specsRow` in `src/docs-state.ts`).
- **What was there before** goes only once the new sheet stands. One somebody changed goes whole into Earlier docs, a frame somebody wrote
  in moves to the new sheet, and a copy somebody made is left alone.

`test-spec-place.ts` holds these, and `test-component-sheet.ts` what a sheet says and how it is drawn.

**What each Docs output is in the file (#4882).** `docs-state-request` is answered by `docs-state`: a row each for the style
guides, usage, specs and the cover, saying what is drawn, to draw, out of date and why, and why its last draw failed
(`src/docs-state.ts`). It works from the read Update file's rows count from, by the same rules, so the two agree, and loads no
page while that read stands. With `edits`, a second answer adds what somebody edited by hand, which walks every drawn layer. A
failure's reason is kept while the plugin is open. `test-docs-state.ts` and `test-docs-choices.ts` § 8 and § 10 hold it.

**The usage sheets (#846, #4488).** Under every family's lead set, a build or an update draws the component's usage as one
frame of sheets, Overview, Variants and Guidance, 2200 wide each and 200 apart. What they say is `src/usage-plan.ts`, from the
engine's doc section model (`component-doc-sections.ts`), the one the Markdown page renders; a section with no data is not drawn.
How they look is `src/usage-sheet.ts`, from the shared Docs parts (`src/docs-parts.ts`) on File Components, so they need no other
set and no Update file builds one for them. Overview's **Built from** has a row for each component inside this one, with the first
sentence of its part's note. **Used in** lists every component whose `composesWith` names it, with a row for each other member of its
family that is held outside the family (#7135). A component is built after its parts, so the names of sets built later get their links once
the run's last set is built, or when a run is stopped or the sets left are taken off the queue (`linkLate`): on the sheet as it stands, and
only where nobody has edited it. Icon, Spinner and ProviderLogo are built as separate components with no set, so their names don't link. Examples are instances of the set's own variants, on a stage pinned to Light and one to
Dark, and to the inverse ground where the set has it.

**Variants (#7135)** is there for a set with a property to choose or a part to switch. It holds the sizes, then every value
in every state on each surface, then the optional parts and every other property, which `src/other-variants.ts` picks by rule from the set
itself. It counts the set's variants. A piece that is
nothing but a see-through fill stands on a checkerboard (`src/see-through.ts`). Each is the same table (`src/variant-table.ts`): it fills the column, a
property that doesn't fit across goes down as a group of rows, and a thin dashed line is between all cells. With Arabic on, the last section shows the component's `rtl/` set, in that set's script mode and with the sample Arabic of
`src/rtl-samples.ts`. Before it, How much text fits says about how many characters of the component's main text go on one line, in each
size, and what the definition says of its texts: a length to aim for, and what a longer one does. It counts only where the words set the width: the nearest box with room on both
sides of them hugs them (`contained`, `src/text-fit.ts`), as on a button, a tag or a tab. The rest keep the rows. The room is read off the layers, at 320 wide or the widest the component
gets, shared equally by the items of a row, and Figma sets one sample sentence in the text's own font. Building or updating the `rtl/` set draws the component's sheets again (`followTurned`), unless somebody has edited them.

- **Where** (`src/sheet-place.ts`, Q4488.3 A): 160 under the set, at its left edge, or under whatever is already there. A set never
  makes room for a sheet and nothing that seats a set reads one as in its way. Once a run's sets are in place, `settleSheets` moves
  each row a set or its labels has reached. A specs sheet follows 80 to the right, or takes the place where there is no usage.
- **When** (`src/usage-draw.ts`): `docPanelDue` counts sheets that are missing, drawn from an older plan or look, link to sets that
  are gone, show variants that changed, or are out of their set's place.
- **What was there before** goes only once the new sheets stand, and only while it still holds what was drawn
  (`panelPrint`, `src/doc-panel.ts`). One somebody edited is moved whole, renamed "(edited)", into the page's one "Earlier docs" frame
  (`src/earlier-docs.ts`), which Clean up offers to remove, unticked. The print reads what each part's copy shows (`src/shown-words.ts`),
  because Figma doesn't list a part's words in `overrides`. A sheet an earlier build printed without them is replaced only where it
  shows what the new one does; otherwise it can't be told, and is kept, named "(kept)" (#6881). Words typed on an example count too
  (#6886). Each earlier sheet is read again as it is removed, and a new one somebody worked on while it was drawn (`src/draw-watch.ts`)
  gets no print of its own, so the next draw keeps it (#6887). A panel from before the sheets is treated the same.
- **A brand's own words** go in four marked frames (`src/brand-words.ts`, #7135): About, When to use and When not to use, and a hidden
  Examples section. Writing in one is no edit of the sheet. A draw moves each to the new sheet before the old one goes (`carry`,
  `src/usage-draw.ts`), and everything else reads such a sheet as somebody's (`src/usage-read.ts`). `docs/50-brand-words-on-docs-sheets.md` says how
  to find and fill them; `test-brand-words.ts` holds that none is lost.
- **The tag** is still `prism3`/`docPanel`, never `furniture`, because the labels' clear removes what it finds.

A taxonomy page's sets share one pair of sheets, under its lead's set (`lead` in `src/file-taxonomy.ts`: Button, and the Row for
Checkbox, Radio and Switch), titled with the page's name (#2927, #2970). In Anatomy, repeated parts (`item1`…`item3`) are one entry, and
every number is on an example, on its part: found by its path in the def's part tree, shown through the boolean that hides it, or
drawn on one more example of the member that holds it (`src/part-markers.ts`, #2916). A number's line crosses no words, no control and
no other number, and ends on something its part draws (`routeMarks`, #6847). Gated by `test-anatomy-markers.ts`, `test-usage-sheet.ts`,
`test-usage-place.ts` and `test-doc-panel.ts`.

**Interactive components (#2466, owner decision Q238 A).** Every set whose `state` axis holds `rest`, `hover` and
`pressed` (the button family, icon buttons, tag, tab, and the checkbox, radio and switch controls) gets prototype
reactions on its members: Rest → Hover on While hovering, and Rest and Hover → Pressed on While pressing, each
`CHANGE_TO` the sibling matched on every other axis. Rest keeps its own press reaction for touch prototypes, which have
no hover (owner decision Q344, #2733, reverting #2703's hover-only chain). Every other state has none. `src/reactions.ts` plans them from the
member names; the executor writes them from that plan on every build and every in-place update, after every other
write, because a reaction names its destination by node id and a member an update re-adds comes back under a new one
(docs/18 §3). They are in the as-built record, so the dry run reads a reaction a designer removed or changed as a hand
edit, a missing or extra one as "to update", and one pointing at a member no longer in the set as dangling. Gated by
`test-reactions.ts`. The `use_figma` paste path writes the same reactions through the same pass (`writeSetReactions`),
in a script of its own right after a set's last chunk, from the planned member names that script carries (#2564,
`runComponentReactions`, `test-paste-reactions.ts`).
They are not recorded there: the paste path writes no as-built record, so an in-place update cannot repair them, the
same as everything else on a paste build. A member that already has reactions is left alone, so a re-paste keeps a
designer's edit (owner Q on #3287).

**Unused icons (#4100, owner decisions #3076 Q4 A and #5052 Q6 A).** An icon the brand's icon map replaced, or one of the
six #5123 retired, is kept by an update and marked deprecated. While the file holds any, the Queue lists **Remove unused
icons**, which names each one and starts unticked; the master checkbox never ticks it. A tick holds while the list is the
same, through closing Updates, until another brand is loaded (#6631). Ticked, the update saves
its version, writes the sets, then reads each named icon again and removes it only if it carries Prism3's stamp and its own
as-built record, was not edited by hand (its drawing or its description), is not published, has no instance in the file and
is named by no component property, as its default or a preferred value. A record that can't show a redraw, or a description
with no record that is not Prism3's own words, keeps the icon. So does a bound paint whose opacity moved. An update that
upgrades an old record lists what it could not prove (`Baseline.unproven`), so the icon stays kept on every later check. An icon Capture baseline
recorded, or one an update of the icons is about to record again while this list would keep it, is marked `memberUnproven`
and stays kept, since the new record holds a person's edit as built. The row and the guide say what the record can't show
(Q5 A, #5709). Prism3's own icon swaps list every icon (#4164), so those lists
are no use: the removed icon's key is taken out of them. The instance count is the last thing awaited before the delete, the
properties are read after it in the same turn, and a read that fails keeps the icon. Every icon kept is named with why; one
with no stamp is never listed. An agent's check returns the same offer as data
(`data.update.retire`) and can't ask for the delete. Code: `src/icon-retire.ts`; tests: `test-icon-retire.ts`.

**The UI trigger for `file-setup`** is a step of Studio's Update file checklist, Set up file, shown on a file that is
not set up yet (Q668 A), and on a set-up file that lacks something setup builds, such as a deleted template, where it
starts unticked and names what is missing (#3467, Q3 A, `setupOfferedOf` in `apps/studio/src/state/update-file.ts`).
It runs the same main-thread action as the agent command (`ACTIONS.fileSetup`). An agent that runs `file-setup`
before `apply-theme` finds the Cover empty, because setup draws the cover only from a saved brand and `apply-theme`
does not draw it: run `file-setup` again after `apply-theme` to draw it (#3467, Q6 A).

## Scope (#111 / #1553 — the same writes with the plugin closed, over the Figma MCP)

An agent can apply a theme and build components through the Figma MCP's `use_figma` tool (plain Plugin
API JavaScript, at most 50,000 characters per call) without this plugin open. The paste path REUSES the
executors rather than restating them:

- `src/apply-theme.ts` — Apply Theme's write sequence (fonts, pre-flight, the six executors, persist),
  lifted out of `main.ts` unchanged so a second driver can run it; `main.ts` keeps the report.
- `src/theme-ports.ts` — the host → port adapters both drivers bind through.
- `src/mcp-steps.ts` — the runtime inside each script: one step per executor, the shared-plugin-data
  probe with its ledger fallback, and the `figma` adapter that lets the engine's component payloads run
  where `loadAllPagesAsync` is not implemented. Typechecked under `tsconfig.main.json`.
- `mcp-paste.ts` — the Node generator: slices every plan to a 45,000-character script, bundles the step's
  executors with esbuild, orders components by `build-deps.ts`, and compares a read-back with the plan.
- `test-mcp-paste.ts` — the gate: the paste scripts and `runApplyTheme` against one file model, compared
  projection by projection (variables, values, aliases, scopes, modes, the four style kinds, the #1581
  stamps, the #131 brand), plus a size check on every script for every example brand.

The CLIs and the runbook are in `tools/figma-mcp/`.

## Scope (the agent link — an agent drives the running plugin by command)

"The plugin does the writing; the agent does the triggering and reading of the output." With the owner's
**Agent link** switched on (the **Agent off** / **Agent on** toggle at the left rail's foot, #5866), an agent sends a command and reads back a structured result. One protocol, two
transports: A, the file mailbox, and B, the local desktop bridge.

- ✅ **One protocol** — `src/agent-protocol.ts`, context-neutral like `messages.ts` (compiles under both
  tsconfigs): the command envelope `{v, id, cmd, args, issuedAt}`, the result envelope
  `{v, id, cmd, ok, startedAt, finishedAt, engineVersion, transport, result|error, progress?}`, the
  commands (`AGENT_COMMANDS`: `status`, `apply-theme`, `build-components`, `file-setup`, `style-guide`, `prune`,
  `readback`, `update-components`, `update-file`, `capture-baseline`, `adopt-members`, `draw-specs`, the panel's own
  actions, the read-only commands and the layer writes below; the whole list is `docs/public/reference/commands.json`) and the validation both transports share. Unknown command, wrong version and malformed args are failed results,
  never silence.
- ✅ **Color overrides** (#3394, Q3394.1–.7 A) — `set-override` (`src/set-override.ts` plans, `main.ts`'s `setOverride`
  writes) changes Theme color overrides: 1 to 32 changes, all or nothing, judged on the final state. A preview writes
  nothing and returns a `previewHash`; the confirm echoes it and runs the Theme write through `ACTIONS.applyTheme`. A
  change that puts a contracted pair below its minimum refuses the whole list, by pair and ratio. Its verdict is
  `override-result`, History's "Color override" row (the Activity drawer's until #4992 S4). `test-agent-link.ts`'s `set-override/*` arms hold it.
- ✅ **Read-only node commands** (#3147 Phase 2a, Q3147.10 and .14 A) — `inspect`, `component-keys`, `audit-frames`
  and `snapshot` (`src/agent-reads.ts`) read any layer, so a file where Prism3 is open needs no second plugin for the
  reads an agent makes there: keys and properties in the master, the done check on a rebuild, a local picture. They
  post no verdict (their value is `result.data`) and write nothing: `test-agent-link.ts` and `test-agent-bridge.ts` run
  each over its transport against `NodeShim` (`file-shim.ts`), whose write log must stay empty, and compare the data
  with the literals in `agent-read-fixture.ts`. Walks are capped, and a layer that throws on read is listed
  `unreadable` while its siblings are still read.
- ✅ **Sizes a brand turned off** (#5556, owner decisions Q4 B and Q6) — `componentSizes` narrows a def before it is planned,
  so a turned-off size is in the file and not in the plan. The dry run lists it as its own case (`sizesOff`), never a drop,
  and Update file removes it only when the person ticks **Remove sizes turned off** (`src/size-removal.ts`; an agent's
  update leaves it and says so). A size goes whole or stays whole: any use of one variant keeps the size, marked
  deprecated, with where. The removal runs once every set is written, parents first, and reads each size again right before it goes: records, instances,
  properties, added variants and Stop. A prototype link to a turned-off variant isn't counted (#5883). A kept size is offered
  again the next time its set is checked; one turned back on is adopted, not built twice. Files that use the
  library can't be seen, and the row says so. No executor change. Held by `test-size-removal.ts`, and
  `test-size-removal-table.ts` for what a person can change on a variant: its rows are that table, each run through `main.ts`.
- ✅ **`panels-clean` of the style-guide tables** (#4994) — `of: 'tables'` counts, then with a confirm removes, the tables
  nobody has changed, annotated, linked or locked (`untouchedTables`), only while Docs ›
  Style guides is None, after a named version. Every `panels-clean` confirm echoes the `previewHash` its count gave in this
  same window. Tables go only where the person can be asked: not through the mailbox. While style guides
  are kept, the tables Clean up offers are ones a person changed, moved or copied, so an agent is refused and a person
  decides in the panel. Over the bridge, a client that can show a question asks the person
  before every confirm (`cleanDocsQuestion`), and the yes is good for that window alone (`start`'s `only`).
- ✅ **`stop-run`** (#4994) — an agent's own Stop (`src/agent-stop.ts`), by the run's id, for the runs and at the boundaries a
  person's Stop has: an update after its set, a style guide after its table. The dispatcher and the bridge answer it at once,
  ahead of the command it is about. It reaches only a run an agent started: a person's run has no id here. The stopped run's
  result says `stopped: { by: 'agent', at }`. The mailbox takes one command at a time, so there it arrives after the run.
- ✅ **`size-usage`** (#5556) — how many instances each size of each component has in the open file, and where
  (`src/size-usage.ts`), so a brand can see which sizes are unused before `componentSizes` turns one off. It never lets a
  size read as unused when a person uses it: slot content, a nested layer changed from its component's, a duplicate of a
  Prism3 component and an edited panel all count as `placed`, and so does anything that can't be told apart. What it
  couldn't read (a variant name with no size, a page, a variant's instances) marks each size it could touch `incomplete`,
  which means "not known to be unused". One search per page, then each sized variant's own `getInstancesAsync`, a batch at
  a time; only a panel that holds one is walked. Files that use the library can't be counted, and every answer says so.
  Held by `test-agent-link.ts`'s `sizes/*` arms.
- ✅ **Guarded layer writes** (#5316 and #5317, #3147 Phases 2b and 2c) — `set-properties`, `swap-instances` and
  `restyle-text` (`src/agent-writes.ts`), and `rename-layers`, `set-layout`, `annotate` and `set-text`
  (`src/agent-layer-writes.ts`). All write only through `src/agent-write-guard.ts`: a named version first, only the listed
  layers, never a FINAL page, a locked layer or an `Original · …` copy, and no spec override on an instance. They share one
  operation, Layer edits. The last four preview first, and a confirm must echo the preview's `previewHash`.
  `test-agent-writes.ts` and `test-agent-layer-writes.ts` hold them.
- ✅ **`activity`** (#3309) — History's runs this session (the Activity drawer's until #4992 S4), newest first, so an agent can read the result of a
  run the owner started from the panel: op, time, verdict, headline, lines, each set built with problems and its
  reasons, and the build stamp. Read from `src/activity-log.ts`, the main thread's memory of every verdict it posted to
  the panel plus the panel's own summaries of a multi-set build and of Update file's run (`activity-note`). It posts no
  verdict and writes nothing; `test-agent-link.ts` and `test-agent-bridge.ts` assert the write log stays empty. Beside
  them, `kept` (#5343) is the History the file keeps (#5176, `src/history-record.ts`), each run with who ran it and its
  engine, so an agent reads earlier sessions' runs too.
- ✅ **`context`** (#3300 B, Q3300.2 A) — what the open file is, for an agent's first read: the stored brand and its modes,
  the variable collections, the sets the as-built ledger names and which are due (no page loaded, so `partial`), the read
  and write commands, where to read more (the bridge's resources) and the engine MCP server to use for brand work. It
  lists what Q3147.11 protects by default (`PROTECTED_DEFAULTS` in `src/agent-reads.ts`, one constant for Phase 2b's
  guard to read too): pages whose name contains FINAL, locked layers and `Original · …` copies, from one capped walk. Posts no
  verdict and writes nothing (`no-write/context` over both transports).
- ✅ **No parallel path** — `main.ts`'s handlers report to an `ActionSink`; the panel passes one that posts
  exactly what it posted before, and the dispatcher (`src/agent-dispatch.ts`) passes one that captures the
  verdict plus the structured `data` each handler now exposes. Both callers reach the handlers through ONE
  `ACTIONS` table, and `test-agent-link.ts` fails by name if either stops doing so.
- ✅ **Transport A, the file mailbox** — `src/agent-link.ts`: while the link is on, the main thread polls
  `figma.root`'s `prism3agent` shared plugin data about once a second, claims one command before running
  it, runs commands in send order, one at a time, writes the result (chunked past 90 kB), keeps the last 20
  and publishes its own state to the `link` key. Commands queued before the link was switched on are
  answered `stale`, not run. The agent side is `agent-snippets.ts`, printed by
  `tools/figma-mcp/agent-link.ts` (runbook: `tools/figma-mcp/README.md` §5).
- ✅ **Off by default, never persisted in a release build**; the panel shows whether it is listening and the last
  command's headline. A **dev build** (`dist/`) remembers the owner's switch across launches, per person and per machine
  (#4994, pre-release); closing the plugin turns the link off without forgetting it. When a launch switches it back on
  by itself, a one-line canvas notice says so (`AGENT_KEPT_ON_LINE`, owner decision C on #4998); a manual switch-on shows
  none. The release builds carry none of that, and `lint-release-bundle.ts` checks it (`[dev-agent-link-kept]`,
  `[dev-agent-link-kept-notice]`). Commands are data mapped to handlers by name — nothing in a command is evaluated, in a release build.
  A **dev build** (`dist/`, `PRISM3_DEV` true) answers one more, `run-code {code, timeoutMs?}`, which runs `code` in
  the main thread as the body of an async function and returns its value in `result.data.value` and its console
  lines in `result.logs` (#2530, owner Q239 A). A timeout stops the waiting, not the code: the run may still be going,
  and a write it makes afterwards can still land. It exists so a lane can probe a file without swapping plugins. The
  release build (`npm run build:release`) does not carry it, and `lint-release-bundle.ts` checks that.
- ✅ **Tested through the real `main.ts`** — `test-agent-link.ts` installs a host model as the global
  `figma` and imports `main.ts` itself, then drives the mailbox with the exact scripts the CLI prints.
- ⏭ **Not verified live:** whether a `use_figma` write reaches an open plugin through multiplayer, and how
  fast. The mailbox polls so either route works; the first live run confirms it.
- ✅ **Transport B, the local desktop bridge** — `tools/figma-bridge/server.ts` (a stdio MCP server plus a
  hand-rolled RFC 6455 WebSocket server on `ws://localhost:17331`) and `src/agent-bridge-relay.ts`: while
  the link is on, the UI iframe holds the socket (the main thread has no WebSocket; docs/18 §1) and relays each command
  to the same dispatcher the mailbox uses. It streams progress and console lines back. Since #3147 the
  relay ships in the network build ("Prism3 Studio"), whose manifest lists that one origin in
  `networkAccess.allowedDomains`; "Prism3 Studio Offline" carries no socket and offers the mailbox only.
  A connection becomes the plugin only by proving a pairing token (#3204): the server issues a one-time
  code on demand (`figma_status` while no plugin is connected, or a `--pair` start; it lasts 10 minutes), the panel asks for it once per machine, and the token it gets back is kept in `figma.clientStorage`
  (`src/bridge-auth.ts`). The server also refuses an upgrade whose `Origin` is not `null`, as defense in depth:
  a web page's sandboxed iframe sends `null` too. Gates: `test-agent-bridge.ts` (`origin/refused`, `pair/*`),
  `lint-release-bundle.ts` and `lint-network-reach.ts`.
- **Work that isn't in the file** (Q5976.4.5) is kept in `figma.clientStorage` as the person works (`src/kept-edits.ts`), for
  30 days and up to 1 MB a session, one entry for each opening, because Figma's close event can't wait or ask. The next open offers it. A session that has
  written nothing to a file makes no id for it (#4720), so its work is kept under the file's name, and the offer says another
  file can have that name. The two builds have two plugin ids, so each keeps its own.
- ⏭ **No `cleanup` command** — no panel action removes components, and the link routes only to those.

The iframe entry is now `src/ui/entry.ts`: it imports the studio entry `apps/studio/src/entry.ts` (which mounts `apps/studio/src/main.ts`) whole and unchanged (one UI,
no fork) and mounts the Agent toggle into the rail's `rail-agent` slot, Minimize into its `rail-minimize` slot
and the library home's Agent link switch into `home-agent`, which only the plugin's frame renders, so the web build
carries none of it.

## Scope (#5563 — the scan a remap reads)

`src/layer-scan.ts` reads chosen layers, the selection, a page or the whole file, and says which layers hold each value
and what each uses it for: colors by the kind of layer they paint, spacing, corners, stroke width (#5631), whole text
settings, and shadows. It is separate from the file facts scan behind Start, which counts values and forgets where they
are; `test-layer-scan.ts` holds the two counts equal over one file.

- **Every layer is read and marked, never skipped:** `instance`, `hidden`, `locked`, `original` (an `Original · …` copy)
  and `final` (a page named FINAL). What to do with a marked layer is the caller's choice.
- **Each layer names the variable modes in force on it**, so a value can be compared in its own mode and brand.
- **It pauses at any layer** once about 50 ms of work has run (`scanTick`, `pace.ts`), so one very large frame does not
  hold Figma, and it can be stopped: it then returns what it has, with `partial: true`. Start's scan pauses the same way.

The messages are `layer-scan` (with a `scope`), answered by `layer-scan-progress` and `layer-scan-result` or
`layer-scan-error`, and `scan-stop`. The result's `own` names the variables and styles that are the open brand's
(`src/own-bindings.ts`), so the page can leave those alone, and its `targets` is what a value can be matched to: the
brand's variables and styles in this file (`src/match-targets.ts`). `select-layers` selects the layers that hold one value.
It writes nothing.

**Remap writes what was matched** (`src/remap-apply.ts`), on `remap-apply`: a named version first, then each layer once, read
again just before so that one edited since the scan is left alone. It holds the file as every write does, pauses as a scan does,
and stops after the layer in hand on `remap-stop`. It answers with `remap-progress`, then one `remap-result`, which is also its row
in History: what changed, what did not, and why. Instances are never touched. While it runs and another
page is open, the Updates rail shows it, with its own Stop.

**A run keeps its matches in the file** (`src/remap-saved.ts`), as shared plugin data on the document, once it has changed a
layer. `remap-saved-read` asks for them, answered with `remap-saved`, which also comes just before each scan's result and after a
run. The page fills one in when the same value turns up, and only where the role is still what it was when it was matched.

**What a scan reads is chosen first, on screen.** The scope control (`apps/studio/src/shell/scan-scope.ts`) offers
Selection, This page and Whole file, and the page's frames, where picking one selects it on the canvas. Start's "From this
Figma file" uses it, and so does Remap. Selection stands while something is selected and This page when nothing is; Whole file
never stands unless picked. While a control is on screen the panel sends `scan-scope-watch`, and `src/scan-scope.ts` answers
with `scan-scope`: names, types and sizes, now and as the selection moves, and never what a frame holds. So nothing is read
until Scan is pressed, and the control states no layer count. `select-frame` selects a picked frame.

**Matches not applied yet stay on this computer** (R5 A), in `figma.clientStorage`, by the rules of the panel's unsaved work
(`src/kept-edits.ts`, under `prism3:remap-left:`): 30 days, and nothing written to the file. The panel sends its own with
`remap-keep` as each match is made, since closing a plugin can't wait. The first `remap-saved-read` of a session is also answered
with `remap-left`, what earlier sessions left. Studio's `state/remap-left.ts` keeps a record of every answer and draws
the list from it: a scan, stopped or not, a tick and closing never take a match out.

**`layer-scan-changed`** says once that what the last layer scan read has changed (`src/scan-changed.ts`), from `nodechange` on
the pages it read. Moving or resizing a layer doesn't count. Development builds only.

**Remap's page is in the development build only.** `apps/studio/src/shell/remap.ts` is the rail's seventh area, after Docs:
the scope control, the scan with Stop, the matches with their preview, Apply with Stop, and the result. `PRISM3_DEV` guards its rail
entry (`shell/pages.ts`) and its page (`shell/frame.ts`, `main.ts`), and the write itself (`src/main.ts`). esbuild drops them from the two releases, and
`lint-release-bundle.ts` fails by name (`dev-remap-tile`, `dev-remap-page`) if either comes back. Shipping it is taking
those guards out. With seven areas the rail tightens its tiles below 466px (`rail.ts` `fit`), so they all fit at 380 × 420.

## Scope (#2879 — a file that uses a published Prism3 library)

- ✅ **Detection** (`src/file-kind.ts`) — in a file with no saved brand, the plugin reads the local collections and the
  current page, for at most 1.5 s, before it opens anything. It opens the library home when an instance, a bound
  variable or a style on the page is remote and carries a stamp Prism3 wrote (`memberStamp`, `modes:owned`, `owned`), and
  the file has no Prism3 collection of its own. Anything it can't confirm, a failed read and a check that runs out of
  time all open Start. Gate: `test-file-kind.ts`, which also opens a library file through the real `main.ts`.
- ✅ **The library's name** comes from the enabled-library list, by the key of a stamped collection that a layer or a
  Prism3 instance binds to. With no such collection, with two Prism3 libraries in use, or with a lookup that fails or
  outlasts the budget, the home says "Prism3 library". The name never changes which window opens.
- ✅ **Docs on the library home** (#4882, PR 11; `library-docs.ts`) — Specs' part for the component selected in Figma, alone
  (#7131). `sheet-watch` follows the selection while the home shows, and `src/sheet-pick.ts` answers with what is selected and where
  its sheet would go. One placed copy gives the whole published set, so nothing is imported.
- ✅ **Measured in Figma** (#4365): a published component carries its stamp and records into a file that uses it.
- ⏭ **Not measured in Figma** (#2979): whether a collection's and a style's stamps travel too, and how long the check takes
  on a large page. Where none does, a page with only variables or styles from the library opens Start.

**Checking it in a real file.** It needs a published Prism3 library, a second file that has it enabled, and the
development build (`run-code` isn't in the release).

1. In the library file, run Update file, then publish. In the second file, on one page, place two or three of its
   components, bind a frame's fill to one of its colors, and give a text layer one of its text styles.
2. Open the plugin in the second file. Note which opens: the library home, with its name and version, or Start.
3. Turn on the Agent link and have the agent send `run-code` with the body below. It only reads. Post the answer on
   #2979: `memberStamp`, `modesOwned` and `styleOwned` are the first stamp of each kind found on something remote, `''`
   means it was remote with no stamp, and `null` means nothing remote of that kind was found.
4. Repeat steps 2 and 3 on the largest page of a real product file. `ms` past 1500 means the check gives up there and opens Start.

```js
const t = Date.now(), out = { instances: 0, memberStamp: null, modesOwned: null, styleOwned: null, libraries: null, layers: 0 };
const read = (n, k) => n.getSharedPluginData('prism3', k);
const seen = new Set();
const fresh = (id) => !seen.has(id) && !!seen.add(id);
const stack = [...figma.currentPage.children];
while (stack.length) {
  const n = stack.pop(); out.layers++;
  for (const v of Object.values(n.boundVariables ?? {}).flat()) {
    if (out.modesOwned || v?.type !== 'VARIABLE_ALIAS' || !fresh(v.id)) continue;
    const x = await figma.variables.getVariableByIdAsync(v.id);
    if (x?.remote) out.modesOwned = read(await figma.variables.getVariableCollectionByIdAsync(x.variableCollectionId), 'modes:owned');
  }
  for (const f of ['fillStyleId', 'strokeStyleId', 'textStyleId', 'effectStyleId', 'gridStyleId']) {
    if (out.styleOwned || typeof n[f] !== 'string' || !n[f] || !fresh(n[f])) continue;
    const s = await figma.getStyleByIdAsync(n[f]);
    if (s?.remote) out.styleOwned = read(s, 'owned');
  }
  if (n.type === 'INSTANCE') {
    const m = await n.getMainComponentAsync();
    if (m?.remote) { out.instances++; out.memberStamp = out.memberStamp || read(m, 'memberStamp'); continue; }
  }
  if (n.children) for (const c of n.children) stack.push(c);
}
out.ms = Date.now() - t;
try { out.libraries = (await figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync()).length; } catch (e) { out.libraries = String(e); }
return out;
```

## Scope (#4469 — the component manifest, for agents)

- ✅ **`src/component-manifest.ts`** — after Build, Update file and Set up file, the plugin keeps a list of the
  component sets it built in the file's root **shared** plugin data (`prism3` / `componentManifest`, draft names):
  each set's def, name and node id, its component key once published (`null` until then; owner decision Q2 A,
  read off the host at each write, never committed here), and each property with its allowed values and its
  default (owner decision A).
  Shared, so an agent's own plugin run can read it; nothing is drawn on the canvas. Generated from the plans the
  executor builds from, never written by hand; a variant's default is the set's first member, its `defaultVariant`.
- ✅ **Parity** — `test-component-manifest.ts` lays the whole catalog's manifest against the committed component
  contract, and `test-build-completed.ts` proves the real `main.ts` writes it on a build and an update and answers
  Export manifest (Docs). How an agent reads it: `skills/prism3-rebind`, section 2.
- Standalone components (the icons, the spinner) have no set, so they are not listed.

## ⚠️ The plugin does NOT auto-update when the web UI changes

The iframe UI is **built, not referenced** — `build.mjs` bundles + inlines the studio UI (entry `apps/studio/src/entry.ts`) into
`dist/ui.html` at build time (it must: the iframe has no server to fetch code from). So
`dist/` is a **gitignored build artifact** that only reflects `apps/studio/src` as of the last build. **Editing
`apps/studio/src` — or pulling web-lane changes on `main` — does nothing to the plugin until you rebuild.** This
is the #1 way the plugin drifts stale (it silently shows a week-old UI).

**Keep it in sync, pick one:**
- **During a plugin session:** run `npm run watch -w @prism3/plugin` — esbuild auto-rebuilds `dist/` on
  every `apps/studio/src` *and* `apps/plugin/src` change. (Reload the plugin in Figma to see the rebuilt UI; Figma
  re-reads `dist/ui.html` on each launch — no re-import needed.)
- **One-shot before testing:** `npm run fresh -w @prism3/plugin` — a clean rebuild that reminds you to
  reload in Figma. Use this after pulling `main` if you're not running `watch`.

### The inlining is `String.replace`, and the replacement MUST stay a function (#496)

The bundle is spliced into the HTML template with `String.replace`. A replacement **string** interprets
`$` patterns — and ~530 KB of bundled UI legitimately contains `'\\$&'` (the standard regex-escape
idiom). As a string, that `$&` expands to the *matched text*, injecting a literal `</script>` mid-bundle
and truncating the inlined script: the panel renders **blank**, from a build that exits 0 with both
typechecks clean. Passing a replacer **function** suppresses `$` interpretation.

So `() => \`<script>${js}</script>\`` is load-bearing — **do not collapse it back to a template
string**; it looks identical and is not. The build asserts exactly one `</script>` and that the dev-only
module tag did not survive, because `dist/` is a gitignored artifact no other gate reads back: without
that assertion, this is invisible until you open Figma.

## Which build is running (#836)

Every checkout of this repo builds a `dist/` under the **same plugin id** (`prism3-theming-plugin`), so
Figma lists them all as one dev plugin and gives you no way to tell which one it launched. With worktrees
in normal use, that regularly means several importable entries and no visible difference between them.

`build.mjs` stamps `<ISO seconds> <source tree token> <commit>` into **both** bundles (the tree is a hash since #1117, the commit since #3239), and it shows up in three
places — **listed in the order they actually detect a mismatch, which is not the order you would guess:**

| Where | Reads | What it catches |
|---|---|---|
| **The plugin console, once at load** | `[prism3 #836] Built from /private/tmp/p3-buildid at …` | **Everything, including the clean run.** The only channel that reports before you suspect anything |
| Every theme-write and component-build verdict | `… 4 misses. Built from /private/tmp/p3-buildid at 2026-08-26T21:55:28Z.` | A **failing** run, where the detail row is open. Also travels with a copied bug report |
| The rail chip, beside the engine version | `p3-buildid 08-26 21:55Z` — hover for the full path and the reason | Confirmation, once you already suspect a mismatch and scroll to it |

**Measured at the plugin's own default window** (1280×900, `main.ts`'s `DEFAULT_SIZE`): the chip's bottom
edge is at 978px — **78px below the fold**, last of 13 rail children in a document with 3191px hidden. And
on a clean run the verdict row renders no box at all: `#apply-detail` is in the DOM with `textContent`
empty, because `openDetail = m.ok ? null : 'apply'`. So in #836's own motivating scenario — a run that
reports success while emitting from the wrong bundle — **both panel surfaces are unreachable and the
console line is the whole mechanism.** Neither of the other two is a substitute for it, and the chip is
not the thing to optimize on the assumption that it is doing the detecting (#1107).

**Read the tree before diagnosing anything else.** On 2026-08-26 an afternoon went into a wrong emission
that was blamed on the emitter: the manifest path was checked and came back **correct**, and four
rebuilds and a three-way byte differential proved the bundle at that path was correct too. Figma was
running a *third* checkout's `dist/`, built two days earlier. The path is stamped as the resolved
realpath (`/private/tmp/…` on macOS), which is the form Figma itself reports — so it compares directly
against the manifest path without the `/tmp` vs `/private/tmp` detour that made that check look clean.

Two fields rather than one, because they catch different failures. The tree catches the wrong checkout;
the **build time** catches the right checkout never rebuilt, which the tree cannot see — `dist/` is
gitignored, so no `git pull` or branch switch touches what Figma runs. That is the failure mode the
section above is about, now visible from inside the panel instead of only in this README.

Not a commit SHA: two worktrees on the same commit is a normal state here and a SHA cannot separate
them. The path makes the commit derivable (`git -C <tree> log -1`); the commit does not make the path
derivable, and the path is the half you can act on.

**The commit, beside the tree (#3239).** The tree alone cannot show a checkout that is stale: on
2026-10-31 a `git pull` failed silently, the rebuilt plugin still had the fixed bug, and the stamp read
the same `tree-…` as every build before it. So every build (`build`, `fresh`, `build:release`) now stamps
`<ISO seconds> tree-<8 hex> <commit>`, where the commit is the short sha, `<sha>-dirty` when the tree has
uncommitted or untracked changes, or `git-unavailable` when git cannot run. The chip, the verdict note, the
console line and the agent link's `link` record (its `build` field) all carry it. The build also prints:

- `⚠ This checkout is N commits behind origin/main. Pull, then rebuild, to get the latest fixes.` when a
  `git fetch` works and the checkout is behind. The build still succeeds.
- `⚠ git did not run, so this build cannot say which commit it came from: <git's own words>` when git
  cannot run, which is what a pending license prompt on the build machine looks like.

The wording is DRAFT for the owner. The git calls live in `git-stamp.mjs`, and `test-git-stamp.ts` drives
them with a stubbed git.
