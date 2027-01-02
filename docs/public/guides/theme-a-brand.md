# Theme a brand

<!-- DRAFT for owner review: only what was added or changed after 2026-12-31 (#2637, lane 4; corrected to the rail's areas and Update file for #3264). -->

Studio is the same app on the web and inside the Figma plugin: the plugin's panel loads the web Studio whole and adds its Figma controls. <!-- src: apps/plugin/src/ui/entry.ts@"import './component-catalog".."mountAgentLink();"#4eda6b39 --> <!-- src: apps/plugin/build.mjs@"const WEB_UI = resolve"#184e229f -->
Everything in this guide works in both places. Writing the brand to a Figma file is covered in [Write the theme to a Figma file](apply-a-theme.md).

## Start a brand

The first time Studio opens, it opens on Start. Your brand color comes first, with a small preview of what it makes, and **Other ways to start** lists the rest. <!-- src: apps/studio/src/state/start-review.ts@"others: 'Other ways to start'" --> In an empty file, **Set up with an AI agent** connects your own agent to do it for you. <!-- src: apps/studio/src/state/agent-setup.ts@"title: 'Set up with an AI agent'" -->

In Figma, a file that uses a published Prism3 library and has no Prism3 theme of its own can open on the library home instead. It names the library when it can, says what the page uses from it, and has the **Agent link** switch. Under **Docs** there, it draws a specs sheet for the component you select. To give the file its own brand, choose **Set up a brand in this file…**, which opens Start. If the plugin can't confirm the library from the current page, it opens on Start. <!-- src: apps/studio/src/shell/home.ts@"export const HOME_COPY".."unnamed: 'Prism3 library'," -->

| Way to start | What it does |
|---|---|
| **Start from your brand color** | Takes your primary brand color and fills every other setting with a default you can change. The brand has Light only: turn on Dark and high contrast in **Brand** › **Modes**. <!-- src: apps/studio/src/state/start-input.ts@"export const BLANK_BRAND".."modes: ['light']," --> <!-- src: apps/studio/src/shell/start-area.ts@"const colorCard = (lend: StartLend)".."pick(lend, { input: seedFromColor(v)" --> |
| **Explore an example** | Opens one of the example brands, fully built. <!-- src: apps/studio/src/state/start-review.ts@"examples: 'Explore an example'" --> |
| **Import a design.md** | Loads a whole brand from a `design.md` brief. Choose **Upload…** to pick a file, or **Paste** to open a box for its text, then **Import**. <!-- src: apps/studio/src/shell/start-area.ts@"const importWay = (lend: StartLend)".."START_COPY.importMd, START_COPY.importHint" --> |
| **Start blank** | Begins from a neutral gray, with every setting at its default and Light only. <!-- src: apps/studio/src/state/start-review.ts@"blank: 'Start blank'," --> |
| **From this Figma file** | In the plugin, reads the selection, this page or the whole file, and suggests a brand from it. Nothing in the file changes. It's offered once the file has something to read. On the web, **Open a scan** opens a scan the plugin saved. <!-- src: apps/studio/src/state/start-review.ts@"fromFile: 'From this".."openScanHint:" --> |

In the plugin, a brand you choose stays on Start until the file has it. Start shows three steps, one at a time: the brand, **Set up this file**, then **Add components**. A finished step says what it added to the file. To change the brand first, choose **Change it in Theme**; to pick a different one, choose **Show** beside **Start another brand**. On the web, the brand opens in Theme. <!-- src: apps/studio/src/state/start-steps.ts@"setUp: 'Set up this file', settingUp" --> <!-- src: apps/studio/src/state/start-steps.ts@"another: 'Start another brand'" -->

The brand menu, at the left of the top bar, lists the brands in this file. **Add a brand…** adds a second brand from a scan or a `design.md`. To start over instead, choose **New project…**, which opens a blank brand in place of this one, or open **Start** in the rail for the ways in above. <!-- src: apps/studio/src/shell/bar.ts@"menu.append(h('div', 'p3-menu-cap', 'Brands in this file'".."np.onclick = () => act" -->
After another brand replaces yours, **Undo load** appears beside the brand switcher and puts yours back, edits included. It stays until your next edit or load. <!-- src: apps/studio/src/shell/bar.ts@"// #1037: Undo load,".."undo.textContent = '" -->

Studio asks before another brand replaces one you edited, imported or saved in the file. From **New project…**, choose **Replace brand** or **Cancel**; you can keep a copy first with **Download design.md** or **Download tokens**, and a download leaves the question open. From Start, choose **Cancel** to keep your brand, or the button beside it, such as "Discard 1 edit" or "Replace brand", to replace it. <!-- src: apps/studio/src/state/leave-guard.ts@"export const SAVE_FIRST".."} as const;" --> <!-- src: apps/studio/src/shell/bar.ts@"/** The overwrite confirm".."can.type = 'button';" --> <!-- src: apps/studio/src/state/start-input.ts@"  discard: n === 0 ? 'Replace brand'" --> On the web, the browser also asks before you leave the page while the brand has unsaved edits, or holds an import that isn't being saved. It also asks while Start holds a pasted brief you haven't imported, or choices in a scan's review. <!-- src: apps/studio/src/main.ts@"/** #3982 (Q-WS1 A):".."subscribe('origin', "#b8d7a8b2 --> It asks too while **Undo load** is offered, because a reload would drop it. <!-- src: apps/studio/src/shell/bar.ts@"undo.textContent = 'Undo load'" -->

![Start, with Start from your brand color first, a card to set up with an AI agent, and a list of other ways to start: an example, a design.md, a blank brand and this Figma file.](img/start-light.png)

## Set the levers

A lever is one brand setting, such as the primary color, the type scale or the corner radius. The **Theme** area of the rail groups them into tabs. <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'theme', label" -->

| Tab | What it holds |
|---|---|
| **Brand** | The brand's name and namespace (**Identity**), **Modes** and **Languages**. <!-- src: apps/studio/src/shell/pages.ts@"id: 'brand', label: ".."{ title: LANGUAGES_TITLE" --> |
| **Color** › **Palettes** | **Primary**, **Brand colors**, **Neutrals** and **Status colors**: the ramps every color role draws from. <!-- src: apps/studio/src/shell/pages.ts@"id: 'palettes', label".."title: 'Status colors" --> |
| **Color** › **Surfaces & fills** | Background and foreground fills, scrim, glass, text, borders, icons, fields and gradients. <!-- src: apps/studio/src/shell/pages.ts@"id: 'fills', label: " --> |
| **Color** › **Interactive** | How actions and links draw from the palettes. <!-- src: apps/studio/src/shell/pages.ts@"id: 'interactive', label" --> |
| **Color** › **Contrast** | The contrast floor, **Strict interactive contrast** and **Disabled**. <!-- src: apps/studio/src/shell/pages.ts@"id: 'contrast', label".."title: 'Disabled'" --> |
| **Type** | **Fonts** for headings and body text, a typeface library, a font family for each text type, and the scale. <!-- src: apps/studio/src/shell/pages.ts@"id: 'type', label: '".."{ title: 'Scale'" --> |
| **Shape & depth** | **Density**, **Radius**, **Base radius**, **Elevation** and **Shadow tint**. <!-- src: apps/studio/src/shell/pages.ts@"id: 'shape', label: 'Shape & depth'".."{ title: 'Shadow tint" --> |
| **Motion** | **Speed**, **Feel** and the presets as tiles. **All details** holds the rest: each preset slot by slot, the curves, the tracks and the reference tables. <!-- src: apps/studio/src/shell/pages.ts@"id: 'motion', label: ".."{ title: 'Presets" --> |
| **Layout** | **Grid**, **Breakpoints** and **Containers**. <!-- src: apps/studio/src/shell/pages.ts@"id: 'layout', label:".."{ title: 'Containers" --> |

Component settings, such as how buttons place their icons, are in the **Components** area, beside the list of component sets. See [Build components](build-components.md). <!-- src: apps/studio/src/shell/pages.ts@"id: 'components', label: 'Components', home".."{ title: 'Component " -->

On **Type**, each text type, **Every text type** and how headings scale between mobile and desktop start closed. Select a line to open it, or search for a setting. <!-- src: apps/studio/src/shell/pages.ts@"id: 'type', label: '".."title: 'Every text type'" -->

On the web, in Chrome or Edge on a computer, **Show fonts on this computer**, under Headings and Body, lists what is installed, so you can search it by name. The list stays in your browser. <!-- src: apps/studio/src/ui/font-combo.ts@"export const LOCAL_FONTS_COPY".."} as const;" -->

A brand file, from an agent or an earlier version, may carry personality words, which fill settings the file leaves unset. A control they fill says so; pick another value on it to change it. <!-- src: apps/studio/src/ui/lever-kit.ts@"export const PERSONALITY_SOURCE"#b40d6de2 -->
On **Palettes**, your colors are pinned as anchors on their ramps and never shifted. <!-- src: apps/studio/src/shell/pages.ts@"id: 'palettes', label" -->

## Add, rename or remove a brand

Under **Brand** › **Modes**, **Brands in this file** lists the main brand, then each brand you added. <!-- src: apps/studio/src/state/file-brands.ts@"label: 'Brands in this file'" -->

- **Add a brand** starts a brand as a copy of the main brand's Light. <!-- src: apps/studio/src/state/file-brands.ts@"add: 'Add a brand'" --> It gets its own copy of the main brand's colors, so recoloring one never changes the other. Its Dark is generated, and you can edit it. Grays, status colors, type, corners and motion are shared until you change them for the new brand. <!-- src: apps/studio/src/state/file-brands.ts@"export const addBrandCopy".."return slug;\n};"#39d8a422 -->
- Its colors are on **Palettes**, each named for the brand, such as `brand-2-primary`.
- To start from a `design.md` instead, choose **Add a brand…** in the brand menu.
- To bring in a new version of a brand's `design.md`, add it again. What you changed on that brand here, such as its page color, an override or its density, stays, and Studio lists it. <!-- src: apps/studio/src/state/start-review.ts@"keptTitle:" --> If a later version sets the same value you did, the setting follows the brand's own versions from then on. For a brand added by an earlier version of Prism3, or made in Studio, everything set on it stays, whoever set it. To take a new version whole, remove the brand and add it again. The brand's own colors change to match the new version, and Studio lists those too. <!-- src: apps/studio/src/state/start-review.ts@"recoloredLine:"#46440751 -->
- To edit a brand's settings, pick it in the brand menu first.
- To rename a brand, type over its name. The line under the field is the name Figma and code use, in lowercase with hyphens. The name shows as you typed it. A name another brand shows, or whose Figma and code form another brand or mode already has, is refused. <!-- src: apps/studio/src/state/file-brands.ts@"export const renameBrand".."BRANDS_COPY.refused(kept));\n};"#eb4bffe9 --> If two brands would show one name, as two brand files can give, only one keeps it: the main brand, or else the first in the list. The other shows the words of its short name, or, where the main brand has those too, the short name as Figma writes it. <!-- src: apps/studio/src/state/mode-label.ts@"Of two added brands typed alike".."return plain;\n};"#5095821a -->
- **Remove** asks first, and lists what goes: the brand's settings and its colors. <!-- src: apps/studio/src/state/file-brands.ts@"remove: 'Remove'" --> A color something else in the file uses stays. **Undo remove**, beside the brand switcher, brings the brand back until your next edit. <!-- src: apps/studio/src/state/file-brands.ts@"undo: 'Undo remove'" -->

The main brand's name can't be one an added brand shows either. <!-- src: apps/studio/src/state/file-brands.ts@"export const mainNameTaken".."return !!typed.trim()"#9552a4f2 -->

The main brand can't be removed. To start over with another, choose **New project…** in the brand menu.

Renaming and removing change nothing in a Figma file until Update file. See [When a brand is renamed or removed](update-a-file-safely.md#when-a-brand-is-renamed-or-removed).

### Add a brand from a design.md

1. In the brand menu, choose **Add a brand…**.
2. On **Import a design.md**, choose **Upload…** and pick the file, or **Paste** the brief and choose **Add to this file**. <!-- src: apps/studio/src/state/start-review.ts@"addUse: 'Add to this file'" -->
3. Read the result. It says which color modes the brand has, high contrast included, and lists each setting in its brief that the brand couldn't bring. For a brand the file already had, it also lists the colors that changed, the settings that stayed as the file has them, and any that don't work with the new version and now follow it. For a brand made in Studio, or added by an earlier version of Prism3, it also lists what was set where the file had nothing. <!-- src: apps/studio/src/shell/start-area.ts@"const addedScreen".."return out;"#0d746864 -->
4. In the plugin, run **Update file** with **Theme** ticked to write the brand to the file.

The new brand brings its primary color, grays, page colors, fonts, weights, heading sizes, corners, density, shadow and tempo. A status color comes in when its brief sets one. Another of its colors comes in when the main brand has one by the same name, or when its page is on it. <!-- src: packages/engine/brand-mode.ts@"* `addBrandAsModes(file, incoming)` is a pure".."each based on its appearance."#aa0863b1 -->

High contrast is generated for it, and can't be edited. <!-- src: packages/engine/brand-mode.ts@"THE HIGH-CONTRAST MODES A RECORDED BRAND GETS".."no recorded brand"#71591b6f --> Its durations move to the nearest ones the file has. <!-- src: packages/engine/brand-mode.ts@"/** An added brand's duration moved".."to: number };"#ab0a31ee -->

A brand with the main brand's own id can't be added. Nor can one that needs a mode or color name the file already uses. Studio says which, and the file stays as it was. <!-- src: apps/studio/src/state/start-add.ts@"/** Add `incoming` to `file` as modes".."refused: (e as Error).message }; }"#ee989eb4 -->

### What doesn't come with an added brand

These stay as the main brand has them. The result lists each one the brand's brief sets differently. A setting it leaves out isn't listed, though the main brand's value applies to both brands. <!-- src: packages/engine/brand-mode.ts@"/** The dropped fields a design.md really set".."!d.unset);"#c3465855 --> These are the main ones: <!-- src: packages/engine/brand-mode.ts@"const FIELD_FATE = {".."satisfies Record<keyof MotionPersonality"#ec49ef07 -->

- Type: the type scale, the weights each kind of text comes in, which text has an italic, heading sizes on a phone, link styles, line heights and letter spacing. You can set the last two for the brand afterward: see [Give a mode its own density or type](#give-a-mode-its-own-density-or-type).
- Shape and layout: the base radius, breakpoints and columns.
- Components: their styles and options, such as control shape, field style, button icons and the icon set.
- Color rules: how disabled, outline and icon colors are picked, and a button or link color that isn't the main brand's choice.
- Its token namespace: every brand in a file uses the main brand's.
- Motion: curves, presets and patterns of its own, and what a preset does on phones.
- Gradients.

### Show a brand in Figma

After Update file, the file has a `brand` collection with one mode for each brand. <!-- src: packages/engine/emit-figma-brand.ts@"export const BRAND_COLLECTION" -->

1. Select a frame.
2. In the frame's variable modes, set `brand` to the brand.
3. Set `color` to `light`, `dark`, `hc-light` or `hc-dark`.

The two are separate, so any brand shows in any color mode. Every component on the frame follows, with no swap. Heading sizes, line height and letter spacing stay the main brand's in Figma: see [Give a mode its own density or type](#give-a-mode-its-own-density-or-type). If the main brand's Dark has its own density or corners, the frame needs other modes set too; the same section lists them. The `brand` variables themselves are hidden from the variable pickers: a brand is picked by its mode. <!-- src: packages/engine/emit-figma-brand.ts@"export const BRAND_COLLECTION" -->

In code, a brand is picked with `data-brand`: see [More than one brand](use-tokens-in-an-app.md#more-than-one-brand).

## Add Arabic type

Under **Brand** › **Languages**, turn on **Arabic**. Every text style except code then has an Arabic font, size and line height in Figma, once Update file writes the theme. To show it, set the frame's `script` mode to `arabic` in Figma. <!-- src: packages/engine/emit-figma-script.ts@"export const SCRIPT_COLLECTION = 'script';" --> The token files and the CSS hold them too: text under `lang="ar"` takes the Arabic type. <!-- src: apps/studio/src/domains/languages.ts@"export const LANGUAGES_COPY".."} as const;" -->
Arabic starts with Noto Sans Arabic, and **Arabic font** changes it. A font that isn't installed is saved with a warning. <!-- src: apps/studio/src/domains/languages.ts@"export const LANGUAGES_COPY".."} as const;" -->

Sizes, line heights and weights come from Prism3. To change one, set it under `typography.scripts.arabic` in the brand's `design.md`; Studio keeps it and says how many are set. Turning Arabic off removes its settings, and asks first if any came from `design.md`. <!-- src: apps/studio/src/domains/languages.ts@"export const LANGUAGES_COPY".."} as const;" -->
A medium label stops at 14px, because medium buttons and tabs use it. If you set it lower, Prism3 builds it at 14px, and Studio says so. <!-- src: packages/engine/theme-type.ts@"export const ARABIC_LABEL_MIN = 14;"#67eac678 -->
Form components can have right-to-left versions in Figma too. [Design right-to-left pages](design-right-to-left.md) says how to add and use them.

The preview doesn't show Arabic text yet. <!-- src: apps/studio/src/preview/brand.ts@"export const mountBrandPreview".."lend.styleGuide(card, paint);"#3853db6d -->

## Give a mode its own density or type

Dark, or an added brand, can have its own density, corners, heading sizes, line height and letter spacing. Pick the mode in the preview header, then change the setting. Not all of them reach Figma:

| Setting | In Figma |
|---|---|
| Density | Yes, for control heights. For Dark, set the frame's `size` and `control` modes to `dark`, as well as its `color` mode. For an added brand, the frame's `brand` mode is enough. <!-- src: packages/engine/emit-figma-dims.ts@"size: perMode('size', sizeVarsFor, densityModes)".."control: perMode('control'" --> |
| Corners | Yes. For Dark, set the frame's `radius` and `control` modes to `dark`, as well as its `color` mode. For an added brand, the frame's `brand` mode is enough. <!-- src: packages/engine/emit-figma-dims.ts@"const controlModes" --> |
| Heading sizes | No. In Dark, "Figma uses Light’s heading sizes. Code uses this mode’s." An added brand uses the main brand's. <!-- src: apps/studio/src/domains/type.ts@"figmaSizes: (whose: string)" --> |
| Line height and letter spacing | No. In Dark, "Figma uses Light’s text spacing. Code uses this mode’s." An added brand uses the main brand's. <!-- src: apps/studio/src/domains/type.ts@"figmaSpacing: (whose: string)" --> |

The token files and the CSS hold all of them. Studio says what stays behind under each setting. <!-- src: apps/studio/src/domains/type.ts@"const figmaTypeOf"#a9daca46 -->
The run log also says it, once for each mode or brand, each time Update file writes the theme. <!-- src: apps/plugin/src/apply-summary.ts@"export const typeLeftBehindNotes".."Code keeps ${x.name}'s own"#fcba889e -->

## Read the preview

Each tab shows its levers on one side and a preview on the other. <!-- src: apps/studio/src/shell/frame.ts@"* WHAT EACH PAGE SHOWS".."* below), each mounted"#7ed29f7d -->

- The row of mode names in the preview header (Light, Dark, …) switches the preview between the brand's modes. <!-- src: apps/studio/src/shell/preview.ts@"select.setAttribute("#d4f6626b -->
- The **Palettes** tab always shows Light, and the mode control is off while it is open: "Shown in Light. The shades are the same in every mode." <!-- src: apps/studio/src/preview/palettes.ts@"/** Why the mode control is held on Palettes".."export const PALETTES_LIGHT_NOTE " -->
- A derived mode, such as a high-contrast one, is shown but not edited. Studio names the mode it is made from, with a button that switches to it. So is the Dark of a brand an earlier version made as a custom mode started from Light. <!-- src: apps/studio/src/state/mode-label.ts@"export const MODE_NOTE"#07f6367a -->
- **Contrast**, under **Color**, shows each pair against its floor in every mode, and the verdict in the preview header opens it. <!-- src: apps/studio/src/shell/pages.ts@"id: 'color', label: 'Color'".."id: 'contrast', label: 'Contrast'" --> <!-- src: apps/studio/src/shell/preview.ts@"export const VERDICT_NAME" -->
- **Tokens**, in the rail, lists every token the brand exports, with its value in each mode. <!-- src: apps/studio/src/shell/pages.ts@"{ id: 'tokens', label: 'Tokens'" --> <!-- src: apps/studio/src/shell/frame.ts@"export const TOKENS_COPY" -->

A contrast miss is reported, never blocked. On **Foreground fills**, for example, a pick below its floor is marked, not refused. <!-- src: apps/studio/src/shell/pages.ts@"{ title: 'Foreground " --> Text links and the focus ring are the exceptions: a step too low for them can't be picked.

## Where your work is kept

- On the web, Studio keeps your working brand in this browser and reopens it next time. <!-- src: apps/studio/src/persist-local.ts@"/** Storage key for the working".."catch { return { text }; }"#b6f9f70a -->
- After a reload, Studio still knows you have edits: choosing another brand asks before it replaces them. <!-- src: apps/studio/src/persist-local.ts@"export const restoreSession".."}\n};"#c104504b -->
- If another tab has saved since, this one stops saving and asks which brand to keep. **Undo load** brings the other back until your next edit. <!-- src: apps/studio/src/shell/bar.ts@"undo.textContent = 'Undo load'" -->
- If this browser can't save, because site data is blocked or there is no space left, Studio says so and offers your `design.md`. <!-- src: apps/studio/src/state/leave-guard.ts@"brief: 'Download design.md'" -->
- In the Figma plugin, the brand is kept in the Figma file each time Update file writes the theme, and the plugin restores it when the file opens again. <!-- src: apps/plugin/src/apply-theme.ts@"// Persist the exact".."persistInput(host.root"#ede61fb0 --> <!-- src: apps/plugin/src/main.ts@"const restoreToUi = ".."if (input) postToUi("#fa3b9f09 -->

If a stored brand can't be opened, the web Studio offers it as a download instead of discarding it: a `design.md`, or the saved text as it is when Studio can't read it. <!-- src: apps/studio/src/saving.ts@"export const savedFile".."text/markdown'];" -->

## Import and export a design.md brief

A `design.md` is a brand written as a short document: settings at the top, prose below. <!-- src: packages/engine/mcp.ts@"description: 'Generate a token" -->
Studio reads both the Prism3 form and the standard design.md form, <!-- src: apps/studio/src/state/start-input.ts@"export const validateDesignMd".."try { const md = parseDesignMd(text); input = md.input; notes = md.notes; look = md.look; }\n    catch (e) { return parseRefusal(text, e); }"#604367e6 --> which lists colors as a flat `colors:` map. <!-- src: packages/engine/standard-design-md.ts@"export const isStandardDesignMd".."Object.keys(std.colors" -->

- Import: **Import a design.md** on Start: choose **Upload…**, or **Paste** the brief and choose **Import**. <!-- src: apps/studio/src/shell/start-area.ts@"const importWay = (lend: StartLend)".."START_COPY.importMd, START_COPY.importHint" -->
- Export: open **Export** in the rail and choose **Download** on **Brand brief**, under **Keep or move this brand**. The file is named `<brand>.design.md`. <!-- src: apps/studio/src/export-settings.ts@"label: 'Brand brief'" --> <!-- src: apps/studio/src/export-settings.ts@"title: 'Keep or move this brand'" -->

A brief is the way to hand a brand to someone else, or to an agent: importing it rebuilds the same brand. For token files, see [Export tokens](export-tokens.md).
