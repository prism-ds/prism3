# Prism3 guides for designers

<!-- DRAFT for owner review (#2637, lane 4; rewritten around Update file for #3264). Every factual claim cites its source in an HTML comment of the form `src: path@"first line".."last line"`, naming the cited lines by their text rather than their numbers (#4455), and a claim that quotes nothing carries the cited block's fingerprint (`src: path@"…".."…"#1a2b3c4d`, #3417), and `lint-guide-claims.ts` checks that each still resolves and still holds what the claim quotes. -->

Prism3 generates a brand's design tokens from a small set of choices: a primary color, a neutral, type, shape, motion and a few more. <!-- src: packages/engine/levers.ts@"export const leverGroups".."];"#6e625336 -->
You make those choices in Studio, either on the web or inside the Figma plugin, and the preview updates as you go. <!-- src: apps/plugin/src/ui/entry.ts@"import './component-catalog".."mountAgentLink();"#ce0bd9c6 -->
The engine checks text and fill pairings against a contrast floor, such as 4.5:1 for body text, in every mode the brand ships. <!-- src: packages/engine/mcp.ts@"type: 'array', description: 'Optional".."kind: { type: 'string"#787f0dc9 -->
Hover and pressed labels on inverse buttons are held to it only with **Strict interactive contrast** on. <!-- src: packages/engine/levers.ts@"{ key: 'strictInteractiveContrast'" -->
Secondary, status and link text is checked on the page and on the secondary background, and on every background nearer the page. Text on a deeper background isn't checked unless the brand moves its contrast floor there; then each of those colors is picked again to clear it. <!-- src: packages/engine/modes.ts@"const bg = own ??".."tintedPage: !!own"#0c9d8933 --> <!-- src: packages/engine/test.ts@"// the steps that built".."const m = new RegExp"#ba926290 -->
In Figma, **Update file** writes the result as variables, modes and styles, then builds component sets and style-guide tables that use them. <!-- src: apps/studio/src/state/update-file.ts@"guides: 'Style guides".."go: 'Update file'," -->
The same brand exports as DTCG token files or as a brand brief, so developers and agents read the same values you set. <!-- src: apps/studio/src/export-settings.ts@"label: 'Token files'".."label: 'Brand brief'"#cbfa7cf4 -->

## Guides

New to Prism3? Begin with the first guide. Each of the others covers one task. The list runs from starting a brand, through writing it to a Figma file, to exporting its tokens, then the agent link. Every write to a file goes through Update file, so its guide comes first.

1. [Start here](start-here.md): from no plugin to a Button in your brand's color.
2. [Theme a brand](theme-a-brand.md): start a brand, set its levers, import or export a `design.md` brief.
3. [Update a Figma file](update-a-file-safely.md): what Update file writes, the update in place, Clean up, and what refuses.
4. [Write the theme to a Figma file](apply-a-theme.md): what the theme writes, and what makes it refuse.
5. [Set up a file](file-setup.md): the pages and helper components setup adds.
6. [Build components](build-components.md): choose sets in the Components area, and add them with Update file.
7. [Design right-to-left pages](design-right-to-left.md): add Arabic type and right-to-left form components, and use them in Figma and code.
8. [Build style guides](style-guides.md): set them up in Docs, and draw them with Update file.
9. [Export tokens](export-tokens.md): from Studio, from the plugin, and from any Figma file with TokenPress.
10. [Use the tokens in an app](use-tokens-in-an-app.md): in shadcn/ui, Tailwind, plain CSS, or your own build.
11. [Use the agent link](agent-link.md): let an AI agent drive the open plugin, and how it stays off by default.
12. [Working with AI](working-with-ai.md): the skills, the MCP server and the files an agent reads, and how to check what it built.

For a side-by-side list of what each surface can do, see the [feature reference](features.md).
