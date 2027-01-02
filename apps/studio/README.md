# @prism3/studio — the web Studio

The first **rendering host** over the Prism3 engine core (see `../../docs/09-architecture-and-repos.md`
and `08-theming-interfaces.md`). It imports the same pure engine modules as the Figma
plugin, which runs this UI whole in its panel, and renders from the shared contracts:

- **Settings** from the lever manifest (`packages/engine/levers.ts`).
- **Live component preview + per-mode contrast overlay** from `previewSpec`
  (`preview.ts`) resolved through `resolvePreview(theme)` (`resolve-preview.ts`).
- **Generated palette ramps** straight off `brandTheme(input).palettes`.

The point is continuity: a lever added once in the core appears here and in the
Figma plugin without touching either UI (docs/08 §4).

## Shell

The shell is a rail of areas: Theme · Components · Docs · Export (#2909, IA v2;
`src/shell/pages.ts`; the Docs area's id is `documentation`, #3553 Q-UI9 A). Theme holds the levers as a tab row in the order a theme composes: <!-- tabs: row -->
Brand, Color, Type, Shape & depth, Motion, Layout. Each page puts its levers beside the live
preview, which has its own mode selector. What each area holds today: **Scope**, below.

Color-axis edits re-resolve the engine and repaint only the volatile region (ramps or
preview), so knob focus is never lost. An edit the engine refuses goes back to the value it had, with the reason in the
error strip, so the edits after it are kept (#6053).

## Run

```bash
npm ci               # from the repo root (workspaces)
npm run dev          # esbuild dev server on http://127.0.0.1:5173 (build.mjs --dev)
npm run build        # bundle to apps/studio/dist/ (build.mjs)
npm run typecheck    # tsc --noEmit
```

The engine core stays **buildless** (run via `tsx`); only this adapter bundles it.
Imports reach the engine by name (`@prism3/engine/…`) and pull in
**pure modules only** — never the I/O shells (`ref-legacy-fixture`, `emit-*`, `cli`), which
touch `node:` and would not bundle for the browser.

## Driving it headlessly — read this before writing a probe

The session state — the working brand, the resolved theme, the last-good rule, the viewed mode and
page — lives in `src/state/store.ts`, which touches no DOM and is imported directly by the Node suite
`test-store.ts` (#896). Since #896 the only module with import-time effects is `src/entry.ts` (the
bundle's entry); `src/main.ts` defines the pages and runs nothing while it loads. What it renders is
still DOM, though, so anything that needs to observe this app's *behavior* on screen has to drive a
browser.
Two committed drivers do, and both are Playwright (an `apps/studio` devDependency since #767 —
the engine core stays dependency-free):

```bash
npm run test:smoke   -w @prism3/studio   # test-smoke.mjs — the CI suite: every place × mode × brand
npm run test:chrome  -w @prism3/studio   # test-chrome.mjs — the shell's chrome, on both hosts
```

(`mode-audit.mjs`, which measured which legacy sections responded to the mode strip, was deleted in
UI redesign S8.3 with the web's last legacy page; the smoke sweep holds mode agreement on every place.)

Start from one of those rather than a blank file. What follows is the trap that neither of them
makes obvious, and that a third probe will hit on its first run.

**Mode is global state that survives navigation, so a sweep must loop modes OUTSIDE pages.**

- **Mechanism.** `currentMode` is a single module-level global, and its persistence across
  navigation is a deliberate design decision, not an accident of the implementation — see
  `../../docs/23-dashboard-ia-and-component-system.md` §7. Every page is now a moved page
  (`status: 'new'` in `src/shell/pages.ts`; the `'legacy'` kind remains in the type, but no page uses
  it). Read the kind there, not from a list in this file.
  - Each page draws the two panes (levers beside a preview) and carries the **mode control** in its
    preview header (`mode-option` hooks, derived modes hatched), whether or not anything on it is edited
    per mode.
    A file with an added brand draws the appearance segments of the brand the top bar's menu picked, and no brand
    select of its own: the head keeps appearance only (#5345 step 4); a segment the brand has no mode for is held (#5291).
  - In a **derived** mode (HC light / HC dark / Wireframe), seven pages keep their controls on screen but
    read-only, under an "auto-derived — read-only" state line: <!-- tabs: some -->Surfaces & fills, Interactive,
    Contrast, Type, Shape & depth, Motion and Layout. Each page's derived-mode arm in `test-chrome.mjs` pins it.
  - **Brand and Palettes don't:** nothing they set varies by mode, so they show no line and stay editable
    in every mode.
- **Symptom.** A probe that loops pages on the outside and modes on the inside reads each page in
  whichever mode the *previous* page happened to leave behind, so its results are ordering artifacts.
  Worse, it does not look like an ordering bug. Arrive at one of the seven pages from a derived mode
  and every field is read-only, so the probe reports controls that will not take an edit. That is the
  app being correct. The first draft of `test-smoke.mjs` looped this way and reported two false
  defects on its first run.
- **Rule.** Select the mode explicitly, through a page's own mode control, before reading a page. Then
  walk the pages in that mode, and repeat per mode. That is also the sequence a person performs.

Two smaller traps worth inheriting rather than rediscovering:

- **Serve on an ephemeral port** (`listen(0)`), as both drivers above do. The deleted `mode-audit.mjs` held
  **8899** until it gated (#1898); two harnesses on one port collide as `EADDRINUSE`, which reads exactly like a test failure and gets debugged as one.
- **Use a fresh browser context per brand.** The working brand persists to `localStorage`, so a shared
  context carries one brand's state — and any override a probe writes — into the next. A new context
  also returns the app to its first run, which opens on the Start area with every other area held, which is how a brand gets chosen without going
  through the overwrite-confirm path.

## Scope (what's here vs. next)

- ✅ **The shell (IA v2, #2909):** a rail of areas, Theme · Components · Docs · Export
  (`RAIL_AREAS`, `src/shell/pages.ts`). The web hides Docs, which documents a Figma file
  (`railAreas`). Theme's pages are a tab row: <!-- tabs: row -->Brand, Color (Palettes, Surfaces & fills,
  Interactive, Contrast), Type, Shape & depth, Motion and Layout (`DOMAINS`, `THEME_TABS`). Every lever edit runs the
  engine again, and the preview redraws.
- ✅ **The brand menu** (`src/shell/bar.ts`, #5345 step 2) lists the brands in this file (the main brand, then each added brand),
  then **Add a brand…** (opens the Start area in its add mode) and **New project…** (a blank brand, through the overwrite
  confirm). Picking a brand previews its first appearance, so the Theme tabs write that brand's values (`modeLevers`). The
  examples and a design.md come in through Start.
- ✅ **Start's add mode ends in the file** (`src/state/start-add.ts`, #5345 step 3). In the add mode a pasted or uploaded
  design.md, and a scan's review, end by adding the brand with the engine's `addBrandAsModes` rather than loading a new
  project. The result screen names the modes the brand became, then lists each field a brand mode cannot hold with what the
  file kept (`dropped`; `notAdded` is not shown). The engine's refusal (the file's own brand, or a result that does not
  compile) shows in its own words and leaves the file as it was. The result is an edit: the origin stays, so Apply and Reset
  see it. A color, **Start blank** and the examples still open a new project in place of the open brand; each asks first and leaves **Undo load** (#5979). The plugin adds
  from a design.md only, because a themed file shows no scan button (#2853 Q7). The add's code costs the Studio +4,261 B
  gzip (`studio-site-main`, 481,000 B).
- ✅ **Theme › Brand** holds the brand's **Identity** (name, and the namespace `root`, checked
  against `^[a-z][a-z0-9-]*$`), and its **Modes**
  (`src/domains/brand.ts`). Personality words have no control here (#6715): a brand file may still carry them, and each
  setting a word fills says so on its own control (#6062). Light is always generated. Dark, High contrast light, High contrast
  dark and Wireframe are each a checkbox. **Brands in this file** lists the main brand, then a row per added brand with its
  name and **Remove**; **Add a brand** copies the main brand's Light (`src/state/file-brands.ts`, docs/47 §4.12). The top
  bar's **Add a brand…** is the way in from a design.md or a scan. The checked modes
  set the preview's mode selector (`MODE_ROWS`, `src/state/brand-input.ts`).
- ✅ **Export**, a rail area since #2909, is one list (#5484 Q-EX1 A): a card for each reader and a row for
  each download. **shadcn/ui theme**, **Tailwind theme** and **Token files** are for a developer; then **Brand brief** (the
  `design.md`, which imports back into Studio) and **Component specs** (`src/export-settings.ts`).
  The last downloads `<brand>.component-contracts.json` (the brand's component
  contracts, #1325) and the Specs projection. The web Studio builds them from a
  separate chunk, `dist/component-specs.js`, that it loads only when Download is clicked (#3429). Start's
  review (`dist/start-review.js`) and Theme's Motion page (`dist/motion.js`) are fetched once the page is idle (#4869):
  `on-demand.mjs` says how a page leaves `main.js`.
  The token files' settings start closed under **Options** on their row, which is marked while one isn't at its default
  (#5484 Q-EX6 A).
  While a file is being made the button reads "Preparing…", and one that can't be made says so on its row, with
  Try again (`src/state/export-run.ts`, #5913).
  Token files are the consumer set, since #2552: `<brand>.base.tokens.json` plus one
  `<brand>.<mode>.overlay.tokens.json` per mode, with no `$extensions`, and since #5790 the
  overlays a media query applies: `<brand>.reduced-motion.media.tokens.json` and
  `<brand>.mobile.media.tokens.json`, with one per mode whose phone sizes differ. *Include build metadata*,
  off by default, keeps the `$extensions`. A file with an added brand also gets `<brand>.brands.json`, which says which
  brand and color mode each overlay is (#6232). Studio never offers the single-file tree, because it holds the
  other modes in `$extensions`. The files are built by pure engine functions, and the browser
  downloads them as Blobs.
- ✅ **Saving** (`src/saving.ts`, #6055, #6060): the one place that opens the browser's storage. It knows whether the last
  write was kept, and stops when another tab has saved since, until someone picks a brand. The error strip says both.
- ✅ **Work kept when the plugin closes** (`src/state/kept-work.ts`, Q5976.4.5): the plugin's side of the same promise.
  `main.ts` sends unsaved edits, a pasted brief and a review's choices to `apps/plugin/src/kept-edits.ts` as the person
  works, and the strip offers them the next time the file is opened. The web build drops this code (`PRISM3_HOST`).
- **An import is checked setting by setting** (#6059): `validateDesignMd` (`src/state/start-input.ts`) asks the
  engine's `assertBrandSettings` first, so a setting Prism3 doesn't have, or one holding what it doesn't take, is
  refused with its line. The CLI's schema check reads its schema from disk; `test.ts`'s `brand settings` arm holds
  the two together. A stored brand isn't asked for unknown names, so one from a later build still opens.

## Deploy

**Production: <https://prism3-ds.vercel.app/>**

The dashboard is a **static site**: the engine runs client-side and there is no backend. It deploys to
Vercel from this monorepo.

**One request leaves the site, on purpose (#3138).** When a brand names a font the browser can't draw,
`src/ui/web-fonts.ts` asks Google Fonts for it, so the preview shows the brand's real font. Google receives the
font's name and the viewer's IP address. Studio sends nothing else about the brand.

**Which build is live is answerable from the page itself.** The Appearance menu at the rail's foot (More's
menu, when a short window folds the foot) ends with
`engine <version> · <commit>` — the short `VERCEL_GIT_COMMIT_SHA` the bundle was built from, or
`local` when it was not built by the deploy (#474). Check it before assuming a merged change is
missing: `/dist/main.js` is served from a fixed URL, so a stale bundle and a fresh one look identical,
and a shipped change was once reported missing on exactly that basis.

The same answer from outside, without opening a browser:

```bash
curl -s https://prism3-ds.vercel.app/dist/main.js | grep -oE '"[0-9a-f]{7}"' | head -1
```

If that commit is behind `main`, look at the deploy rather than the code. `ignoreCommand` (below)
skips builds for commits that cannot change the site, so being a few commits behind is expected —
being behind a commit that **did** touch `apps/studio/src/**` is not.

The deploy contract lives in the repo-root **`vercel.json`**, so it is reviewable in git rather than
hidden in dashboard settings. It is deliberately minimal — no `installCommand`, `rewrites` or
`framework`, each of which would be a redundant override of something already correct by default and
free to drift.

`headers` is the one exception, and it is not in that category (#474). `index.html` references the
bundle at a **fixed** `/dist/main.js` — no content hash, no query — because `build-site.mjs` copies
`index.html` verbatim so one absolute path resolves identically under the local dev server and the
deploy root. That invariant is worth keeping, but it means every deploy publishes different bytes at
an unchanged URL, and whether that goes stale in a browser would otherwise rest entirely on Vercel's
*default* `cache-control`. So the deploy states it: everything revalidates. An unchanged bundle costs
one 304; a changed one is picked up on the next load rather than whenever a cache happens to expire.

If you add a genuinely immutable, content-hashed asset later, give it its own longer-lived rule
rather than relaxing this one — the blanket rule is safe precisely because nothing here is hashed.

`ignoreCommand` is the second exception, added for the same reason `headers` was: it states
something whose default we were relying on without knowing. It points at **`apps/studio/vercel-ignore.sh`**,
which skips the build when a commit cannot change the deployed site. The script exists rather than a
one-liner because its exit codes are inverted from intuition — **0 skips the build, 1 runs it** — and
getting that backwards fails silently toward a stale deploy, which is the defect #474 cost a rebuild
to diagnose. Every branch in it normalizes to one of those two codes, and any uncertainty (a shallow
clone with no `HEAD^`, a bad ref) resolves toward *building*.

What can change the site is measured, not assumed: Vercel runs `build:site`, whose bundle takes only
`packages/engine/**`, `packages/engine/schema/**` and one plugin file, `apps/plugin/src/causes.ts` (#3326), from
outside `apps/studio/`, and copies `docs/public/` to `/docs` (#2637), with `llms.txt` and `llms-full.txt` at the root as well (#5171), and `skills/` to `/.well-known/skills/` (#5168). The rest of the Figma plugin is **not** part of
this build, so the rest of `apps/plugin/**` deliberately does not trigger a deploy.

The build also copies each hosted brand's shadcn registry item, `packages/engine/out/shadcn/<brand>.registry-item.json`, to
`/r/<brand>.json` unchanged (#2997, Q2997.19 A). `test-shadcn-registry.ts` checks the built copies against `out/`, byte for byte.
The hosted brands are the house brand and the engine's example brands, and no others (#4373):

- `/r/prism3.json`
- `/r/aurora.json`
- `/r/harbor.json`

### The skills

<!-- DRAFT (#5168): wording for the owner. -->

The build copies `skills/` to `/.well-known/skills/` unchanged and writes `/.well-known/skills/index.json` beside it, so one
command installs the skills into any project:

```bash
npx skills@1.12.1 add https://prism3-ds.vercel.app
```

Running it again replaces the installed skill files, so edits and added files there are lost. The version is pinned to the one
tested, 1.12.1; `test-skills-served.ts` holds the same command.

The index is v0.1.0 of [Agent Skills Discovery](https://github.com/cloudflare/agent-skills-discovery-rfc), the version that uses this
address: each skill's name, description and file list. `skills-hosted.mjs` writes it, and `test-skills-served.ts` checks the
built copies against `skills/`, byte for byte.

### The shadcn/ui theme

Install a brand's theme into a shadcn/ui project:

```bash
npx shadcn add https://prism3-ds.vercel.app/r/<brand>.json
```

That URL serves the hosted brands. For a brand of your own, choose Export, then Download on
**shadcn/ui theme**: it downloads the same two files the registry and `out/shadcn/` hold, `<brand>.shadcn.css` and
`<brand>.shadcn.registry-item.json`, in `<brand>.shadcn.zip`. **Tailwind theme** downloads `<brand>.tailwind.theme.css`. Unpack the ZIP and install the registry item with `npx shadcn add ./<brand>.shadcn.registry-item.json`.
The command line writes them with `cli.ts <brief> --out <dir> --shadcn --tailwind`, and the MCP's `export_theme` with
`include: ["shadcn", "tailwind"]`. All of them run the projector regen does, so a brand gets the same bytes on every
surface.

**Dark mode.** The theme switches to dark on the `.dark` class, the way shadcn/ui does. The token CSS
(`@prism3/tokens`) switches on `data-theme="dark"`, and also follows the system setting when a page sets no
`data-theme`; the shadcn/ui theme doesn't. On a page that uses both, set both on the same element:

```html
<html class="dark" data-theme="dark">
```

In light, set `data-theme="light"` (or remove both), so the token CSS doesn't follow a dark system.
A page that sets neither gets dark tokens and light components on a dark system.

**A brand with no Dark mode** gets a theme with light colors only, and a comment in the file says so. With `.dark` on, a project
shows whatever dark colors it already has. In a project with shadcn/ui's own, one pair is weak: `text-destructive-foreground` on
`bg-destructive` is 2.88:1, because shadcn/ui's dark colors don't set `--destructive-foreground` and the brand's light one shows.
Prism3 writes no dark color for such a brand. Set that text color in your own `.dark` block, or turn on Dark in the brand.

The Tailwind theme points Tailwind's own `dark:` classes at the same `.dark` class, as a shadcn/ui project's stylesheet does, so the
theme's colors and your `dark:` classes switch together. Without it Tailwind follows the system setting. To follow the
system, set the class from `prefers-color-scheme` before the page paints.

**Which shadcn/ui style.** A project's style is the `style` in its `components.json`, set when the project is made. A new
project from `npx shadcn init` gets **nova** (`base-nova` or `radix-nova`, by component library). An older one has
`new-york` (`new-york-v4` in shadcn's registry). The colors and the rules below work in both, and each number says which
style it was measured in: shadcn CLI 4.24.1, Tailwind 4.3.5, 2026-12-23. `packages/engine/schema/shadcn-classes.json` holds
the classes of both, and `lint-shadcn-contrast` measures them on every run.

**A second brand.** In a file with more than one brand, such as Prism3 with Brand B, both files also switch brand. Set
`data-brand` on any element, and put `.dark` above it, on it or inside it:

```html
<html data-brand="prism3">
  <section data-brand="brand-b">        <!-- Brand B, light -->
    <aside class="dark">…</aside>       <!-- Brand B, dark -->
  </section>
</html>
```

An element takes its nearest brand. The class names don't change: where two brands differ in a radius, font or easing,
the utility reads a variable, such as `--radius-md-value`. As in any shadcn/ui theme, a light section inside a dark one
isn't possible, and there is no high contrast. The token CSS has both ([Brand and color mode](../../packages/tokens/README.md#using-the-package)). On a page
that uses both files, one `data-brand` drives both. Two things to do in a branded section, as in any nested theme:

- Give it `bg-background text-foreground font-sans`. Until then its plain text keeps the page's color and font.
- Set `data-brand` on a menu, dialog or tooltip opened from it. shadcn/ui draws those at the end of `<body>`, outside the
  section, so they take the page's brand.

It needs a browser with `@scope`: Chrome and Edge 118, Safari 17.4,
Firefox 146.

**Sizes.** The theme carries color, radius and font. Stock shadcn/ui components keep their own sizes, which differ
from the Prism3 spec. Measured at a 16px root, against the hosted brands' medium size:

| Component | nova, a new project | `new-york-v4` | Prism3 spec |
|---|---|---|---|
| Button height, default size | 32px (`h-8`) | 36px (`h-9`), Prism3's small | 44px (`size.md.height`) |
| Button height, `sm` and `lg` | 28px (`h-7`) and 36px (`h-9`) | 32px (`h-8`) and 40px (`h-10`) | 36px and 56px (`size.sm.height`, `size.lg.height`) |
| Button and Input corner | `rounded-lg`, the brand's `radius.lg` | `rounded-md`, the brand's `radius.md` | `radius.md` |
| Input height | 32px (`h-8`) | 36px (`h-9`) | 44px (`size.md.height`) |
| Switch, default size | 32 × 18.4px | 32 × 18.4px | Track width from `control.size.md.width`, track height from `control.size.md.track`, thumb from `control.size.md.thumb` |

A brand's density moves the Prism3 values, and its radius scale moves the corners; its `<brand>.tokens.json` holds them.
To match the spec, edit the classes in your copy of the component. For nova's Button at its default size that is `h-8`
to `h-11` and, in the base classes, `rounded-lg` to `rounded-md`. nova's `xs` and `sm` Buttons already use `radius.md`.

**Fonts.** The registry item and the Tailwind theme name the brand's body font in `--font-sans`, its title font in
`--font-heading`, and its mono font in `--font-mono` when the brand names a code face, but don't load them. nova's Dialog,
Sheet, Drawer and Card titles use the `font-heading` class, so they come out in the title font. `new-york-v4` has no such
class: add `font-heading` to its titles. A brand without a code face leaves `--font-mono`
out, so your project's default monospace applies. Load each face yourself, with `@font-face` or from a font service,
under the exact family name the variable starts with. Until a face loads, text falls back to the generic family at the
end of the value.

**Type sizes.** The registry item and the Tailwind theme carry no type sizes, so `text-sm`, `text-4xl` and the rest keep
Tailwind's own sizes, the same at every width. For the brand's headings, which are smaller on a phone, add the
[token CSS](../../packages/tokens/README.md#using-the-package) and set `font: var(--<root>-type-…)`: it changes size at
768px by itself.

**Motion.** The registry item and the Tailwind theme carry the brand's motion presets as `@theme` keys, so each
preset is a pair of utilities: `duration-<preset>` and `ease-<preset>`, such as `duration-fade ease-fade`. They hold
the preset's duration and curve. The seven arriving presets, `fade`, `reveal`, `draw`, `surface`, `expand`, `settle` and `pop`, also
have an exit pair, such as `duration-fade-exit ease-fade-exit`, which holds the exit's duration and curve. When the
user asks for reduced motion, each `duration-` utility holds the preset's reduced duration instead. The durations live in
`--motion-duration-<preset>` and `--motion-duration-<preset>-exit` on `:root`, and a
`@media (prefers-reduced-motion: reduce)` rule sets them to the reduced values. Below 768px wide, a preset
the brand sets for phones switches the same way, its curve included. Neither pair carries the preset's delay.

The registry item carries rules beyond shadcn's own variables, for focus, solid Buttons and text in the brand's
colors. The plain `out/shadcn/<brand>.css` carries none of them. The item's `docs` field points here.

*Focus.* Stock shadcn/ui draws the focus outline (`outline-ring/50`) and every component's focus ring (`ring-ring/50`) at
50%, which is about 2:1 against the page on most brands. The destructive Button and Badge are fainter still: their ring is
`destructive` at 20%, or 40% in dark, about 1.3:1 and 1.6:1. The rules draw all of them at the full `--ring`, 4.5:1 or more
on the hosted brands. The ring takes several forms: `focus-visible:` (Button, Input, Select, Checkbox, Switch, Badge, Tabs,
Textarea and others), the Slider thumb, the Calendar and its focused day, the Input OTP slot, `focus-within:` (Combobox,
Attachment), Input Group and Bubble, and in nova also a Field drawn as a card, Code Block, Questionnaire and Trace. Where a brand's
primary sits within 30 degrees of hue of its destructive color, `--ring` comes from its info palette instead (#4604), so a
focused Cancel under a red Delete never reads as a second warning.

*A field with an error.* Stock shadcn/ui gives it a faint red ring, about 1.3:1 in light and 1.5:1 in dark, and in nova the ring is
the same whether or not you are in the field. The rules leave that ring at rest and draw it at full strength when the field has focus:
`--destructive` in light, and in dark the lighter red that error text uses, since `--destructive` is too close to the
resting ring there. It is 4:1 or more against the page and 3:1 or more against the resting ring on the hosted brands. It covers every
stock field, and the ones drawn by a wrapper: Combobox, Input Group, Input OTP, a Field drawn as a card and Questionnaire.

*Solid Buttons, hovered.* Stock shadcn/ui fades the fill, and the label fades with it: down to 3.3:1 in nova and 3.9:1 in
`new-york-v4`. The rules draw the default Button of both styles and the `new-york-v4` destructive Button in the brand's own hover
fill instead: 5.5:1 or more on the hosted brands, in light and dark. The destructive Button's label is `--destructive-foreground` there, so with
a red brand in dark it turns dark on hover. The fill stays as it is where a brand's own hover color
would take the label under 4.5:1.

*Destructive Button.* nova draws it as red text on a pale tint of the same red, 4.0:1 in light and 3.2:1 in dark. The rules
draw it solid, with `--destructive-foreground` on `--destructive`, as Prism3's own destructive button is: 4.56:1 or more on the hosted
brands. It hovers like the other solid Buttons. To keep nova's tint on one button, give it its own classes, such as
`className="bg-destructive/15 text-foreground"`: the rule reaches only the stock ones. The `new-york-v4` Button is already
solid, so only its hover and its focus ring change.

*Links and errors.* `--primary` and `--destructive` are fills under a label, and as text on the page they are too faint:
3.9:1 in dark on the hosted brands, and under 4.5:1 in light too with a vivid primary. Both themes give `text-primary` and
`text-destructive` Prism3's own text colors instead, `color.text.link.rest` and `color.text.danger`, while `bg-*`,
`border-*` and `ring-*` keep the fill. So a link button, a form error, an Alert, a menu's Delete item and nova's destructive
Badge read at 4.6:1 or more in light and 5.4:1 or more in dark, with no edit to a component. The exception is a surface that
inverts the button's colors, such as `bg-primary-foreground text-primary`: there, set the text with `text-(--primary)`.
A theme for a brand with no Dark mode leaves the project's own dark mode alone: with `.dark` on, links, errors and solid
Buttons are drawn in the project's colors.

Some stock classes still draw text under 4.5:1. A Badge that is a link, and a Bubble that is a button or a link, fade their fill
when hovered. Lowest measured on the example brands:

| Component, hovered | Style | Stock class | Light | Dark | Edit | After the edit |
|---|---|---|---|---|---|---|
| Badge as a link, default | nova | `[a]:hover:bg-primary/80` | 3.30:1 | 3.62:1 | remove it | 4.55:1 or more |
| Badge as a link, default | `new-york-v4` | `[a&]:hover:bg-primary/90` | 3.89:1 | 4.32:1 | remove it | 4.55:1 or more |
| Badge as a link, `destructive` | nova | `[a]:hover:bg-destructive/20` | 3.92:1 | 6.37:1 | remove it | 4.69:1 or more |
| Badge as a link, `destructive` | `new-york-v4` | `[a&]:hover:bg-destructive/90` | 3.91:1 | 5.26:1 | remove it | 4.56:1 or more |
| Bubble as a button, default | both | `[&>[data-slot=bubble-content]:is(button,a):hover]:bg-primary/80` | 3.30:1 | 3.62:1 | remove it | 4.55:1 or more |
| Bubble as a button, `destructive` | both | `[&>[data-slot=bubble-content]:is(button,a):hover]:bg-destructive/20` | 3.92:1 | 5.55:1 | remove it | 4.69:1 or more |

Only some of the engine's `.ts` files are actually imported by that bundle, so the script names the
others as exclusions rather than naming the imported ones as inclusions. That direction is the point: a new
engine file is unlisted, so it triggers a build it may not need — wasteful but safe. Naming the imported ones
would fail the other way, with a newly imported file missing from the list and its changes quietly
shipping nothing. `npm run -w @prism3/studio check:ignore` gates the list against esbuild's real
metafile and runs in CI, so an excluded file that later becomes a bundle input fails there instead
of going stale in production.

```bash
npm run build:site --workspace @prism3/studio   # what Vercel runs → apps/studio/public/
```

`build:site` (`build-site.mjs`) bundles with the same options as `build` (`build.mjs`), then assembles
`apps/studio/public/` containing exactly `index.html` + `dist/main.js` + `.map`, the `docs/public/` copy and the
guide pages and agent entry points drawn from it (#3176, #5171), the skills and their index (#5168), and `build.json`, the commit it was built from, which the daily
production-freshness check reads back (#4634) — and **fails
non-zero if the output is anything else**, so an emitted-but-unreferenced asset can't ship a
broken site on a green build. `dev` and `build` are unchanged and remain the local workflow;
`apps/studio/public/` is gitignored.

**Vercel's Root Directory must stay the repo root — not `apps/studio/`.** `src/main.ts` imports
`@prism3/engine/*`, which resolves through the root workspace install, and an `apps/studio/`-scoped
build cannot resolve it.

Only `apps/studio/src`, `apps/studio/chrome`, `packages/engine/{*,schema}`, `apps/plugin/src/causes.ts` and
`docs/public/` and `skills/` are **read by the build**, plus two emitted files: the chrome plugin (`chrome/esbuild-plugin.mjs`, UI redesign S1.1) reads
`packages/engine/out/prism3.tokens.json` and `prism3.dark.overlay.tokens.json` to generate the shell's
`--p3-*` variables. The rest of `apps/plugin/`, `reference/` and the rest of `packages/engine/out/` are neither read
nor served. Install is a different matter — it runs
at the repo root and resolves **both** workspaces, so `node_modules` also holds the plugin's
`@figma/plugin-typings`. Two consequences: the build needs devDependencies, so
`NODE_ENV=production` must not be set at install time; and a dependency bump in
`apps/plugin/package.json` without a regenerated root `package-lock.json` can fail this deploy's
install step (`npm ci` rejects a lockfile mismatch) before the build command ever runs.

**New Vercel projects enable Deployment Protection by default** — Settings → Deployment Protection →
disable Vercel Authentication, or the prod and preview URLs will be behind a login wall.

Pushes to `main` redeploy production; every PR gets its own preview URL.
