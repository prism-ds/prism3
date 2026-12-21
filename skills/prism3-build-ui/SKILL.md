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
specifics live in the brand's `.ai.json` sidecar. The rules below hold for every Prism3
brand.

> **The one-line contract:** reference **semantic role tokens by their exact name**, let
> **modes** resolve them, and **verify every color pair** against its floor. Do that and
> the output is compliant by construction.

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
3. **Metadata sidecar** (`<brand>.ai.json`) — one entry per token: `when_to_use` / `avoid_when` / `contrast_with` / `mode_overrides`, plus `sits_on` (the grounds an ink is measured on), `carries` (the inks a ground takes), `tracks` (companion roles — no contrast implied) and `usage_limit` (an ink for large text, icons and non-essential text only). Read it when a name isn't self-evident.
4. **Primitives** (`core.palette.*`, `core.dimension.*`, `core.font.size/weight.*`) — **private.** The engine marks these `consume: "Private primitive — reference a color.* semantic token that aliases this, not the raw step."` Do not bind to them (see the one exception below).

## Rules

**1. Names are the API — never invent a token.**
Every token you reference must exist in the tree. If you don't know the name, look it up
(the catalog, the brand's exported files, or the `.ai.json`) — do **not** guess a
plausible-sounding name. Prism3's naming is deliberate and diverges from generic
convention in exactly the places guessing fails (e.g. it's `color.foreground.success-subtle`
for a tinted success surface, not `color.feedback.success.surface`; it's `focus.ring.width`,
not `focus.ring.size`).
**Look a name up before you write it, every time.** Find the role in the catalog, the brand's exported
files or the `.ai.json` first, then write the name you found. A name that merely sounds right is how an
invented token gets in, and nothing in the browser flags it: a custom property that resolves to nothing
makes its declaration quietly stop applying, so the page looks wrong with no error to trace.

**2. Reach for the semantic role, not the primitive.**
Use `color.interactive.primary.fill.rest`, not `core.palette.primary.600`. Use `space.400`, not `core.dimension.16`.
The semantic token aliases the primitive *and* carries the mode behavior and the contract.
Binding a raw primitive throws all of that away and is the #1 source of drift.
*Exception:* `opacity.*`, `shadow.*`, the easing shapes (`motion.easing.*`) and the springs
(`motion.spring.*`) are consumable directly — their semantic layer is thin (the `.ai.json` marks
them `consume: "Consumable …"`). Reach for a shape or a spring only where no motion role fits: the
motion presets (`motion.preset.*`) and roles (`motion.duration.*`, `motion.easing-role.*`) are the
semantic layer; `prism3-motion` says which to bind. A duration step (`motion.duration-ms.*`) is not consumable: bind a `motion.duration.*` role,
or its `motion.duration-reduced.*` twin.
For how things move (which duration, easing role, spring or transition each change takes, and what
reduced motion substitutes), read `prism3-motion`.

**Size is for size, space is for space.** `size.*` holds control heights only
(`size.md.height`, and `size.md.min-height` for the 44px target floor). Every padding and gap
is a `space.*` step, and each component's spec states which one per size: a medium Button is
`space.200` on the label side, `space.150` on the icon side and `space.100` between icon and
label at comfortable density. There is no per-component spacing token and no `size.*` padding.
The brand's density moves every one of those steps one position along the space scale (down at
compact, up at spacious), so read the spec's step and apply the brand's density rather than
copying a comfortable px value.

**A control height is a floor in code.** On a box that holds text, write the `size.*` height as
`min-block-size`, never `height`, so a wrapped label or larger text makes the control taller instead of
clipping. This is Prism3's rule, stricter than WCAG, which asks that no text is lost at 200% (1.4.4) or with
the reader's text spacing (1.4.12) and names no technique. A Figma file may draw the height as fixed.

**Icon names resolve through the brand's icon map.** Component docs name Prism3's icons (`status-warning`, `clear`,
`show`). When the brand's `<brand>.ai.json` has an `icons` block, look each name up in the block's `map` before you
draw it: a name the map holds is drawn as the icon it maps to, and `names` lists the set the brand ships. Read the
block's `coverage` for which icons carry the brand's own art and which still draw Prism3's default (`empty` for the
required names, `optionalEmpty` for the optional ones). A brand with no `icons` block draws every icon under its own
Prism3 name. Use only a name that is in the set (rule 1); what each icon is for is in
`packages/engine/out/components/icon-slots.json`.

