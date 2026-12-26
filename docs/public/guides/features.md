# Feature reference

<!-- DRAFT for owner review (#2637, lane 4; corrected to Update file for #3264). Kept in step with the ecosystem diagram's "Compare interfaces" view (#2643); where the two disagree, the code each row cites decides. -->

What each Prism3 surface can do. The [ecosystem diagram](../ecosystem/) shows how the surfaces connect; this page lists what you can do in each.

- Web Studio: Studio in a browser. <!-- src: apps/studio/build-site.mjs@"/**\n * Site build (#104). Produces the directory Vercel publishes.".."* plus the repo's `docs"#eef7ea11 -->
- Figma plugin: the same studio inside Figma <!-- src: apps/plugin/src/ui/entry.ts@"import './component-catalog".."mountAgentLink();"#4b876b83 -->, plus **Update file**, which writes to the file. <!-- src: apps/studio/src/state/update-file.ts@"go: 'Update file'," -->
- Agent, through the agent link: an AI agent driving the open plugin. See [Use the agent link](agent-link.md). <!-- src: apps/plugin/src/agent-protocol.ts@"export const AGENT_COMMANDS"#6f82c64a -->
- Agent, through the Prism3 MCP server: an AI agent using the engine directly, with no Figma file. <!-- src: packages/engine/mcp.ts@"*\n *  `validate_brand` does NOT re-inline the 52KB brand schema. Two copies made `tools/list` 91,528".."// this annotation to"#3a61260a -->

✓ means the surface can do it. – means it can't.

## Brand

| Feature | Web studio | Figma plugin | Agent link | MCP server |
|---|---|---|---|---|
| Start from a color, an example or a `design.md` <!-- feature: start-brand --> | ✓ | ✓ | – | ✓ from a `design.md` (`theme_from_brief`) |
| Start from the colors and type in a Figma file <!-- feature: load-from-figma --> | ✓ Start › Open a scan | ✓ Start › From this Figma file | ✓ `scan-facts` reads the file for a scan | – |
| Set levers with a live preview <!-- feature: set-levers, preview --> | ✓ | ✓ | – | ✓ list the levers (`list_levers`), no preview |
| Check contrast in every mode <!-- feature: contrast-results --> | ✓ Color › Contrast <!-- src: apps/studio/src/shell/pages.ts@"id: 'color', label: 'Color'".."id: 'contrast', label: 'Contrast'"#0530802b --> | ✓ Color › Contrast | – | ✓ `theme_brand`, `theme_from_brief` |
| Keep the working brand <!-- feature: remember-brand --> | ✓ in this browser <!-- src: apps/studio/src/persist-local.ts@"/** Storage key for the working".."catch { return { text }; }"#b6f9f70a --> | ✓ in the Figma file, when Update file writes the theme <!-- src: apps/plugin/src/persist-figma.ts@"export const NS = 'prism3".."root.setSharedPluginData"#ba150bb3 --> | – | – |
| Import a `design.md` brief <!-- feature: read-design-md --> | ✓ | ✓ | – | ✓ `theme_from_brief` |
| Check a brand without generating it <!-- feature: validate-brand --> | – | – | – | ✓ `validate_brand` |
| Generate the token system <!-- feature: generate --> | ✓ on every change | ✓ on every change | – | ✓ `theme_brand` |
| Read the note the engine makes for each choice <!-- feature: decisions-log --> | ✓ two of them, beside the lever | ✓ two of them, beside the lever | – | ✓ `theme_brand` |
| Undo a load that replaced your edits <!-- feature: undo-load --> | ✓ Undo load | ✓ Undo load | – | – |
| Change color overrides <!-- feature: set-override --> | ✓ | ✓ | ✓ `set-override` | – |
| Export a `design.md` brief <!-- feature: export-design-md --> | ✓ <!-- src: apps/studio/src/main.ts@"const downloadBrief" --> | ✓ | – | – |

<!-- src: apps/studio/src/shell/start-area.ts@"const importWay = (lend: StartLend)".."START_COPY.importMd, START_COPY.importHint" --> <!-- src: packages/engine/mcp.ts@"name: 'list_levers',".."required: ['valid', 'errors'],\n    },\n    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },\n  }," -->

## Figma file

| Feature | Web studio | Figma plugin | Agent link | MCP server |
|---|---|---|---|---|
| [Write the theme](apply-a-theme.md): variables, modes and styles <!-- feature: apply-theme --> | – | ✓ Updates › Theme | ✓ `apply-theme` | – |
| [Set up file](file-setup.md): pages and helper components <!-- feature: file-setup --> | – | ✓ Updates › Set up file | ✓ `file-setup` | – |
| [Add component sets](build-components.md) <!-- feature: build-components, add-queue --> | – (lists the sets) <!-- src: apps/studio/src/preview/sections/component-sets.ts@"web: 'Building sets "#37b05aef --> | ✓ Components, then Updates › Components | ✓ `build-components`, `add-queue` | – |
| [Update sets in place](update-a-file-safely.md#update-sets-in-place) <!-- feature: update-due-sets, update-components --> | – | ✓ Updates › Components | ✓ `update-file`, `update-components`; `stop-run` stops one | – |
| [Keep hand edits](update-a-file-safely.md) through an update <!-- feature: keep-hand-edits --> | – | ✓ Updates › Kept edits | ✓ choices in `update-file` and `update-components` | – |
| Turn a set's updates off, or back on <!-- feature: updates-off --> | – | ✓ its ⋯ menu in Updates › Components | ✓ `updates-off` | – |
| Record how a set looks now, so later edits can be told apart <!-- feature: capture-baseline --> | – | – | ✓ `capture-baseline` | – |
| Bring variants Prism3 did not build into updates <!-- feature: adopt-members --> | – | – | ✓ `adopt-members` | – |
| [Draw style guides](style-guides.md) <!-- feature: draw-style-guides --> | – | ✓ Docs, then Updates › Style guides <!-- src: apps/studio/src/shell/pages.ts@"export const DOC_TABS".."] as const;"#b6a54bfa --> | ✓ `style-guide` | – |
| [Remove what the brand no longer uses](update-a-file-safely.md#remove-what-the-brand-no-longer-uses), with a preview <!-- feature: prune --> | – | ✓ Updates › Clean up | ✓ `prune` | – |
| Draw specs <!-- feature: draw-specs --> | – | ✓ Docs › Specs <!-- src: apps/studio/src/shell/pages.ts@"export const DOC_TABS".."] as const;"#b6a54bfa --> | ✓ `draw-specs`, `docs-select`, `update-file` | – |
| Draw one sheet for any component you select in Figma, even one Prism3 didn't make <!-- feature: component-sheet --> | – | ✓ Docs › Specs | – | – |
| Choose what Docs keeps: style guides, usage sheets and specs <!-- feature: docs-settings --> | – | ✓ Docs | ✓ `panels-add`, `docs-select`, `style-guide-select` | – |
| Remove usage sheets once Docs has none added <!-- feature: panels-clean --> | – | ✓ Updates › Clean up | ✓ `panels-clean` | – |
| Keep a list of the built components in the file, for agents <!-- feature: component-manifest --> | – | ✓ on every build and update; Docs › Specs › Export manifest | – | – |
| [Let an agent drive the plugin](agent-link.md) <!-- feature: agent-link-switch --> | – | ✓ the switch at the left rail's foot | – | – |
| Read the file back <!-- feature: read-file --> | – | ✓ when the plugin opens | ✓ `readback`, `status` | – |
| Read what the open file is: its brand, its sets and what is read-only <!-- feature: read-context --> | – | – | ✓ `context` | – |
| Read layers and components, check frames, and take a picture of a layer <!-- feature: read-nodes --> | – | – | ✓ `inspect`, `component-keys`, `audit-frames`, `snapshot`, `size-usage` | – |
| Read each run's result <!-- feature: read-activity --> | – | ✓ Updates › History | ✓ `activity` | – |
| Set the properties of instances you name <!-- feature: set-properties --> | – | – | ✓ `set-properties` | – |
| Swap instances you name to another component <!-- feature: swap-instances --> | – | – | ✓ `swap-instances` | – |
| Attach text styles to text layers you name <!-- feature: restyle-text --> | – | – | ✓ `restyle-text` | – |
| Rename layers you name <!-- feature: rename-layers --> | – | – | ✓ `rename-layers` | – |
| Set spacing and sizing on auto layouts you name <!-- feature: set-layout --> | – | – | ✓ `set-layout` | – |
| Add, change and remove annotations <!-- feature: annotate --> | – | – | ✓ `annotate` | – |
| Set the text of layers you name <!-- feature: set-text --> | – | – | ✓ `set-text` | – |

<!-- src: apps/studio/src/state/update-file.ts@"button: 'Updates',".."status: SET_STATUS_WORD" --> <!-- src: apps/plugin/src/agent-protocol.ts@"export const AGENT_COMMANDS".."] as const" -->

## Tokens

| Feature | Web studio | Figma plugin | Agent link | MCP server |
|---|---|---|---|---|
| [Download DTCG token files](export-tokens.md): a base file, one overlay per mode, and the phone-size and reduced-motion overlays <!-- feature: export-tokens --> | ✓ <!-- src: apps/studio/src/export-settings.ts@"label: 'Token files'"#3f98d95c --> | ✓ | – | ✓ `export_theme` writes them to a folder |
| Write the token files, the agent metadata and the Figma variable files to a folder | – | – | – | ✓ `export_theme` <!-- src: packages/engine/README.md@"\u007c `export_theme` \u007c Writes" --> |
| Download the shadcn/ui theme and the Tailwind theme from Export | ✓ <!-- src: apps/studio/src/export-settings.ts@"label: 'shadcn/ui theme'".."label: 'Tailwind theme'"#cd32c1b4 --> | ✓ | – | ✓ `export_theme`, the `shadcn` and `tailwind` sections |
| Score how generated UI used the tokens <!-- feature: score-code --> | – | – | – | ✓ `score_consumption` |
| Read every token and its value in each mode <!-- feature: inspect-tokens --> | ✓ Tokens | ✓ Tokens | – | ✓ `theme_brand`, with the tokens included |
| Look up one token, or a group <!-- feature: look-up-tokens --> | – | – | – | ✓ `get_tokens` |
| Read one component's props, accessibility rules and tokens <!-- feature: read-component-contract --> | – | – | – | ✓ `list_components`, `get_component` |

<!-- src: packages/engine/mcp.ts@"name: 'export_theme'".."annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },\n  }," --> <!-- src: packages/engine/mcp.ts@"name: 'score_consumption".."annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },\n  }," -->

TokenPress, a separate Figma plugin, exports any Figma file's variables and styles as DTCG token files. See [Export tokens](export-tokens.md#export-any-figma-file-with-tokenpress). <!-- src: apps/tokenpress/README.md@"A Figma plugin that "#9efac648 -->

An agent can also load Prism3's skills, each a set of instructions for one kind of task, such as theming a brand or building UI. <!-- feature: load-skills -->

## Limits worth knowing

- Writing to Figma needs the plugin open. The MCP server does not touch Figma files. <!-- src: packages/engine/README.md@"- It doesn't write to"#782d7cd2 -->
- In a released plugin, the agent link is off at every launch. Only the panel can turn it on. <!-- src: apps/plugin/src/agent-link.ts@"* OFF BY DEFAULT, NOT".."* someone with that "#e3a1fc8c -->
- Exports start from the brand you set, not from the file's variables. To export what a file holds, use TokenPress. <!-- src: apps/studio/src/export-settings.ts@"export type ExportSource".."\u007c 'file-variables';"#64340234 --> <!-- src: apps/studio/src/export-settings.ts@"export const AVAILABLE_SOURCES"#30e8b1e2 -->
