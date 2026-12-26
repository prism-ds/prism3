---
name: prism3-theme
description: >-
  Author a Prism3 brand — turn a brand brief into a `design.md` the engine
  compiles into a full, contrast-verified token system. Teaches the input
  contract (pin the brand's exact anchors in OKLCH, let the engine derive
  ramps / modes / contrast), the adjective → lever mapping, and the compile
  loop (run the CLI, read the contract results, fix the input, re-run). The
  authoring counterpart to prism3-build-ui.
# Opts this skill into the COVERAGE check (packages/engine/lint-skills.ts): every top-level BrandInput
# property must appear somewhere below, or be named in `omits:`. Declared rather than inferred, so
# a skill states what it claims to document instead of the gate guessing from prose.
documents: brandInput
# Deliberately out of scope for a BRIEF-authoring skill: per-role overrides and the fine-tuning
# knobs are Studio work done after a theme exists, not things a brand brief states.
omits: overrides, modeAnchors, roleColors, disabledMin, baseMd,
  actionAnchorStep, destructiveAnchorStep, linkStateRungs, accentPalette, interactivePalettes,
  outlineInteraction, outlineHoverFill, outlineWash, neutralEmphasis, strictInteractiveContrast,
  statusSubtleInks
when_to_use: >-
  When creating or refining a Prism3 brand from a brief, brand guidelines, or an
  existing palette — producing the `design.md` that `packages/engine/cli.ts`
  compiles. Also when an extraction (brand-skills / a flat hex palette) needs
  turning into a compiling Prism3 input.
---

# prism3-theme — briefing a brand into a compiling `design.md`

Your job is to write a **`design.md`** — a small brand brief whose frontmatter the
Prism3 engine expands into a complete token system (ramps, semantic roles, four
modes, typography, geometry, shadows, gradients) with every accessibility contrast
contract proven at generation time. You **declare the brand's identity**; the engine
**derives the system**. Do not hand-author scale steps, per-mode values, or contrast
math — that's exactly what the engine owns, and hand-authoring it is how systems drift.

> **The contract:** pin the brand's *anchors* (its exact hero color, any accents, its
> neutral cast) in **OKLCH**, choose **levers** by what the brand *feels* like, then
> **compile and read the results** — the CLI tells you every contract that passed and
> flags every choice worth confirming. Loop until it exits clean.

## What to read, and when

This file holds the minimum brand and the compile loop. The rest is in reference files beside it. Read the one marked
**every brand**, and each other one when its row is your task. Don't work from memory of a file you haven't opened.

| Your task | Read |
|---|---|
| **Every brand**, before you write the brief | [`author.md`](author.md): pin the anchors, choose the neutral, map adjectives to traits |
| The brand asks for something the traits don't set, or you need a lever's name, values or default | [`levers.md`](levers.md): every lever, and exact type sizes |
| Text in Arabic, or a campaign or sub-brand in the same file | [`arabic-and-second-looks.md`](arabic-and-second-looks.md) |
| Your brief is a file facts report, a flat hex palette or a `design.md` from another tool | [`sources.md`](sources.md) |
| Compiling with the MCP, or putting the brand in Figma | [`mcp-and-figma.md`](mcp-and-figma.md) |

Over MCP, each file is at `skill://prism3-theme/<file>`.

## The shape of a `design.md`

YAML frontmatter (the part the engine reads) + a prose body (authoring intent —
latitude for judgment the frontmatter can't encode; the MVP CLI does not parse it, but
write it: it's the brief's rationale and the next author's context).

**Required — the minimum brand:**

```yaml
id: <brand-slug>
primary: { l: 0.50, c: 0.18, h: 285 }   # the hero color, in OKLCH
neutral: { hue: 285, chroma: 0.008 }      # the gray cast (a hint of the brand hue)
```

Set `name` too, the brand's display name as people read it (`name: Aurora`). It is identity, not a
lever, and no token emits from it; unset, a reader that shows the brand by name uses `id` as written.

That alone compiles to a full system on sensible defaults. Every other lever is optional
and **omitting a lever selects its default** — a plain brief is a valid brief (the
"plain-spec guarantee"). Add a lever only when the brand actually calls for it.

## The compile loop (verification — do this, don't guess)

```bash
npx tsx packages/engine/cli.ts <your-design.md> --out <a-scratch-dir>
```

Read the output — it is the contract:

- **`aliases: N/N resolve | mode contracts: M/M pass`** — every reference resolved and
  every per-mode contrast contract held. This is the pass bar.
- **`notes`** — confirmed choices and warnings: `action: the primary palette, by default — actionPalette is not set.`, a pinned
  anchor that fell **out of gamut** (the engine keeps its lightness and hue, lowers
  its chroma until sRGB can show it, and names both chromas), the tinted-surface floor, etc. Read every
  note; each is a decision to confirm or fix.
- **Exit 0** = clean. **Exit 1** = a schema violation, a broken alias, or a **failed
  contrast contract** — the message names it. Fix the *input* and re-run. A failed contrast
  contract almost always comes from the page or floor surfaces: move the tinted `surfaces`
  base back toward its mode's extreme (white in light, black in dark), or `floorStep` nearer
  the page. Don't move the primary's lightness: a
  primary at any lightness compiles clean, because the engine picks the action fill's step for
  contrast. An out-of-gamut anchor means lowering its chroma.

Loop until it exits 0 with all contracts passing. That closing loop **is** the
deliverable — a `design.md` that compiles clean is a brand the engine can carry to every
platform.
