---
name: prism3-build-screens
description: >-
  Build working screens from a brief with Prism3, in code and on the Figma
  canvas: pick the stack, set up the brand's theme, compose from Prism3's own
  components, render and check every view, and close with a ledger whose
  Stand-ins list is the hardening backlog. A workflow that leans on
  prism3-build-ui for every token rule, prism3-motion for movement and
  prism3-rebind for Figma file mechanics.
when_to_use: >-
  When asked to build a screen, a page or a flow for a Prism3 brand, from a
  prototype toward production, in web code (React with shadcn/ui and Tailwind
  by default) or as instances on the Figma canvas. Not for authoring a brand
  (prism3-theme), not for moving an existing Figma file onto Prism3
  (prism3-rebind), and not for authoring a new component definition
  (prism3-build-component).
---

# prism3-build-screens — from a brief to working screens, in code and in Figma

You have a brief for one or more screens and a Prism3 brand to build them in. This skill is the
order of work: six steps from the brief to a hand-off. It holds no token rules of its own. Every
rule about which token to bind, which surface an ink sits on and how to check contrast is in
`prism3-build-ui`, the rulebook; read it first, and apply it at every step here. How things move
is in `prism3-motion`. How to work in a Figma file through the plugin is in `prism3-rebind`.

**One workflow, two targets.** The same six steps build web code and the Figma canvas. Where a step
differs by target, it says so. Figma Make is a later phase, taken up once the code Stand-ins list
is short; this skill doesn't cover it yet.

## 1. Start

1. **Name the brand and get its brief.** Get the brand's `design.md` brief or its BrandInput. The
   scoring tools need it: `score_consumption` takes the brand to resolve names and score pairs. The
   reference brand has neither: pass `"ref-legacy"` as `brand`, and `score_consumption` and
   `get_component` read its committed tokens. If any other brand has neither, say at the start
   that the build can't be scored, and say it again in the hand-off.
2. **Pick the stack.** Use the stack the brief names. When it names none, use React with shadcn/ui
   and Tailwind, themed with the brand's exported shadcn/ui theme (step 2).
3. **List, then get.** List the components, then get each one you expect to place, as
   `prism3-build-ui` says under "If you have the MCP surface". Without the MCP, read the component
   catalog and each component's page.
4. **Read the brief against each component's `avoidWhen` before you build.** Raise each conflict
   as an owner question, and build only once it is answered. For example, a brief that asks for
   settings switches and a Save button conflicts with `switch-row` only when that Save button
   commits these same switches: its `avoidWhen` says a change committed by a Save or Submit button
   takes a checkbox row. A Save button that commits other fields, beside switches that apply as
   soon as they are flipped, is no conflict: keep `switch-row`. A conflict found after the build
   costs a rebuild. One conflict is already decided: until #4604 lands, the rule in step 3 that the
   routine action is neutral beside a destructive one wins over the `avoidWhen` of `button` and
   `button-neutral`, so don't raise it.

## Steps 2 and 3. The theme, then the screens

Read each file when you reach its step. Don't work from memory of a file you haven't opened.

| Step | Read |
|---|---|
| **2. Set up the theme** | [`theme.md`](theme.md): the registry item, the class edits, the token CSS, the mode switch and the brand font in code; the variable modes in Figma |
| **3. Compose** | [`compose.md`](compose.md): which component goes where, building a stand-in from its spec, the page shell |

Over MCP, each file is at `skill://prism3-build-screens/<file>`.

## 4. Render and check

**Render every screen and check it before the ledger.** This is the rendered check and the
companion pass in `prism3-build-ui` ("The self-check"), at fixed sizes and with three more passes:

- **Every view.** Screenshot each screen at 1280px and 390px wide, in light and dark, with each
  dialog, menu or popover both open and closed. At each width, check for horizontal overflow: the
  page must not scroll sideways.
- **Contrast on resolved colors.** Measure each ink against the real surface under it, per mode,
  from the rendered colors, not from the token names. A stand-in's stock class can paint a color
  no token names, and only the render shows it.
- **The keyboard path.** Tab through each screen: the order follows the reading order, every
  control shows its focus ring, Escape closes each dialog, and focus returns to the control that
  opened it.
- **Reduced motion.** Turn on `prefers-reduced-motion` and repeat the moving parts: each movement
  becomes a fade, and a loop that carries meaning, such as a spinner, still runs, slower, as
  `prism3-motion` says under "Before you finish".
- **Hover.** Hover each interactive element and check that its hover state is the spec's.

Fix what is wrong, then render again. In Figma, check the light and dark modes on each frame, and
run the consistency audit (`prism3-rebind`, section 10) on a set of screens. Each view you could
not render goes under **Unsure** in the ledger.

## 5. Ledger

**End with the ledger from `prism3-build-ui`, plus a fifth heading: Stand-ins.** The four headings
**Used**, **Composed**, **Invented** and **Unsure** mean what that skill says. **Stand-ins** lists
each stack component you placed in place of a Prism3 one: the stack component, the Prism3 `id` it
stands in for, and what is still off spec. Write **none** when there are none.

The Stand-ins list is the hardening backlog. Each entry is a Prism3 code component someone needs,
and the gap between the stock component and the spec is the work.

> **Stand-ins:** shadcn `Button` for `button-neutral` (restyled to the spec's height and padding;
> matches). shadcn `Switch` for `switch-control` (restyled to the spec's track and thumb; no thumb
> glyph yet). shadcn `Dialog` for `dialog` (stock motion removed; matches).

## 6. Hand off

Hand back, in this order:

1. **The screenshots**, one per view rendered in step 4, named by screen, width and mode.
2. **What you didn't build**, each with the reason, as `prism3-build-ui` says.
3. **The owner questions still open**, including each `avoidWhen` conflict from step 1.
4. **The ledger**, with Stand-ins.

In Figma, add the end-of-job note from `prism3-rebind`, section 9: the instances you placed, the
`GAP / ` layers you built by hand, and the components worth suggesting.