**A medium or large flush text button keeps a 44×44 hit area in code.** `inset=flush` drops a text button's
inline padding and its minimum width, so its box is only as wide as its label and the label
lines up with the content edge. At medium and large sizes, the hit area doesn't shrink with
the box: extend it to at least 44×44px with a transparent `::before` inset outward and
centered on the label. Extend it the same way to at least 24×24px at small. Figma has no
hit areas, so the design file shows only the label-width box.

```css
.flush-button { position: relative; --flush-hit: 44px; }
.flush-button.small { --flush-hit: 24px; }
.flush-button::before {
  content: "";
  position: absolute;
  inset: min(0px, (100% - var(--flush-hit)) / 2); /* negative only on an axis under the hit size */
}
```

**Keep a flush button's hit area clear of its neighbors.** The extension reaches past the label by
half of what the label lacks, on each side: (44px − label width) / 2 at medium and large, and
(24px − label width) / 2 at small. Leave at least that much between the label and the next
control, and between two flush buttons the two reaches added together, so a tap never lands on
the wrong control (WCAG 2.5.8). Beside the label, 22px is always enough at medium and large, and
12px at small.

**3. Let modes resolve — don't hardcode a mode's value.**
A color role resolves differently per mode (`light` / `dark` / `hc-light` / `hc-dark`; a brand
may ship fewer, or more, such as `wireframe` or its own custom modes). Bind the **role**; the mode drives the value. Never copy a resolved hex into
your component — that pins one mode and breaks the others. For code, build from
`<brand>.base.tokens.json` plus one `<brand>.<mode>.overlay.tokens.json` per extra mode: a
stock DTCG reader (Style Dictionary 4 and later) resolves that pair with no custom code. The
single `<brand>.tokens.json` keeps its per-mode values under `$extensions`, which a standard
reader ignores, so on its own it builds one mode. The sidecar's `mode_overrides` describes
those values; it is not how they reach your build.

**With shadcn/ui or Tailwind, start from the brand's exported theme.** Every brand exports as a
shadcn/ui theme and a Tailwind v4 theme: from Studio's export, from the CLI with
`npx tsx packages/engine/cli.ts <brief> --out <dir> --shadcn --tailwind`, and from the MCP's
`export_theme` with `shadcn` and `tailwind` in `include`. The install steps, the stock class edits
shadcn/ui needs, dark mode beside the token CSS, and the stock sizes that differ from the spec are in
`apps/studio/README.md`, under "The shadcn/ui theme". The theme maps Prism3's colors, radius and font onto the stack's own names. A
component spec still binds `space.*`, `size.*` and the other roles, so write the token CSS beside it
with `--css` (below), and bind those by name.

**For plain CSS, write the brand's token CSS.** The CLI with
`npx tsx packages/engine/cli.ts <brief> --out <dir> --css`, or the MCP's `export_theme` with `css`
in `include`, writes `css/<id>.css`: every token as a CSS custom property, named by its path under
the brand's root with each dot as a hyphen (`color.text.primary` is `--<root>-color-text-primary`).
The light values sit on `:root` and on `[data-theme="light"]`, each other mode on
`[data-theme="<mode>"]`, and dark also applies under `prefers-color-scheme: dark` when the page sets
no `data-theme`. Under `prefers-reduced-motion`, each duration except `spin` and `sweep` takes its
reduced value. It is the stock Style Dictionary build `@prism3/tokens` ships for Prism3's own brand,
run for yours, so there is no config to write. It needs the repo's dependencies, installed with
`npm ci`.

**4. Honor `avoid_when` — it is the highest-value field.**
The sidecar's `avoid_when` encodes the traps the role's *name* can't. The portable ones
that hold across brands:

