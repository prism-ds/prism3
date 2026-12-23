---
name: prism3-build-ui
description: >-
  Build accessible, on-brand UI from a Prism3-generated token system. Teaches an
  agent to consume the generated tokens well — reference semantic roles by name
  (never invent, never reach for a raw primitive), let modes resolve themselves,
  honor each role's avoid_when, and self-check every ink-on-surface pair against
  its contrast floor. Portable: the same discipline applies to any Prism3 brand,
  with or without the MCP surface.
when_to_use: >-
  When writing component code or token bindings against a Prism3 token system
  (the `<brand>.tokens.json` DTCG tree, or its `<brand>.base.tokens.json` +
  per-mode overlay projection, with the `<brand>.ai.json` metadata sidecar),
  whether you reach the tokens through the MCP, a committed catalog, or a
  design.md brief.
---

# prism3-build-ui — using a Prism3 token system to build compliant UI

> `prism3-build-ui` was named `prism3-consume` until #3412.

You have a **generated** token system: a brand brief was expanded by the Prism3 engine
into a full, contrast-verified token tree. Your job is to bind UI to it **the way the
system intends** — so the accessibility contracts the engine proved at generation time
survive into the rendered component. This skill is the *reasoning*; the per-brand
specifics live in the brand's `.ai.json` sidecar. The rules hold for every Prism3
brand.

> **The one-line contract:** reference **semantic role tokens by their exact name**, let
> **modes** resolve them, and **verify every color pair** against its floor. Do that and
> the output is compliant by construction.

## What to read, and when

This file holds the rule for what you can't build and the layers. The rest is in reference files beside it. Read the
two marked **every build**, and each other one when its row is your task. Don't work from memory of a file you
haven't opened.

| Your task | Read |
|---|---|
| **Every build**, before you bind a token | [`rules.md`](rules.md): names, roles over primitives, control heights, modes, `avoid_when`, type |
| A button, an icon, a form field or a struck price | [`controls.md`](controls.md): icon names, flush hit areas, field labels, strikethrough |
| A screen, a card or any new surface | [`habits.md`](habits.md): what makes UI look machine-made, and what to use instead |
| Getting tokens into code: shadcn/ui, Tailwind, plain CSS, iOS, Android, letter spacing | [`code-output.md`](code-output.md) |
| Moving existing code onto Prism3 | [`map-raw-values.md`](map-raw-values.md): sort each raw value into one of four buckets |
| You have Prism3's MCP tools | [`mcp.md`](mcp.md): which tool to call, and when |
| **Every build**, before you say it's done; or checking rebuilt Figma pages | [`finish.md`](finish.md): the self-check, the rendered check and the ledger |

A rule number (rule 1 to rule 5) is a rule in `rules.md`. A quoted section title names that section in whichever file
holds it. Over MCP, each file is at `skill://prism3-build-ui/<file>`.

## Say what you can't build

**If no component or token covers the need, do not build a substitute. Leave it out and name it in
your report.**

A Prism3 component exists only when the component catalog
(`packages/engine/out/components/components.ai.json`) has an entry with its `id`. A name that appears only in another entry's `planned` list (under `composition`) is not
built yet: it has no spec, no states, no keyboard behavior and no contrast contract. A substitute
assembled from other components, a native element or hand-styled markup ships behavior nobody
designed or verified, and it reads as part of the system when it isn't. A token is the same: when no
role fits, don't invent one (rule 1) and don't bind a primitive (rule 2). A plain layout or surface
built from tokens is covered by "or token covers the need" and is fine; a substitute for a missing
component is not.

**In code, a component with a catalog entry is built from its spec.** No Prism3 component ships as
code yet (#3408), so in code each component you place is the stack's equivalent, such as a shadcn/ui
`Button`, restyled to that component's spec and recorded as a stand-in for it. That builds the
component; it is not a substitute. The rule above is about a need with no catalog entry: a stand-in
always names a Prism3 component with a spec, and a name in a `planned` list has none, so it is still
left out and named. `prism3-build-screens` gives the steps under "Compose", and adds a **Stand-ins**
heading to the ledger.

A component's token bindings are in its contract, not in the catalog. Get them resolved for your
brand with `npx tsx packages/engine/cli.ts <brief> --out <dir> --component-specs`, which writes
`<brand>.component-contracts.json`, or with the MCP tool `export_theme`, adding `componentSpecs` to
`include`. The committed `<id>.md` pages beside the catalog are drawn at the default brand settings,
and a brand's settings change bindings: with `controlShape: pill` a Button binds `radius.capsule`,
not `radius.md`, and with `fieldStyle: underline` a field draws one line with no side padding.

When the brief asks for something the system doesn't have:

1. **Leave it out.** Don't approximate it with other components, a native control or custom markup.
2. **Name it in your report** as something you could not build: what was asked, that Prism3 has no
   component or token for it, and what you left out. A substitute you disclose is still a
   substitute; the report doesn't make it acceptable.
3. **Build everything else as asked.** One gap doesn't stop the rest of the work.

**A worked negative: a split-button.** The brief asks for a Save button with a menu of save options: save as
draft, save and close. The component catalog has `button`; `split-button` appears only in its `planned` list.
Tempting: a button joined to an arrow that opens a positioned list of `div`s on click, styled with
`background.primary` and a shadow. Wrong: it has no menu role, no arrow-key movement, no Escape dismissal and no
measured contrast, so it fails every keyboard and screen reader user. Build the Save button with its label, leave
the menu out, and write in the report: "Not built: the save options menu on the Save button. Prism3 has no split
button component yet (it is planned), so I left it out rather than build a substitute."

## The four layers (reach for the right one)

A Prism3 tree has layers, and you consume them from the top:

1. **Type composites + weight roles** (`type.*`, `core.font.weight-role.*`) — the typography you apply.
2. **Semantic color + geometry roles** (`color.*`, `space.*`, `radius.*`, `size.*`, `border-width.*`, `focus.*`) — **this is your layer.** Everything a component needs has a role here.
3. **Metadata sidecar** (`<brand>.ai.json`) — one entry per token: `when_to_use` / `avoid_when` / `contrast_with` / `mode_overrides`, plus `sits_on` (the pages and surfaces an ink or edge is placed on), `carries` (the main inks placed on a page or surface, not every one), `tracks` (companion roles — no contrast implied) and `usage_limit` (an ink for large text, icons and non-essential text only). Read it when a name isn't self-evident.
4. **Primitives** (`core.palette.*`, `core.dimension.*`, `core.font.size/weight.*`) — **private.** The engine marks these `consume: "Private primitive — reference a color.* semantic token that aliases this, not the raw step."` Do not bind to them (see the one exception in rule 2).
