# Set up a file

<!-- DRAFT for owner review (#2637, lane 4; corrected to the Update file checklist for #3264). -->

Setting up a file gives it the page structure Prism3 builds into, plus the helper components the other steps draw with. <!-- src: apps/plugin/src/main.ts@"const fileSetup = async".."}\n};"#3d365679 --> It also writes the file's component manifest, the list of Prism3 sets agents read, and drops any set no longer in the file. <!-- src: apps/plugin/src/main.ts@"// #4469: the component manifest, written so"#0b6f2e6c -->
It is the first item of the **Updates** drawer's Queue, **Set up file**, listed while the file isn't set up yet, or lacks something setup builds: "The pages, and the templates for their headers and labels." <!-- src: apps/studio/src/state/update-file.ts@"setup: 'Set up file'".."setupSub: 'The pages" -->

## Set up a new file

1. Choose **Updates** in the plugin's top bar. On a file that isn't set up, the drawer says "This file isn't set up for Prism3 yet. This first update sets it up." <!-- src: apps/studio/src/state/update-file.ts@"leadFresh: 'This file" -->
2. Leave **Set up file** checked. <!-- src: apps/studio/src/state/update-file.ts@"setup: 'Set up file'" --> The theme is in it too, so one run sets up the file and writes the theme. Style guides join the run only once you choose sheets in Docs: see [Build style guides](style-guides.md). <!-- src: apps/studio/src/state/update-scope.ts@"/** The ticks the checklist".."return { setup: fresh, theme: fresh \u007c\u007c themeDueOf(live), guides: guidesTickedOf(guides), panels: panelSetsOf(catalog, f, queue).length > 0, specs: true, cover: !!f.cover, update: new Set(dueSetsOf(catalog, f)), handEdits: 'keep', kept: new Map() };\n};"#4c2431ee -->
3. Choose **Set up and update**. <!-- src: apps/studio/src/state/update-file.ts@"goFresh: 'Set up and" -->

Once the file is set up, the drawer lists the setup item again only while the file lacks something setup builds, such as a deleted template. The item then starts unchecked, and names what is missing. <!-- src: apps/studio/src/shell/update-file.ts@"if (listed0.setup"#bd6a43b9 -->
Setting up again is safe: it adds only what is missing, matched by name. <!-- src: apps/plugin/src/file-setup.ts@"/** Find-or-create a".."page.name = name;"#4882125b --> If a setup failed, the run stops there, and History offers **Update again**, which opens the Updates drawer again. <!-- src: apps/studio/src/shell/activity.ts@"update: 'Update again" -->

## The pages it creates

The file's page list ends up in this order: <!-- src: apps/plugin/src/file-taxonomy.ts@"/**\n * THE FILE TAXONOMY (#1554) — the page-per-component structure as EDITABLE DATA, not hardcoded logic.".."*     leaf on this side"#54450f84 --> <!-- src: apps/plugin/src/file-taxonomy.ts@"cover: 'Cover',".."{ page: 'File Components"#a11dffca -->

- `Cover`
- A divider, then `Foundations`, with `↳ Primitive tokens`, `↳ Semantic tokens` and `↳ Grids & layouts`
- A divider, then `Components`
- A divider, then `Subcomponents`
- A divider, then `Sandbox`, with `↳ File Components`

The dividers are Figma's own `---` divider pages. <!-- src: apps/plugin/test-update-apply.ts@"const pg = (name: string, isPageDivider = false): P => ({ name, isPageDivider, appendChild() {} });\n  const pages: P[] = [pg('Cover'), pg('---', true), pg('Components'), pg('↳ Tabs'), pg('↳ Divider'), pg('Notes'), pg('↳ Badge'), pg('↳ Tag')," --> The section pages (Foundations, Components, Subcomponents, Sandbox) are empty headers in the page list. <!-- src: apps/plugin/src/file-taxonomy.ts@"* The owner-confirmed".."* between sections, "#53a54c27 -->

Each page Prism3 makes has a light gray canvas, `#F7F7F7`, so white boards stand out from it. A page you color yourself keeps its color, white included. The exception is a file made when Prism3's pages were still white: its first update can't tell your white from Prism3's, so it recolors those pages that once. <!-- src: apps/plugin/src/update-plan.ts@"export const canvasLine".."to #F7F7F7" -->

Figma's own empty `Page 1` is removed. It stays if it holds any layer or guide, if you renamed it, or if Figma is set to a language that names it otherwise. A canvas color you gave it doesn't keep it. Neither does a comment pinned to it, which a plugin can't see, so move the comment first. <!-- src: apps/plugin/src/file-setup.ts@"const FIGMA_FIRST_PAGE".."const isEmptyFirstPage" -->

Component pages are not created here. Each component page, such as `↳ Buttons` or `↳ Checkbox`, appears the first time a set for it is added, so a file never holds empty component pages. <!-- src: apps/plugin/src/file-taxonomy.ts@"{ page: 'Buttons', defs".."// #2343 PR 5: the social" --> `↳ Icons & assets`, under Foundations, appears the same way. <!-- src: apps/plugin/src/file-taxonomy.ts@"{ page: 'Icons & assets" --> Pages under Components and Subcomponents sit in alphabetical order. <!-- src: apps/plugin/src/file-taxonomy.ts@"// Alphabetical in the file (".."alphabetical: true,"#e05beba2 --> <!-- src: apps/plugin/src/file-taxonomy.ts@"// Alphabetical in the file too".."alphabetical: true,"#6345de6b -->

A new file has no cover: open **Docs**, and under **Cover** choose **Cover**. Setup and Update file then draw it on the `Cover` page, with the brand's name and the Prism3 version. A file that already has a cover keeps it. <!-- src: apps/studio/src/shell/documentation.ts@"coverChoice: { none: 'None', all: 'Cover' }," --> Choose **None** and Update file draws no cover and leaves the one already drawn, until you remove it in the Updates drawer's **Clean up** tab. <!-- src: apps/studio/src/state/update-file.ts@"cleanCoverLine: 'Cover · set to None in Docs'," -->
A file with no brand yet gets its cover once the theme is written. <!-- src: apps/plugin/src/cover-frame.ts@"if (brand === null) "#963de7ae -->

## The helper components

`↳ File Components` holds the components the plugin draws with. Setup builds the ones every file uses: `_Section-header`, `_Headings`, `_Label` and `_inverse-backdrop`. The parts only Docs uses are built the first time something in Docs is drawn, so a file that never asks for a usage sheet, a spec or a style guide never gets them. <!-- src: apps/plugin/src/file-taxonomy.ts@"{ page: 'File Components" -->

| Component | What it is for |
|---|---|
| `_Section-header`, `_Headings` | The header at the top of each component page. <!-- src: apps/plugin/src/file-components.ts@"export const SECTION_HEADER_SET".."export const HEADINGS_SET" --> |
| `_Label`, `_inverse-backdrop` | The labels and backdrops placed beside a component set on the canvas. <!-- src: apps/plugin/src/furniture-templates.ts@"export const LABEL_SET".."export const BACKDROP_VARIABLE" --> The modal backdrop behind the Dialog examples is the Scrim component, which you build like any other. <!-- src: apps/plugin/src/scrim-backdrops.ts@"export const SCRIM_DEF = 'scrim';"#61751682 --> |
| `_Docs-header`, `_Docs-section` and the others named `_Docs-` | The parts usage sheets, style guides and the other Docs sheets are drawn from. A change you make to one shows on every sheet that uses it. <!-- src: apps/plugin/src/docs-parts.ts@"export const DOCS_PARTS" --> |
| `_Doc-block` | The blocks a specs sheet is drawn from. Built with the first of them. <!-- src: apps/plugin/src/doc-block.ts@"export const DOC_BLOCK_SET" --> It is assembled from the file's own Badge, Tag, List Item and Divider sets and the theme, so it is built only once all four sets and the theme are in the file. <!-- src: apps/plugin/src/doc-block.ts@"for (const [k, p] of".."if (out.missing.length"#ef13b52f --> Deleted while Docs keeps specs, setup's item in the Queue names it as missing. <!-- src: apps/plugin/src/setup-incomplete.ts@"if (docBlock && !findDocBlock(".."out.push(DOC_BLOCK_SET);"#d9636097 --> |
| `_Docs-header`, `_Docs-section`, `_Docs-row` and others that start with `_Docs-` | The parts [style guides](style-guides.md) are drawn from. Each is built with the first sheet that uses it. <!-- src: apps/plugin/src/docs-parts.ts@"export const DOCS_PARTS = " --> A file set up by an older version may also hold `_style-guide-swatches`, `_style-guide-text-cells` and `_style-guide-spacing-cells`. Prism3 no longer draws with them, so you can delete them once no earlier table is left. |

The names start with an underscore because Figma treats such components as private and doesn't publish them to the library. If the file already holds these sets, Prism3 uses them rather than building new ones. <!-- src: apps/plugin/src/docs-parts.ts@"const missing = want.filter".."if (!missing.length) return out;"#cb11455a --> In a file set up before the two header sets were placed apart, `_Headings` still sits over `_Section-header`, both at the page's top-left corner. There, setup moves `_Headings` once, to the right of everything on the page. A pair you have already moved stays where you put it. <!-- src: apps/plugin/src/main.ts@"; _Headings moved off _Section-header" -->

## The result

History reports `✓ file set up` and lists the pages it created, or `(all present)` when there was nothing to add. <!-- src: apps/plugin/src/main.ts@"catch (e) { cover = ".."const summary = `pages" -->

| Result | Meaning |
|---|---|
| `✓ file set up`, with `⚠ no File Components page — helper components not built` in the detail | The pages were set up, but the helper components were not. <!-- src: apps/plugin/src/main.ts@"assetNote = ', ⚠ no " --> |
| `✗ setup failed` | Figma refused a write. The detail starts `file setup failed:` and gives Figma's message. <!-- src: apps/plugin/src/main.ts@"sink.post({ type: 'file-setup-result', ok: false" --> |

While any write runs, setup is refused, and while setup runs, every other write is: "is already running. Try again when it finishes." <!-- src: apps/plugin/src/run-guard.ts@"/** The refusal's words".."export const busyMessage" -->