- **`border.primary` and `border.secondary` are decorative — not contrast targets.** The engine
  makes both intentionally low-contrast (about 1.4:1 and 2:1 on the page). If you need a border
  that must read as a UI edge (a 3:1 target), use `border.tertiary`, which clears 3:1 on the
  `background.primary`/`secondary`/`tertiary` and `foreground.primary`/`secondary`/`tertiary`
  surfaces, `field.border.rest` for an input, or `border.focus` for focus. A decorative divider is
  *exempt* from the 3:1 contract — don't pair it as one.
- **`*.on-*` ink goes on its paired fill, nothing else.** `interactive.primary.on-fill` sits on
  `interactive.primary.fill.rest`; `text.on-danger` on `foreground.danger`. Plain `text.primary`
  goes on the page surfaces (`background.primary`/`secondary`/`tertiary`,
  `foreground.primary`/`secondary`/`tertiary`); `text.secondary` is measured only on the surfaces
  its `sits_on` lists, by default `background.primary`, `background.secondary` and
  `foreground.primary`, and `background.primary` alone in a brand that sets
  `secondaryTextGround: page`. Neither goes on a solid vivid fill such as `foreground.danger`.
- **The contrast floor is the one text promise.** The secondary, tertiary, status and link inks
  (text and icon) clear their bar on the floor surface, `background.secondary` by default
  (`inverse.background.secondary` on a band), and on every surface nearer the page, unless the
  brand sets `secondaryTextGround: page`, in which case `text.secondary` and `icon.secondary` are
  promised on `background.primary` only, in light and dark. Read each role's `sits_on`. A surface
  deeper than the floor (`background.tertiary`, `foreground.secondary` and `foreground.tertiary`
  by default, and their inverse twins) carries no text promise by design; each ink's `avoid_when`
  names those surfaces for its brand. A brand that needs text there moves the floor
  (`surfaces.<mode>.floorStep`, or `inverseSecondary` on the band), and every floor-gated ink
  re-derives to clear it.
- **A link over a photograph is `inverse.text.primary`, underlined.** No link role is measured
  against a photo, and there is no on-media link color. Set the link in `inverse.text.primary` and
  keep the underline: it is the link cue, because the ink now matches the plain text beside it.
  When the photo is busy, put a media veil (`veil.*`) behind the text. The veil is the same in
  every mode and `inverse.text.primary` flips in dark mode, so pick the veil for each mode and
  check the contrast against the real photo, not the token surface.
- **Disabled inks clear 3:1, not 4.5:1.** WCAG 1.4.3 exempts disabled controls, but Prism3 does not
  use that exemption: `disabled.text` (on `background.secondary`) and `disabled.on-fill` (on
  `disabled.fill`) each carry a 3:1 contract (4.5:1 in the high-contrast modes). Score a disabled
  label as `ui` (3:1), not `text`; it passes. `disabled.fill` itself carries no contract.
- **Tertiary and subtle inks are for large text.** A role with a `usage_limit` (`text.tertiary`,
  and its icon and inverse twins) clears 3:1, not 4.5:1: use it for large text, icons and
  non-essential text only, and its `body_text_alternative` for body-size text. The subtle status
  inks are the same, and exist only in a brand that opts in to them; most brands don't emit them.
- **Subtle tints aren't solid fills.** `foreground.*-subtle` is a low-emphasis tint surface;
  body text on it still needs a real 4.5:1 check (pair the matching `text.*`, not `text.on-*`).

**Beside a destructive action, the routine action is neutral.** On a screen that also has a
destructive action, such as Save beside Delete account, the routine action uses `button-neutral`,
not `button`. The destructive button is then the only filled action that reads as a warning, and
Save can't be mistaken for Delete. This holds for every brand, not only one whose primary is red.
It wins over the `avoid_when` of `button` and `button-neutral`, which send a view's main action to
`button`.

A navigation row that goes to another page is a Nav item (one real link), never a Tab.

**5. Prefer type composites + weight *roles*.**
Apply a `type.*` composite for a text style; reference `core.font.weight-role.emphasis` (the
role), not the numeric `700`. A brand can re-map its weights and every consumer reflows —
but only if you referenced the role.

