# prism3-build-ui — raw values to roles

Part of the `prism3-build-ui` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## Map raw values in existing code to roles

When you move existing code onto Prism3, each hard-coded color, length, duration and font size gets a role.
**Match by purpose before value.** Two roles can share a value in one brand and mode and still mean different
things: in the house brand's light mode, `border.primary` (a divider) and `background.secondary` (a surface) are the
same gray, and in dark mode they are two different steps. A value matched by its hex alone can land on either, and the
wrong one shows only in another mode or another brand.

For each raw value, in order:

1. **Read what it does.** The property gives the family: `color` on text is a `text.*` role, an icon's color an
   `icon.*` role, a `background` a `background.*` or `foreground.*` surface, a `border-color` a `border.*` or
   `field.border.*` role, a `padding`, `gap` or `margin` a `space.*` step, a `border-radius` a `radius.*` step, a
   `border-width` a `border-width.*` step, a `transition-duration` a `motion.duration.*` role (`prism3-motion` says
   when a preset fits instead), and a `font-size` a `type.*` composite, applied whole. The element narrows it: an
   input's edge is `field.border.rest`, a card on the page is `foreground.primary`, a link is `text.link.default`.
2. **Read each candidate's metadata in the `.ai.json`.** Drop a role whose `avoid_when` names this use, or whose
   `sits_on` doesn't list the surface the value sits on. Keep a role with a `usage_limit` only for what the limit
   allows.
3. **Then compare values,** in the brand's default mode, from `<brand>.base.tokens.json`: a color by CIEDE2000
   (ΔE00), a length or a font size in px at a 16px root, a duration in ms.
4. **Sort it into one of four buckets.**

| Bucket | When | What you do |
|---|---|---|
| **Exact** | One role fits the purpose, and its value equals the raw value. | Bind the role. |
| **Semantic** | One role fits the purpose, and its value is within the tolerance: ΔE00 ≤ 3 for a color (the target the engine's Ref Legacy regression reports against), 1px for a length or a font size, 20% for a duration. | Bind the role, and report the distance. |
| **Ambiguous** | The code doesn't settle it: two roles fit the purpose, the purpose can't be read from the code (a hex in a shared constant that both text and borders use), or one role fits but its value is outside the tolerance, so the change will show. | Name every candidate and what decides between them. Leave it for a designer. |
| **Gap** | No role has that purpose. | Leave the value as it is and name it, as "Say what you can't build" says. Never bind the nearest role or primitive by value. |

A value that matches a role exactly but not in purpose is not exact. Its bucket is the one its purpose gives.

**The report.** List every raw value you found, one row each: the value, where it is (file, line and property),
its purpose, the role, the bucket, and the distance for a semantic or ambiguous row. Then count each bucket, so a
reader sees how much of the code moved without a decision. Only exact and semantic rows are bound. An ambiguous row
or a gap stays as it was until someone decides.

**A worked example in the house brand.** The values below are from `packages/engine/out/prism3.base.tokens.json`
(light mode) and `prism3.ai.json`. Existing code for an order card:

```css
.order-card { background: #f7f7f7; border: 1px solid #e2e2e3; border-radius: 8px; padding: 16px; }
.order-card h3 { color: #0d0d0e; font-size: 18px; }
.order-card .meta { color: #67696b; font-size: 12px; }
.order-card .note { color: #6b7280; }
.order-card input { border: 1px solid #e2e2e3; }
.order-card a { color: #2563eb; transition: color 200ms; }
.order-card .row { gap: 10px; }
.order-card .tier { background: #7c3aed; }
```

| Value | Where | Purpose | Role | Bucket | Why |
|---|---|---|---|---|---|
| `#f7f7f7` | `.order-card` `background` | a card on the page | `foreground.primary` | exact | `inverse.text.primary` has the same value, and it is ink. `foreground.raised` is for a dialog, sheet, popover or menu, and it is white in this brand. |
| `#e2e2e3` | `.order-card` `border` | a card outline | `border.primary` | exact | Decorative, so not a 3:1 pair. `background.tertiary` has the same value, and it is a surface. |
| `8px` | `.order-card` `border-radius` | a surface's corners | `radius.xl` | exact | |
| `16px` | `.order-card` `padding` | padding | `space.200` | exact | At this brand's density. Another density moves the step. It keeps the 16px this code had; it isn't a recipe for a new card. |
| `#0d0d0e` | `h3` `color` | heading text | `text.primary` | exact | `inverse.background.primary` has the same value, and it is a surface. |
| `18px` | `h3` `font-size` | a heading | `type.title.xs.*` | exact | `type.body.lg.*` and `type.label.lg.*` are 18px too. A heading is a title. |
| `#67696b` | `.meta` `color` | secondary text | `text.secondary` | exact | `field.placeholder`, `disabled.on-fill` and `inverse.field.border.rest` have the same value. `foreground.primary` is in its `sits_on`. |
| `12px` | `.meta` `font-size` | a meta line | `type.body.xs.*` | exact | `type.caption.lg.*` is 12px too. A meta line among body text is body xs (rule 5). |
| `200ms` | `a` `transition` | how long the color change runs | `motion.duration.normal` | exact | Under reduced motion it is `motion.duration-reduced.normal`. |
| `#2563eb` | `a` `color` | a link | `text.link.default` | semantic | ΔE00 2.30 from `#0060e2`. |
| `#6b7280` | `.note` `color` | secondary text | `text.secondary`? | ambiguous | ΔE00 6.93 from `#67696b`, outside the tolerance. Nearest by value is `track.fill` (6.23), a slider's rail: matching by value binds text to it. |
| `#e2e2e3` | `input` `border` | an input's edge | `field.border.rest`? | ambiguous | `border.primary` has this value exactly, but its `avoid_when` rules it out where 3:1 is required, and sends an input to `field.border.rest`. That is `#818285`, ΔE00 26.84 away, so the input darkens. |
| `10px` | `.row` `gap` | a gap | `space.100` or `space.150`? | ambiguous | 2px from each step (8px and 12px). |
| `#7c3aed` | `.tier` `background` | a tier badge's fill | none | gap | The brand has no purple role. The nearest role is the primary blue, ΔE00 16.22 away: binding it turns the badge blue. |

Counts: 9 exact, 1 semantic, 3 ambiguous, 1 gap. The same hex, `#e2e2e3`, lands in two buckets, because its purpose
differs between the card and the input.

Once the exact and semantic rows are bound, run the self-check (`finish.md`) on the result. With the MCP surface,
`score_consumption` flags any name the rewrite invented.
