# Getting started with the code PoC, arm 1

> **DRAFT — the wording is the owner's to approve (#4870).** The commands and timings are real: each one ran in a
> fresh worktree of `poc/arm-1` on 2026-12-03, on a Linux cloud container with a warm npm cache. A first install on
> your machine takes longer, and a Mac's timings differ.

This guide is for a developer outside the team who wants to evaluate arm 1 of the code proof of concept (PoC). Each
term in **bold** on first use is in the [glossary](#7-glossary) at the end.

## 1. What arm 1 is

Arm 1 delivers Prism3's components to code from inside this repo. The engine generates the brand's tokens, and two
packages generated from the same component definitions turn them into components: plain HTML and CSS
(`@prism3/css`), and Lit custom elements that render that same markup (`@prism3/web-components`). The PoC builds the
same components a second way, in an external repo (**arm 2**), and compares the two on one **scorecard**.

The PoC covers three components: the button, the text field and the password field.

**Your evaluation is done when you have:**
1. opened the Storybook and compared the two forms of each component;
2. **ejected** a client in both modes and opened each one in a browser;
3. recorded the fast scorecard rows and rendered the card;
4. written your answers to the questions in [section 6](#6-what-to-look-at).

Steps 1–3 take about 5 minutes. The full scorecard adds 25–40 minutes, and a quick six-row version takes about a
minute.

## 2. Prerequisites

- **Node 22.23.** The exact version is in `.node-version` (22.23.4). Any 22.23.x works.
- **Git**, and a clone checked out on `poc/arm-1`.

```sh
git clone https://github.com/prism-ds/prism3.git
cd prism3
git checkout poc/arm-1
npm ci                            # 18s here, 525 packages, with a warm npm cache
npx playwright install chromium   # 12s here, a 184 MiB download
```

Use `npm ci`, not `npm install`: `ci` installs exactly what the lockfile pins.

**The browser install is required.** Ejection, the checks and the scorecard all drive Chromium, and each fails
without it.

**`npm ci` reports 12 vulnerabilities (1 critical).** All 12 are in development tooling: the Storybook and ESLint
packages, esbuild, and what they depend on. None ships to a client. `npm audit --omit=dev` reports 0.

## 3. Storybook

```sh
npm run -w @prism3/storybook dev   # http://localhost:6006
```

It builds the token CSS first, then serves on port 6006. Here the server was ready in about 4 seconds, and the first
story rendered about 2 seconds later.

Each component appears twice in the sidebar, once per form: **Element** (`<p3-button>`, `<p3-text-field>`,
`<p3-password-field>`) and **HTML** (plain HTML and CSS). Each has one story per state. The toolbar switches between
light and dark, and between left to right and right to left.

**Don't accept the "Upgrade now" banner.** Storybook is pinned to 10.6.5, and the checks are written against that
version. `npx storybook@latest upgrade` changes the pins.

To build the static Storybook instead:

```sh
npm run -w @prism3/storybook build   # writes apps/storybook/storybook-static/
```

**The build warns that some chunks are larger than 500 kB** (two, at 546 kB and 952 kB here, before compression).
That is expected for a Storybook build. It isn't an error, and the build exits 0.

## 4. Ejection

Ejection builds a client project outside the repo, the way a product team would start one. The client gets the
brand's token CSS and all three components, each in both forms, on one page. The PoC tests two ways to deliver the
components:

- **Package mode:** the components install as versioned packages. The client owns none of their code.
- **Source mode:** the component source is copied into the client (`src/prism3/`), and the client owns it. The tokens
  stay a versioned package, so every app keeps the same tokens.

```sh
npx tsx tools/poc-ejection/eject.ts --mode package --keep   # 17s here: 4s of steps, 12s of browser check
npx tsx tools/poc-ejection/eject.ts --mode source  --keep   # 6s here: 3s of steps, 2s of browser check
```

`--keep` leaves the client in your temp folder and prints where, for example:

```text
eject (package), client at /tmp/prism3-eject-package-E0FppS/client (kept)
```

On a Mac, the temp folder is under `/var/folders/…`. Each run checks that the client builds with no warnings, that
its bundle reads only files inside the client, and that the page renders in Chromium.

### Reading the result

The run ends with one line. For package mode:

```text
OK eject (package): 0 references back into prism3; scored: count (a), per D1 A; 9 steps (6 commands, 3 files written), 4s; upstream: @prism3/css, @prism3/tokens, @prism3/web-components by package version; count (b), @prism3 names: 20 occurrences of 3 (@prism3/css, @prism3/tokens, @prism3/web-components)
```

- **"0 references back into prism3" is the pass.** It is **count (a)**, and its target is 0. A count above 0 makes
  the run fail.
- Every other number is for information: **count (b)**, the steps and the time. So is the line that starts
  "installed packages, not in (a)": those references sit inside `node_modules/`, in files the client doesn't own.
- "per D1 A" names the **owner decision** that chose count (a) as the scored count.

### Viewing the client

Open the built page straight from disk. It needs no server:

```sh
open  /tmp/prism3-eject-package-E0FppS/client/dist/index.html   # macOS
xdg-open /tmp/prism3-eject-package-E0FppS/client/dist/index.html   # Linux
```

Use the path your run printed. The page has two halves with no visible headings: the first half is the plain HTML and
CSS form, the second half is the custom elements. They are meant to look the same.

**The page loads its fonts from Google Fonts**, so it needs a network connection to show the brand's typefaces.
Offline, it falls back to the system fonts the token CSS lists after them.

### Why `client/` isn't standalone

The client's `package.json` installs the packages from tarballs beside it:

```json
"@prism3/tokens": "file:../tarballs/prism3-tokens-0.0.0.tgz"
```

The packages aren't published to a registry. `npm pack` makes the tarballs, and the client reads them from the
`tarballs/` folder beside `client/`. To move the client, move its parent folder, which holds both `client/` and `tarballs/`. A product team
would install from a registry instead.

## 5. The scorecard

The scorecard is a table of every **KPI** the PoC measures, for both arms. `record` runs arm 1's measurements and
stores each result. `render` writes the table from the stored results.

### A fast run (about 1 minute)

```sh
npx tsx tools/poc-scorecard/scorecard.ts record --arm arm-1 --only kpi2-token-parity-html,kpi2-token-parity-element,kpi2-api-parity,kpi2-api-mismatches,eject-package,eject-source
npx tsx tools/poc-scorecard/scorecard.ts render --out card.md
```

These six rows took 63 seconds here:

| Row | What it measures |
|---|---|
| `kpi2-token-parity-html` | Each part, size and state of the HTML form uses the token the component's spec names. |
| `kpi2-token-parity-element` | The same, for the custom elements. |
| `kpi2-api-parity` | Each element has exactly the props, values and defaults of its component definition. |
| `kpi2-api-mismatches` | Props that Figma exposes and an element lacks. This is a count, not a pass or fail. |
| `eject-package` | Ejection in package mode, as in section 4. |
| `eject-source` | Ejection in source mode. |

`record` prints a line as each row starts, then the row's result:

```text
recording kpi2-api-mismatches (4 of 6)…
kpi2-api-mismatches: 4 mismatches: Figma-exposed props the element lacks (ef3e68cd, 2026-12-03 18:42Z) [4s]
```

**Run `render` after `record`.** The results go to `tools/poc-scorecard/records/`, which git ignores, so the card is
the only view of them. A row with no result reads "not measured", never 0.

### The full run (25–40 minutes)

```sh
npx tsx tools/poc-scorecard/scorecard.ts record --arm arm-1
npx tsx tools/poc-scorecard/scorecard.ts render --out card.md
```

All 15 rows took 26 minutes here. The slowest were axe (8 minutes), the keyboard pass (3.5 minutes) and the three
rows that work in a fresh copy of the repo (`kpi1-cli-scratch`, `kpi1-cli-update` and `kpi3-one-edit`, about 2
minutes each). `record` prints a line as each row starts, so a long row shows which one is
running, but nothing more until that row ends.

Most of the time goes to two things. Each of the six Storybook rows rebuilds the Storybook first. Those three rows
each work in a fresh copy of the repo, and two of them (`kpi1-cli-update` and `kpi3-one-edit`) run the same update.

**The Figma geometry row (`kpi2-geometry-figma`) compares against a record captured in Figma on a Mac.** That record
is committed (`apps/storybook/figma-geometry.json`), so the row runs without Figma. It passed here, with 809
comparisons. While any difference between Figma and the code remains, it reads FAIL, and the line names the count. To re-run the other rows without it:

```sh
npx tsx tools/poc-scorecard/scorecard.ts record --arm arm-1 --only kpi1-cli-scratch,kpi1-cli-update,kpi2-token-parity-html,kpi2-token-parity-element,kpi2-api-parity,kpi2-api-mismatches,kpi3-geometry-forms,kpi3-axe,kpi3-aria,kpi3-keyboard,kpi3-rtl,kpi3-one-edit,eject-package,eject-source
```

## 6. What to look at

These questions are the ones the PoC can't answer for itself. Write your answer to each.

**Code ownership.**
- In package mode, the client owns none of the component code. Is that what a product team wants?
- In source mode, the client owns copies under `src/prism3/`. A generated copy opens with the package and version it
  came from, and says it is the client's to edit. Would your teams edit those copies? What should happen to an edit when a new version arrives?

**How updates from prism3 arrive.**
- Package mode: a new package version. The client changes the version it installs.
- Source mode: the tokens still arrive as a package version. The components arrive by no channel yet: nothing tells
  the client a new version exists, and the version line on each copy is the only record of where it came from (#3411
  tracks the channel).
- Which of the two fits how your teams ship?

**What's missing for production.** Some gaps we know of:
- The packages are version 0.0.0 and unpublished. The client installs local tarballs.
- Three components only.
- No React form. Arm 1 delivers custom elements, which React can render; no React wrapper is built.
- The client page loads fonts from Google Fonts.
- The "Agent + MCP" row of KPI 1 isn't measured yet, and arm 2 has no results on the card yet.

What else would you need before a team could build on this?

## 7. Glossary

| Term | Meaning |
|---|---|
| **arm** | One of the PoC's two ways of building the same components. Arm 1 is this repo; arm 2 is an external repo, built separately. Both are scored on the same card. |
| **KPI 1** | Tokens to a working component set: the time, commands, hand edits and errors, from scratch and again after one brand change (the primary color and the radius). |
| **KPI 2** | Design-to-code accuracy: geometry, tokens and props, compared with the Figma components. |
| **KPI 3** | Consistency between the two forms: the same layout, accessibility tree, keyboard behavior and right-to-left layout, and one token edit reaching both. |
| **form** | How a component is delivered: plain HTML and CSS, or a custom element (`<p3-button>`). |
| **eject**, package mode, source mode | Ejecting builds a client project outside the repo. In package mode it installs the components as packages; in source mode it copies their source in. Both install the tokens as a package. |
| **count (a)** | References in the client's own files back into the prism3 repo or workspace, such as a `file:` path into the repo. The target is 0, and the run fails above it. |
| **count (b)** | Mentions of `@prism3/…` package names. These are how the components are delivered, so they're reported, not scored. |
| **owner decision** (D1 A, K1 A, Q95 B …) | A question the project owner answered. The letters and number name the question; the last letter is the answer chosen. Issue numbers (#3408) point at the discussion. |
| **def** (component definition) | The one source each component is generated from: its props, states, parts and the tokens each part uses. They live in `packages/engine/components/`. |
| **emission** | The files the engine generates from the brand and the defs, under `packages/engine/out/`. The component packages are generated from these. |
| **mutant**, "fails by name" | How the team tests a check: break the thing it checks on purpose (a mutant), and confirm the check fails with a message that names what broke. |
| **upstream** | Prism3 itself, where the packages and copies come from. |
