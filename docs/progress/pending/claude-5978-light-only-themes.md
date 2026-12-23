## (2026-12-23) — A brand with Light alone exports its shadcn/ui and Tailwind themes (#5978)

**What changed.** The two web themes threw on a brand with Dark off, because `handoffOf` required a dark overlay. Studio swallowed the throw, so choosing the format did nothing. They write light alone now, and say so in the file and in Export, the CLI and the MCP.

**Why light alone, and not a refusal.** Both formats allow it. shadcn's registry item takes `cssVars.light` with no `dark`, and `.dark` is a block a stylesheet can leave out. "Start from a color" makes a light-only brand, so a refusal would have sent every new brand to turn on Dark first.

**What a diff cannot show.**
- `handoffOf` no longer throws on a missing dark overlay; `readHandoff` (`emit-shadcn.ts`), which reads committed files, still does. In memory the overlay is absent only because the brand has no Dark. On disk it could be a file that went missing, so that reader keeps its refusal.
- `resolveRole(h, role, 'dark')` on a light-only handoff would quietly answer with the light value. The two writers ask `hasDark` first, so no `.dark` block repeats the light colors.
- The words don't promise that dark mode works: a project with stock shadcn/ui keeps shadcn's own dark colors beside the brand's light ones. The line says a project keeps any it already has.
- Export's own silence on a failed download is #5913's question and isn't touched.