**`type.body.xs.*` and `type.caption.lg.*` are both 12px; pick by use, not size.** Body xs is
secondary text and metadata set among body text: a timestamp, a count, a meta line under an
item. It keeps body's line height, so it sits on the body rhythm. Never use it for running
text; that starts at `type.body.sm.*`. Caption lg is small print that stands on its own (an
image caption, helper text, a footnote) at caption's tighter line height.

**Strikethrough is a modifier, not a style.** Prism3 has no strikethrough text style, so don't
look for one or invent one (rule 1). A struck run, such as a was-price beside a sale price, uses
the same `type.*` composite as the text around it, with `text-decoration-line: line-through` on
top. In Figma that's a strikethrough override on the applied style, which the dev specs show as
"Text decoration: Strikethrough". The line alone says nothing to a screen reader, and most don't
announce `<del>` or `<s>`, so put the meaning in visually hidden text:

```html
<del><span class="visually-hidden">Original price: </span>$69.99</del>
<ins><span class="visually-hidden">Sale price: </span>$55.99</ins>
```

Translate the hidden words with the rest of the page. Struck text is still content, so it still
needs 4.5:1 against its surface.

**A field's label sits one body step below its input.** Text field, select and textarea share
one `size`: `small` is a 12px label over a 14px input, `medium` (the default) 14 over 16, and
`large` 16 over 18. The message below stays `type.caption.md.default` at every size (11px in the
house brand). `small` is for fine pointers only: under `@media (pointer: coarse)`, set the small
input's font size to 16px, because iOS Safari zooms the page when it focuses an input under
16px. Don't stop the zoom with `maximum-scale=1`: that blocks pinch zoom too.

## Never do: habits that make UI look machine-made

Each of these passes a contrast check and still makes the result look generated rather than
designed. Each one adds a mark the system gives no meaning to. Don't do it; use the Prism3 part
or role in the third column instead.

| Never | Why it fails | Use instead |
|---|---|---|
| **A thick border on one side of a card** to make it stand out | No Prism3 part draws a one-sided stripe, so it looks like a status with no status behind it, and color is its only signal. | For a status, a Banner: the tone's subtle fill, a full 1px edge in `border.success` (or the tone's own border role) and a glyph shape per tone. For an important card, put the emphasis in the content: a `type.title.*` heading or an action. |
| **Dashed or dotted lines** as decoration | Prism3 draws every rule solid; even the focus ring is solid (`focus.ring.style`), because a dashed line breaks up at small sizes. A dash reads as a state, such as a drop target or an empty slot, so a decorative one signals something that isn't there. | Space first: a `space.*` step between groups. When space alone leaves the grouping unclear, a Divider: a solid 1px rule in `border.secondary`, or `border.primary` when it's subtle. |
| **A label on everything**: an eyebrow over every heading, a caption under every value, a badge on every row | When every item is labeled, none stands out, and each label is one more string a screen reader reads aloud. | Let the heading and the layout do the grouping. Use `type.eyebrow.*` once per section at most, and a Badge only for a status the user needs. A form field keeps its field label: that one is required. |
| **A gradient nobody asked for** | A brand's gradient tokens, where it ships any, are for brand and marketing surfaces, and no text promise holds on them: each one's `avoid_when` names the worst ratio measured across it. On a product screen a gradient adds a contrast question with no answer. | A solid surface role: `background.primary`, or `foreground.brand` for a brand moment. Use a gradient only where the brief asks for one, and read its `avoid_when` first. |
| **One radius on every corner** | Prism3 sets the radius per part, and the difference carries meaning: a status Badge is `radius.sm` so it never reads as a Tag, a Tag is `radius.round`, and a Button is `radius.md` at the default settings. One radius everywhere erases that difference. | Take each component's radius from your brand's component contract ("Say what you can't build", above), not from the default-brand pages. For a new surface, use the radius of the nearest Prism3 part. |
| **An icon beside every heading, button and row** | An icon helps when it is faster to read than the word, or when it tells two things apart (each Banner tone has its own glyph shape). Everywhere else it competes with the text, and a decorative icon is hidden from assistive technology, so it adds nothing there. | An Icon only where it carries meaning, at an `icon.size.*` step and in `icon.primary` or `icon.secondary`. An Icon button with an accessible name when the icon is the whole control. |
| **Status color as decoration**: green for good news, a brand fill on a tip | The status roles (`foreground.success`, `text.danger` and the rest) mean a status. Spent on decoration, they stop meaning anything, and the next real error looks like decoration. | The neutral roles (`text.primary`, `background.secondary`) for content that carries no status. A status role only for a status, with a glyph or text beside the color. |
| **Opacity to quiet text**, such as `opacity: 0.6` on a label | Opacity mixes the text with whatever is behind it, so its ratio changes with every surface and every mode, and no contract covers the result. | `text.secondary`, or `text.tertiary` for large text and non-essential text. Each is measured on its `sits_on` surfaces in every mode. |

