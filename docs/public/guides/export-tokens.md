# Export tokens

<!-- DRAFT for owner review (#2637, lane 4; corrected to the Export area for #3264). -->

There are two ways to get token files out, and they start from different places:

- Export, an area of Studio on the web and in the plugin, writes the brand you set in Studio. <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'export', label"#a3230059 --> <!-- src: apps/studio/src/export-settings.ts@"export type ExportSource".."\u007c 'file-variables';"#64340234 -->
- TokenPress, a separate Figma plugin, writes what a Figma file holds: its variables, text styles, effect styles and gradient paint styles, whoever made them. <!-- src: apps/tokenpress/README.md@"A Figma plugin that "#9efac648 --> <!-- src: apps/tokenpress/README.md@"## Output Structure".."└── gradients.json  "#07079251 -->

## Export from Studio

1. Open **Export** in the rail. <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'export', label" -->
2. Choose **Design tokens**: "The token set in the W3C design-token format, aliases intact: a base file, one overlay per mode, and overlays for phone sizes and reduced motion. These are the files a build reads." <!-- src: apps/studio/src/export-settings.ts@"label: 'Design tokens".."desc: 'The token set" -->
3. Set the options. The file list and a preview beside them update as you change them. <!-- src: apps/studio/src/main.ts@"const files = exportFileNames(tree".."right.push({ kind: 'previews'"#014d04ae -->
4. Choose **Download tokens**. <!-- src: apps/studio/src/main.ts@"go: { text: exportArtifact" -->

![The Export area, with Design tokens selected, its Format options, and the files the download holds.](img/export-light.png)

| Option | Choices |
|---|---|
| **Format** | **Token files** for a build that reads DTCG, or **shadcn/ui theme** or **Tailwind theme** for a web project. A theme has none of the options below. <!-- src: apps/studio/src/export-settings.ts@"export const FORMAT_OPTION".."def: 'dtcg'," --> |
| **Token names** | `color.on-fill` or `color.on_fill` <!-- src: apps/studio/src/export-settings.ts@"key: 'tokenNameCase'".."options: [" --> |
| **Grouping** | **Nested groups** or **One flat level** <!-- src: apps/studio/src/export-settings.ts@"key: 'formatDotNotation".."desc: 'Groups nest by" --> |
| **Files** | **One per mode** or **One per group** <!-- src: apps/studio/src/export-settings.ts@"label: 'Files',".."]," --> |
| **Formatting** | **Indented** or **Compact** <!-- src: apps/studio/src/export-settings.ts@"label: 'Formatting',".."]," --> |
| **Include build metadata** | **Off** by default. "For internal use. Adds how each token was built, and what built the file. A consumer's build never reads it, so the handoff leaves it out." <!-- src: apps/studio/src/export-settings.ts@"* the same base + overlays".."options: [" --> |

### What you get

With **One per mode** <!-- src: apps/studio/src/export-settings.ts@"{ value: 'single', label" -->, the download is a base file, one overlay file per extra mode, and the overlays a media query applies: <!-- src: packages/engine/emit-dtcg-overlay.ts@"* So this emits a second".."*     <brand>.<mode>"#cb75b242 -->

- `<brand>.base.tokens.json` holds every token at its default-mode value.
- `<brand>.<mode>.overlay.tokens.json`, for example `<brand>.dark.overlay.tokens.json`, holds only the tokens whose value changes in that mode.
- `<brand>.mobile.media.tokens.json` holds the type styles at their phone sizes. A mode whose phone sizes differ has its own, `<brand>.mobile.<mode>.media.tokens.json`.
- `<brand>.reduced-motion.media.tokens.json` holds the shorter durations for a reader who asked for reduced motion.

A build reads the base and then the overlay for the mode it wants. Style Dictionary does this with its stock setup, and Prism3's automated tests check on every change that it still does. <!-- src: packages/engine/emit-dtcg-overlay.ts@"* A consumer sources".."* we ship is an adapter"#827e558d --> <!-- src: packages/tokens/check-consumability.mjs@"const baseSrc = readSource".."const ov = readSource"#306a7f75 -->
Each font in these files is one name, with no fallback fonts, because a list of web fonts means nothing to a native app. <!-- src: packages/engine/emit-dtcg-overlay.ts@"* WHY A SEPARATE FILE and not the base itself".."* android group writes"#fbd7ba1c --> A web build from them adds its own list, or a page without the brand's font falls back to the browser's default, usually a serif. Write the list after the token. For a sans font: `font-family: var(--<root>-core-font-family-body), system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;`

The shadcn/ui and Tailwind themes already hold the full list. <!-- src: packages/engine/web-themes.ts@"/** A font row: the brand's face".."*  base gives no list"#59206038 -->

The modes here are the appearance modes (such as dark and the high-contrast pair). Breakpoint values travel inside the layout tokens themselves; the per-breakpoint detail the engine keeps for its own use is left out of these files. The base and the mode overlays hold type styles at their desktop size. To use a media overlay, build it on top of the base and put the result inside its media query: a narrow screen for the phone sizes, a reduced-motion setting for the durations. <!-- src: packages/engine/emit-dtcg-overlay.ts@"* A theme overlay is applied by `data-theme`"#3a7a6402 --> <!-- src: packages/engine/emit-dtcg-overlay.ts@"* The base and each theme overlay hold"#85846c36 --> <!-- src: packages/engine/emit-dtcg-overlay.ts@"* SCOPE — read this ".."* implementation covers"#daf3ffcf -->

More than one file, the component specs included, arrives as one ZIP, and the caption over the file list says so: "4 files in one ZIP". <!-- src: apps/studio/src/export-settings.ts@"export const filesCap" --> Unpack it to use the files. A single file, such as a Tailwind theme, arrives as itself. <!-- src: apps/studio/src/zip.ts@"/** The one download for an export".."mime: 'application/zip' };"#fffe3ff7 -->

The same brand exports the same files from the web Studio and from the plugin; Prism3's automated tests compare the two byte for byte on every change. <!-- src: apps/studio/test-export-parity.mjs@"/**\n * `test:export-parity` — the web studio's token export and the plugin's token export of the same brand are the".."* same bytes, and those"#2bb0d110 --> <!-- src: apps/studio/test-export-parity.mjs@"ok(a === b, `${id}: "#21ecd0a3 -->

To hand over the brand itself rather than its tokens, choose **Brand brief** instead; see [Theme a brand](theme-a-brand.md#import-and-export-a-designmd-brief). <!-- src: apps/studio/src/export-settings.ts@"{\n    id: 'design-md',".."}," -->

## Export any Figma file with TokenPress

TokenPress is listed in Figma as "Token Press - DTCG Exporter". <!-- src: apps/tokenpress/manifest.json@"\"name\": \"Token Press" --> It exports a file's variables, text styles, effect styles and gradient paint styles as DTCG JSON in one ZIP. It works on any file, not only one Prism3 wrote, and it makes no network requests. <!-- src: apps/tokenpress/README.md@"A Figma plugin that "#9efac648 --> <!-- src: apps/tokenpress/manifest.json@"\"allowedDomains\": [\""#8e160138 -->

1. Run TokenPress in the file.
2. Choose **Scan & Validate**. It lists the variables and styles and flags anything that would not export cleanly. <!-- src: apps/tokenpress/src/ui.html@"<button class=\"button\" id=\"scan" --> <!-- src: apps/tokenpress/README.md@"1. **Scan & Validate" -->
3. Set the options, such as units (px or rem), token name case, color space and a namespace prefix, and choose which collections to include. <!-- src: apps/tokenpress/README.md@"### Export Options".."- **Collection include"#c46ac19b -->
4. Choose **Export Tokens** to download the ZIP. <!-- src: apps/tokenpress/src/ui.html@"<button class=\"button\" id=\"export".."Export Tokens" -->

The ZIP holds one file per collection and mode, plus `typography.json` for text styles and `shadows.json` for effect styles. <!-- src: apps/tokenpress/README.md@"## Output Structure".."├── shadows.json    " -->

When TokenPress exports a file Prism3 themed, Prism3's automated tests check that it writes the same token paths, with the same types, as the engine's own token files for that brand. Values are compared in a report, not checked, because the two write colors in different forms that are both valid DTCG. <!-- src: apps/plugin/test-readback-parity.ts@"/**\n * READ-BACK PARITY GATE (#2351, gap 2, offline) — after the plugin's Apply Theme writes a brand into a file, the".."* (#697: two valid serializations"#750fb90a --> <!-- src: tools/exporter-comparison/gate.ts@"/**\n * EXPORTER AGREEMENT GATE (#697) — the two DTCG exporters agree where a disagreement would be a".."* because its number"#851c165f --> <!-- src: tools/exporter-comparison/gate.ts@"* ── WHAT IS DELIBERATELY".."* a naive ZIP merge "#5a5c2342 -->

## Which one to use

| You want | Use |
|---|---|
| The tokens for the brand you set in Prism3 | **Export**, in Studio's rail |
| The tokens a Figma file holds now, including hand changes or non-Prism3 collections | TokenPress |
| The brand settings, to rebuild or share the brand | **Export** › **Brand brief** |
| Each component's props, states, parts and tokens, for building it in code | **Export** › **Component specs** <!-- src: apps/studio/src/export-settings.ts@"label: 'Component specs" --> |

To put the files to work in code, see [Use the tokens in an app](use-tokens-in-an-app.md).
