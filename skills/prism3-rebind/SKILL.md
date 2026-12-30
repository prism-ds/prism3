---
name: prism3-rebind
description: >-
  Rebind an existing Figma design file onto Prism3: replace a legacy library's
  variables, styles and components with Prism3's, screen by screen, without
  losing what the designers built. Covers Prism3 materialized in the file and
  Prism3 consumed as a published team library. Teaches the never-detach rule,
  the read-only mapping pass that comes first, how to protect a backup you must
  not change, the Figma plugin-API traps that silently break a rebind, the
  mapping traps, the rogue-binding audit, and how to sort every remaining
  difference into a Prism3 improvement, a Prism3 gap to file, or a brand-only
  item, and how to audit and repair a rebuild someone else made. For an agent working in a brand's Figma file through a plugin or a
  desktop bridge that runs plugin code, with Prism3 either materialized in that
  file or published as a team library the file can enable.
when_to_use: >-
  When asked to move an existing product's screens onto Prism3 in Figma
  (rebind, rebuild, migrate, "swap to our components"), or to audit how far a
  file still depends on a legacy library. Not for authoring a brand (use
  prism3-theme), not for building UI in code (prism3-build-ui), and not for
  authoring a new component definition (prism3-build-component).
---

# prism3-rebind — moving an existing Figma file onto Prism3

You are working in someone else's design file. Prism3's variables, text styles and components are
either already in it (the plugin materialized them) or published as a team library the file consumes
(section 8); the screens still point at a legacy library. Your job is to
make the screens use Prism3, and to report, precisely, everywhere Prism3 can't yet match the design.
**The report is the deliverable as much as the rebinding is.** A rebind that hides its gaps teaches the
team nothing.

## What to read, and when

The sections keep their numbers across the files: "section 8" means section 8, whichever file holds it. Read the files
marked **every rebind** in order, each when you reach it, and each other one when its row is your task. Don't work from
memory of a file you haven't opened.

| Your task | Read |
|---|---|
| **Every rebind**, before the first write | [`before-you-write.md`](before-you-write.md): section 2, the mapping pass, the snap question and the component manifest |
| **Every rebind**, screen by screen | [`screens.md`](screens.md): section 3, writing, swapping, spacing and local components |
| **Every rebind**, before any script and whenever a write goes wrong | [`traps.md`](traps.md): sections 4 and 5, the plugin API and the mapping |
| **Every rebind**, to finish | [`finish.md`](finish.md): sections 6, 7 and 9, sorting the differences, the rogue-binding audit and the hand-back |
| The file uses Prism3 as a published library | [`library.md`](library.md): section 8 |
| A set of rebuilt pages, or a rebuild someone else made | [`rebuilt-pages.md`](rebuilt-pages.md): sections 10 and 11, with [`consistency-audit.js`](consistency-audit.js) |

Over MCP, each file is at `skill://prism3-rebind/<file>`.

## 1. The rule: never detach a Prism3 component to match a design

Recorded as a decision in `docs/46-never-detach.md`. Place the Prism3 component **attached**, and match
the design as closely as its variants, properties, text, slot content and *layout* overrides allow. Do not
detach it, do not restyle its layers (fills, fonts) to look like the design, and do not build a lookalike
frame from bound variables in its place. Then list every visible difference that remains. Each one is a
decision for the owner (section 6), and most become component work.

- **Detaching is only for the legacy library's instances you are replacing.** Before calling
  `detachInstance()`, confirm the main component is remote: `(await n.getMainComponentAsync()).remote`.
  When Prism3 is a published library its instances are remote too, so `remote` alone is not enough:
  confirm the main component's `key` is not one of Prism3's (section 8). Run the guard only on a
  top-level legacy instance, never on a node inside a Prism3 instance: for a nested instance,
  `detachInstance()` also detaches every ancestor that is an instance, so it would detach the Prism3
  component around it.
- **No spec overrides on a library instance.** Its padding, height, radius and spacing stay as the component
  defines them. An instance takes its exposed properties (variants, booleans, text, instance swaps) and its
  content. An overridden spec reads as a hand edit when the component is updated, and whoever copies the screen
  inherits the drift. To change the rhythm, change the layout around the instance (section 3, "Spacing").
- **A sizing override that keeps the instance attached is fine, and gets recorded.** For example, setting a
  nested part to FILL so a field stretches to its column. Record it as an override and as a gap: if every
  placement needs it, the component should do it.
- **A library instance keeps its component's name.** Never rename one to describe its role. The one exception:
  inside a component main, when two or more **exposed** nested instances share a component, name each
  `<component> / <role>` (`link / order number`, `link / store`), because the properties panel labels exposed
  instances by layer name. Instances on screens always keep the plain name.
- **Where Prism3 has no component** (a header, a footer, a product card, a carousel), rebuild with
  plain frames bound to Prism3 variables. Check the file's Prism3 components before deciding one is
  missing: the set grows, and tabs, accordions, lists, dividers and segmented controls now ship. The rule doesn't apply to pieces Prism3 doesn't have. Log the
  missing component, and use Prism3 atoms inside it (`icon-button`, `flush-icon-button`, `button`,
  `link`, text styles) wherever they fit.
- **The library gets a component only when a screen needs it.** Before you build one in the file that holds the
  library, name the screen in this rebind that needs it. That Prism3 has a component the library hasn't built
  is not a reason to build it: ask the owner to have it built for that screen. Components no screen uses
  confuse the people who work from the library.
- **Name each layer you build by hand because no component fits with the prefix `GAP / `**, then what it
  stands for: "GAP / Promo tile", "GAP / Site footer". The name travels with the layer, so a hand-built
  stand-in is never later read as a Prism3 component, and the audit counts it by name (section 7).
