# prism3-build-ui — the self-check and the ledger

Part of the `prism3-build-ui` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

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
On the page, `interactive.<intent>.on-fill` clears 4.5:1 on the hover and pressed fills as well as on
`interactive.<intent>.fill.rest` (#5792), so score those pairs like any other. The other exception
is a filled control on the inverse band: by current policy its hover and pressed labels may fall below
4.5:1. Don't score those pairs as failures, and don't swap the ink.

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
component and its tokens, or named in your report as not built ("Say what you can't build").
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
  name (`text.primary`, `interactive.primary.fill.rest`). Add each size you wrote as a number because a component states it
  and no token holds it, with that component's `id` (`rules.md`, rule 2).
- **Composed:** each piece you built from Prism3 components and token roles because no single component
  is that piece, such as a settings row from `text.primary`, `text.secondary` and a `switch-row`. This is the
  plain layout or surface "Say what you can't build" allows. A substitute for a missing component is not
  composed: leave it out and name it, as that section says.
- **Invented:** anything that is not a Prism3 component or role, with the reason. The rules above leave
  this empty in a faithful build, so each entry here is a departure for the reviewer to decide on.
- **Unsure:** each choice you are not sure of, with what would settle it. A role you picked between two
  candidates goes here, with both names.

Write **none** under a heading that has nothing, so a short ledger reads as complete rather than cut off.

**A worked ledger: a sign-in form, in code.** The brief asks for a card holding an email field, a password field, a
Sign in button and a "Forgot password?" link. The component catalog has no `card`: it appears only in other
components' `planned` lists. So the card is left out and named, and everything else is built from Prism3's own
components and tokens.

On the Figma canvas the card isn't left out: it is a frame you build by hand and name "GAP / Card", and the ledger
counts it (`prism3-build-screens`, "Compose").

In code, the report names the card first, as "Say what you can't build" asks: "Not built: the card around the form. Prism3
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

## Checking rebuilt Figma pages for consistency

When you build or rebuild a set of spec pages in Figma, every element bound to Prism3 is not enough:
the same control must be the same component on every page, and each element must keep the same text
style, variant and spacing from page to page and the same desktop-to-mobile pairing. The rebind skill
ships a read-only audit for this (`skills/prism3-rebind/consistency-audit.js`, run through the plugin's
agent link). Its section 10 says when to run it, how to read the findings and how to log the run on
#2886.
