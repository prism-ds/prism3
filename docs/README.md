# Docs index

Every numbered doc in this folder, one line each, with what to expect from it:

- **Current** describes how Prism3 works or a rule in force. If it disagrees with the code, the doc is wrong: file it.
  A decided plan that is part built is Current too, and the doc says which part.
- **Proposal** is an option nobody has decided on, or a plan that isn't built.
- **Done** is the record of finished work. Read it for the reasons, not for today's behavior.

To find who decided something and when, start at [`42-current-decisions.md`](42-current-decisions.md). It has one row for
each live decision, and a doc marked Done can still own one.

## Start here

| Doc | What it holds |
|---|---|
| [`lane-quick-reference.md`](lane-quick-reference.md) | The short card for one piece of work: worktree, gates, progress entry, comments |
| [`42-current-decisions.md`](42-current-decisions.md) | One row for each live decision, with the doc that owns it |
| [`voice-standard.md`](voice-standard.md) | The rules for any words Prism3 ships |
| [`34-gate-independence.md`](34-gate-independence.md) | Read before writing or changing a gate |
| [`gates-reference.md`](gates-reference.md) | Why each gate exists |
| [`corrections.md`](corrections.md) | Corrections from the owner, and where each became a rule |

## Numbered docs

| Doc | What it holds | Status |
|---|---|---|
| [00](00-progress.md) | The progress log: what shipped and why, newest first. Search it; older months are in [`progress/archive/`](progress/archive/) | Current |
| [01](01-token-architecture.md) | The token architecture and the theme schema contract | Current |
| [02](02-ref-legacy-regression-pass.md) | The first pass at reproducing the reference brand, and how a match is judged | Done |
| [03](03-open-questions.md) | Semantic-layer questions, with what nine other systems do | Done |
| [04](04-theming-playground.md) | The first note on a theming dashboard, which became Studio | Done |
| [05](05-token-coverage-roadmap.md) | Every token category, and whether the engine generates it | Current |
| [06](06-surface-and-content-color-model.md) | The surface and content color model: backgrounds, text, icons, borders, actions | Current |
| [07](07-e2e-journey.md) | The path from a brand brief to working UI, and the portable core | Current |
| [08](08-theming-interfaces.md) | The surfaces that drive the engine, and the one control contract they share | Current |
| [09](09-architecture-and-repos.md) | How the pieces are packaged, and which tools moved into this repo. §5's sequence is finished | Current |
| [10](10-figma-materialization.md) | What the engine writes to Figma | Current |
| [11](11-multi-brand-vision.md) | Many brands over one set of token names | Current |
| [12](12-token-press-monorepo-eval.md) | Whether TokenPress and the engine should share an exporter | Done |
| [13](13-inspirations.md) | Notes on other design systems, and what to take from each | Current |
| [14](14-component-layer.md) | Components as data, built in Figma without a model | Current |
| [15](15-deployment-neutrality.md) | Keeping the core free of any host or model | Current |
| [16](16-code-review-findings.md) | Findings from the July 2026 code review | Done |
| [17](17-consumption-eval.md) | Measuring whether an agent uses the tokens correctly | Current |
| [18](18-plugin-and-host-architecture.md) | What a Figma plugin can and can't do, and how the hosts share code | Current |
| [19](19-code-library-and-dx.md) | The code component library and how it is delivered. The definitions are built; most of the code side is not | Current |
| [20](20-interactive-color-system.md) | The interactive color system | Current |
| [21](21-semantic-role-rebasing.md) | Pointing any semantic role at another palette | Current |
| [22](22-plugin-plan.md) | The plugin's build plan | Done |
| [23](23-dashboard-ia-and-component-system.md) | The first plan for the dashboard's sections and shared controls | Done |
| [24](24-ui-components-and-fixes.md) | The dashboard's shared-control tracker and fix log | Done |
| [25](25-output-style-guide.md) | The first assessment of a style guide drawn in Figma. 45 replaced it | Done |
| [26](26-cross-page-ui-conventions.md) | Rules for every dashboard page, and how to review a page | Current |
| [27](27-future-ideas.md) | Ideas nobody has scoped yet | Proposal |
| [28](28-component-anatomy-schema.md) | The structure of a component definition | Current |
| [29](29-tone-of-voice.md) | The reasons behind the voice standard | Current |
| [30](30-versioning-and-compatibility.md) | What is versioned, and what counts as breaking | Current |
| [31](31-descriptive-vocabulary.md) | The words a brand brief uses, and the settings they stand for | Current |
| [32](32-component-build-learnings.md) | What building each component taught | Current |
| [33](33-skills-adoption-plan.md) | Which outside skills to adopt | Done |
| [34](34-gate-independence.md) | Why a gate must compare two independent things | Current |
| [35](35-naming-and-packaging.md) | Package names, the repo layout, and what a client receives | Current |
| [36](36-ai-readiness.md) | Prism3 against other systems on AI readiness, August 2026 | Done |
| [37](37-block-layout-axes.md) | The ways page sections vary | Proposal |
| [38](38-arcs.md) | The order of the component work | Current |
| [39](39-component-projection.md) | What a component definition is turned into, and for whom | Current |
| [40](40-component-catalogue-mvp.md) | The first component catalog, and the order it was built in | Done |
| [41](41-internal-and-ejected.md) | What stays inside Prism3, and what a client receives | Current |
| [42](42-current-decisions.md) | The index of live decisions | Current |
| [43](43-agent-instruction-surface.md) | What belongs in `CLAUDE.md`, and what belongs elsewhere | Done |
| [44](44-materialization-renames.md) | How a renamed Figma variable is recorded | Current |
| [45](45-style-guide-generator.md) | The style guides the plugin draws | Current |
| [46](46-never-detach.md) | Never detach a Prism3 component to match a design | Current |
| [47](47-brands-as-modes.md) | Several brands in one Figma file, as modes. Built in part | Current |
| [48](48-aem-core-components.md) | Options for Adobe's AEM Core Components | Proposal |
| [49](49-studio-app-and-repo-sync.md) | Studio as the hub for a brand, Figma and the repo | Proposal |
| [50](50-brand-words-on-docs-sheets.md) | Where a brand's own words go on a component's docs sheets, and how an update keeps them | Current |

## Folders

| Folder | What it holds |
|---|---|
| [`public/`](public/) | The docs Studio serves to people and agents outside this repo |
| [`progress/`](progress/) | Progress entries waiting for the next fold, and the archived months |
| [`superpowers/`](superpowers/) | The working record of single changes: specs, plans, proposals and spikes |
| [`inventory/`](inventory/) | A dated inventory of the repo's surfaces and gates |
| [`assets/`](assets/) | Images used in reviews and docs |