## The self-check (do this before you finish)

List every **ink-on-surface color pairing** your component renders, each as
`{fg, bg, kind}`:

- `kind: "text"` — body copy → needs **4.5:1**
- `kind: "large-text"` — ≥ 24px or ≥ 18.67px bold → needs **3:1**
- `kind: "ui"` — borders, icons, focus rings, large graphics → needs **3:1**

Resolve `fg` and `bg` **per mode** and confirm the ratio clears the floor **in every mode**.
Only pair colors where a real contrast contract applies — a **decorative** border
(`border.primary`) and pure decoration are exempt; don't score them as if they were text or a
3:1 UI edge. A **disabled** label is not exempt: score it as `ui` (3:1). If a pair fails on the floor surface or nearer the page, you reached for the wrong role — the
system has a role that passes there (that's what the generation-time contracts guarantee). Below
the floor there is no promise: move the content to a shallower surface, or move the brand's floor.
A filled control's hover and pressed label is the other exception. Each `interactive.<intent>.on-fill`
is promised only on `interactive.<intent>.fill.rest` (read its `sits_on`), and by current policy the
hover and pressed fills may fall below 4.5:1 under it. For the `primary` and `destructive` intents
they do, in dark mode on every shipped brand (#1626). Don't score those pairs as failures, and don't
swap the ink.

**A task is not complete until the token check passes.** Run
`npx tsx packages/engine/cli.ts score-consumption <design.md> <folder>` on your source folder
(exit 0 means no invented token), or call `score_consumption` if you have the MCP surface. Fix what it
names and run it again, **at most three token-check passes**. If a name is still flagged after the
third, stop and list it under **Unsure** in the ledger. The reason for requiring it: saying "done"
without running the check is how an invented name reaches the consumer unseen. The reason for the
cap: a name the check can't resolve needs a person's call, and a fourth guess is another invented name.

After the token check, run a companion pass for general web quality against a brand-neutral rule
set, such as Vercel's Web Interface Guidelines
(https://github.com/vercel-labs/web-interface-guidelines). It covers what this skill doesn't: focus,
keyboard, forms and performance. Where the two disagree, Prism3's tokens win on every value (a color,
a size, a radius, a duration), motion and reduced motion follow `prism3-motion`, and the companion
wins on other web behavior. Its brand-specific copywriting rules don't apply.

Then reread the brief against what you built. Each thing it asks for is either built from a Prism3
component and its tokens, or named in your report as not built ("Say what you can't build", above).
Nothing is in between.

**Render it and look before you write the ledger.** The checks above read names and ratios; they
don't see the page. Render the build and look at it in light and dark, at a phone width (390px)
and at a desktop width (1280px), with each dialog, menu or popover both open and closed. Look for
what only a render shows: elements that overlap or clip, text that runs off the screen or makes the
page scroll sideways, a border or icon that disappears in dark mode, and a component that draws
differently from its spec. Fix what is visibly wrong and make the three passes below,
then write the ledger. If you can't render the build (no browser, or no host to run it in), list
each view you didn't see under **Unsure** in the ledger.

**Then look at two more views, both WCAG requirements.** One you couldn't make goes under **Unsure**.

- **Text spacing (1.4.12).** Set line height to at least 1.5, paragraph spacing to at least 2, letter spacing to at
  least 0.12 and word spacing to at least 0.16 times the font size, all at once. No content or functionality is lost:
  no text clips or overlaps, and every control still works.
- **Reflow (1.4.10).** View the page at 320 CSS px wide. The page doesn't scroll sideways, and nothing needs
  scrolling in two directions to read, except a part that needs a two-dimensional layout, such as a data table. A
  one-line row, such as a tab list, may scroll sideways inside itself if each item fits the width. Then set text to
  200%: nothing is lost (1.4.4). Prism3 adds that a one-line row's fallback, such as a tab list that scrolls,
  engages at both.

**Three passes a screenshot can't make.** Make each one on the rendered build. A pass you couldn't
make goes under **Unsure** too.

- **The keyboard path.** Tab through the page: the order follows the reading order, every control
  shows its focus ring, Escape closes each dialog, and focus returns to the control that opened it.
- **Reduced motion.** Turn on `prefers-reduced-motion` and repeat each movement: it becomes a fade,
  and a loop that carries meaning, such as a spinner, still runs, slower, as `prism3-motion` says
  under "Before you finish".
- **Hover.** Hover each interactive element and check that its hover state is the spec's.

## End every build with a ledger

End every build with a short ledger under four headings: **Used**, **Composed**, **Invented** and
**Unsure**. It closes your report, after the self-check and after anything you named as not built. A
reviewer reads it to tell a faithful build from one that filled gaps, without reading the code first.

- **Used:** each Prism3 component you placed, by its catalog `id`, and each token role you bound, by
  name (`text.primary`, `interactive.primary.fill.rest`).
- **Composed:** each piece you built from Prism3 components and token roles because no single component
  is that piece, such as a settings row from `text.primary`, `text.secondary` and a `switch-row`. This is the
  plain layout or surface "Say what you can't build" allows. A substitute for a missing component is not
  composed: leave it out and name it, as that section says.
- **Invented:** anything that is not a Prism3 component or role, with the reason. The rules above leave
  this empty in a faithful build, so each entry here is a departure for the reviewer to decide on.
- **Unsure:** each choice you are not sure of, with what would settle it. A role you picked between two
  candidates goes here, with both names.

Write **none** under a heading that has nothing, so a short ledger reads as complete rather than cut off.

**A worked ledger: a sign-in form.** The brief asks for a card holding an email field, a password field, a
Sign in button and a "Forgot password?" link. The component catalog has no `card`: it appears only in other
components' `planned` lists. So the card is left out and named, and everything else is built from Prism3's own
components and tokens.

The report names the card first, as "Say what you can't build" asks: "Not built: the card around the form. Prism3
has no card component yet (it is planned), so I left it out rather than build a substitute from a surface, a border
and a radius." Then the ledger closes it:

> **Used:** `text-field`, `password-field`, `button` (`appearance="filled"`), `link`; `background.primary`,
> `space.400`.
>
> **Composed:** the sign-in layout: a column of the `text-field`, the `password-field`, the `button` and the `link`,
> `space.400` apart, on the page's `background.primary`. Every piece in it is a Prism3 component, and the column adds
> only the spacing between them.
>
> **Invented:** none.
>
> **Unsure:** the gap between the fields and the button. I used `space.400`; `space.300` also fits the
> brief's mockup. A designer's spacing call settles it.

## Two worked edges (where the raw name isn't enough)

These are the exact cases where "the catalog alone" leaves an agent one step short — the
sidecar's `avoid_when` closes them:

- **A card outline.** Tempting: `border.primary` as a 3:1 UI edge. Wrong — it's decorative
  (can be ~1.4:1 on the page). Either drop it from your 3:1 pairs (it's exempt decoration) or,
  if the edge must *read*, use `border.tertiary` / `border.focus`. `border.secondary` is
  decorative too (~2:1).
- **A disabled button's label.** Tempting: score `disabled.on-fill` on `disabled.fill` as
  `text` (4.5:1). It's held to 3:1 by design — classify it `ui`, which it passes.

Get those two right and you match the engine's own compliance contract.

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
.order-card { background: #f7f7f7; border: 1px solid #e9e9e9; border-radius: 8px; padding: 16px; }
.order-card h3 { color: #0d0d0e; font-size: 18px; }
.order-card .meta { color: #67696b; font-size: 12px; }
.order-card .note { color: #6b7280; }
.order-card input { border: 1px solid #e9e9e9; }
.order-card a { color: #2563eb; transition: color 200ms; }
.order-card .row { gap: 10px; }
.order-card .tier { background: #7c3aed; }
```

| Value | Where | Purpose | Role | Bucket | Why |
|---|---|---|---|---|---|
| `#f7f7f7` | `.order-card` `background` | a card on the page | `foreground.primary` | exact | `foreground.raised` has the same value, but its `when_to_use` is a panel over the scrim; `inverse.text.primary` does too, and it is ink. |
| `#e9e9e9` | `.order-card` `border` | a card outline | `border.primary` | exact | Decorative, so not a 3:1 pair. `background.secondary` has the same value, and it is a surface. |
| `8px` | `.order-card` `border-radius` | a surface's corners | `radius.xl` | exact | |
| `16px` | `.order-card` `padding` | padding | `space.200` | exact | At this brand's density. Another density moves the step. |
| `#0d0d0e` | `h3` `color` | heading text | `text.primary` | exact | `inverse.background.primary` has the same value, and it is a surface. |
| `18px` | `h3` `font-size` | a heading | `type.title.xs.*` | exact | `type.body.lg.*` and `type.label.lg.*` are 18px too. A heading is a title. |
| `#67696b` | `.meta` `color` | secondary text | `text.secondary` | exact | `field.placeholder`, `disabled.on-fill` and `inverse.field.border.rest` have the same value. `foreground.primary` is in its `sits_on`. |
| `12px` | `.meta` `font-size` | a meta line | `type.body.xs.*` | exact | `type.caption.lg.*` is 12px too. A meta line among body text is body xs (rule 5). |
| `200ms` | `a` `transition` | how long the color change runs | `motion.duration.normal` | exact | Under reduced motion it is `motion.duration-reduced.normal`. |
| `#2563eb` | `a` `color` | a link | `text.link.default` | semantic | ΔE00 2.30 from `#0060e2`. |
| `#6b7280` | `.note` `color` | secondary text | `text.secondary`? | ambiguous | ΔE00 6.93 from `#67696b`, outside the tolerance. Nearest by value is `border.tertiary` (6.23), a border: matching by value binds text to it. |
| `#e9e9e9` | `input` `border` | an input's edge | `field.border.rest`? | ambiguous | `border.primary` has this value exactly, but its `avoid_when` rules it out where 3:1 is required, and sends an input to `field.border.rest`. That is `#808284`, ΔE00 28.39 away, so the input darkens. |
| `10px` | `.row` `gap` | a gap | `space.100` or `space.150`? | ambiguous | 2px from each step (8px and 12px). |
| `#7c3aed` | `.tier` `background` | a tier badge's fill | none | gap | The brand has no purple role. The nearest role is the primary blue, ΔE00 16.22 away: binding it turns the badge blue. |

Counts: 9 exact, 1 semantic, 3 ambiguous, 1 gap. The same hex, `#e9e9e9`, lands in two buckets, because its purpose
differs between the card and the input.

Once the exact and semantic rows are bound, run the self-check above on the result. With the MCP surface,
`score_consumption` flags any name the rewrite invented.

## Native (iOS, Android, Compose) is not in the stock promise

Web is whole: a Style Dictionary 4 or later build with stock transforms reads the base and overlay
set and writes CSS, SCSS and JavaScript that carry every type usably, apart from gradients on CSS and
SCSS. For your own brand's CSS, `--css` runs that build for you (rule 3). Native is not
covered yet. A stock build for Swift, Android resource XML or Compose reaches every token, but several
types come out wrong or uncompilable. `packages/tokens/` pins each as a `[GAP]`. Each is stock Style
Dictionary's gap, not a defect in the DTCG, and each is a documented consumer gap: the options for
closing them are tracked on #2426.

- **Sizes.** The stock native transforms multiply every dimension by 16, so `16px` becomes
  `CGFloat(256.00)` or `256.00.dp`. Our literals mix `px` and `rem`, and no stock transform reads the
  unit. Write a transform that does.
- **Font sizes on Android and Compose.** They come out in `dp`, not `sp`, so text ignores the
  user's system font scale. Convert them to `sp`.
- **Durations, font families, stroke styles and cubic beziers.** They are written as bare text
  (`= 80ms`, `= Inter`) that does not compile in Swift or Kotlin. Quote or convert them in your own
  transform.
- **Composites.** Typography, shadow, transition and gradient tokens become `[object Object]`.
  Read them from the JavaScript or JSON output, or write a format that models each one.
- **Android numbers.** `<integer>1.5</integer>` is refused by `aapt2`. Write non-integer
  numbers as `<item type="dimen" format="float">`.

So on native, supply your own size, quoting and composite handling, and take composites from the
JavaScript or JSON output until that is done. The no-custom-code rule stands: the gate admits no
custom transforms, and no reference production config with custom transforms ships for now. Do not
look for one, and do not describe native output as supported or compiled when you hand off work.

## Letter spacing is a multiplier of the font size

`core.font.letter-spacing.*` and `core.font.letter-spacing-role.*` are DTCG `number` tokens (#2434): `-0.04`
means 0.04 of the font size, tighter. No stock transform turns that into a platform unit, so apply it
where you set the text's size:

- **CSS:** `letter-spacing: calc(var(--<root>-core-font-letter-spacing-role-tight) * 1em);`. A bare
  number is not a valid `letter-spacing`.
- **iOS:** multiply by the font's point size and set the result as `kern` (UIKit) or `tracking`
  (SwiftUI).
- **Android:** `android:letterSpacing` already takes em, so set the number as it is.
- **Compose:** `letterSpacing = (-0.04).em`.

A type style (`type.*`) names its letter spacing by role. Apply it from the same type style as the
font size, so the two can't drift apart.

## Checking rebuilt Figma pages for consistency

When you build or rebuild a set of spec pages in Figma, every element bound to Prism3 is not enough:
the same control must be the same component on every page, and each element must keep the same text
style, variant and spacing from page to page and the same desktop-to-mobile pairing. The rebind skill
ships a read-only audit for this (`skills/prism3-rebind/consistency-audit.js`, run through the plugin's
agent link). Its section 10 says when to run it, how to read the findings and how to log the run on
#2886.

## If you have the MCP surface

Call `export_theme` to write the brand's tree (`<brand>.tokens.json`), the base + overlay set
rule 3 builds from, its metadata sidecar (`<brand>.ai.json`) and its Figma files (`figma/`) to a
directory (the host must grant file access), then apply everything above. The names are the
ones `packages/engine/cli.ts --out <dir>` writes. For a handoff to a client team, pass `consumer: true`: it writes
the base + overlay set without the single-file tree, and the sidecar names the base file as its companion.
`theme_brand` returns only the contract results and notes unless you
ask for the tree with `include`, and the tree is too large to read through a tool result.
**List, then get, before you compose.** Call `list_components` for every component's id, name, summary and
status, then `get_component` with the `id` of each one you place. It returns the component's props with their
allowed values and defaults, its parts with the tokens each may bind, when to use it and when not (`whenToUse`,
`avoidWhen`) and its partners. Pass the same `brand` you gave `theme_brand`, and the token names and values come back
resolved for that brand. Build from that answer, not from what a component of the same name usually does elsewhere.
A component `list_components` does not return does not exist yet: leave it out and name it ("Say what you can't
build", above).

When you finish, `score_consumption` runs the self-check above for you: it flags invented
names and raw primitives, and scores each `{fg, bg, kind}` pair in every mode. Give it each
name as your code writes it: a CSS custom property scores as it stands (`--pds3-color-text-primary`,
the brand's own `--<root>-…` prefix, or either inside `var()`), in `refs` and in a pair's `fg` and
`bg` alike, so don't translate it back to a dotted path first. `canonical` gives the token path
each custom property resolved to. For an invented name, `suggestions` gives the nearest real one in
the spelling you wrote, when one is close; check that it is the role you meant, swap it in, and
score again. A name with no suggestion has no close match: look the role up instead. The skill and
the MCP compose: the MCP gives you the *data*, this skill is the *discipline* for using it.
Without the MCP (a committed catalog), the discipline is identical — you read the tree from the
file. From a `design.md` brief, compile it first (`theme_from_brief`, or the CLI), and pass its
`derivedBrandInput` as `score_consumption`'s `brand`.
