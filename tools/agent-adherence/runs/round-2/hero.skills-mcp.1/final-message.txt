=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Slow travel, planned for you</title>
<style>
  body {
    margin: 0;
    background: var(--hds-color-background-primary);
  }

  .hero {
    background: var(--hds-color-background-primary);
    color: var(--hds-color-text-primary);
    padding: var(--hds-space-1000) var(--hds-space-400);
  }
  .eyebrow {
    font: var(--hds-type-eyebrow-md-emphasis);
    letter-spacing: calc(var(--hds-core-font-letter-spacing-role-wider) * 1em);
    text-transform: uppercase;
    color: var(--hds-color-text-brand);
  }
  h1 {
    font: var(--hds-type-display-lg-strong);
    letter-spacing: calc(var(--hds-core-font-letter-spacing-role-tight) * 1em);
    overflow-wrap: break-word;
  }
  .lead { font: var(--hds-type-body-lg-default); }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hds-space-300);
  }

  /* Button: filled, large */
  .cta {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--hds-size-lg-height);
    min-width: 128px;
    padding: var(--hds-space-100) var(--hds-space-300);
    border: var(--hds-border-width-hairline) solid var(--hds-color-border-transparent);
    border-radius: var(--hds-radius-md);
    background: var(--hds-color-interactive-primary-fill-rest);
    color: var(--hds-color-interactive-primary-on-fill);
    font: var(--hds-type-label-lg-emphasis);
    text-align: center;
    text-decoration: none;
    transition:
      background-color var(--hds-motion-preset-state-duration) var(--hds-motion-preset-state-easing),
      transform var(--hds-motion-preset-state-duration) var(--hds-motion-preset-state-easing);
  }
  .cta:hover { background: var(--hds-color-interactive-primary-fill-hover); }
  .cta:active {
    background: var(--hds-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition-duration: var(--hds-motion-preset-press-duration);
    transition-timing-function: var(--hds-motion-preset-press-easing);
  }

  /* Link: standalone, large */
  .more {
    display: inline-block;
    color: var(--hds-color-text-link-default);
    font: var(--hds-type-body-lg-strong);
    text-decoration: none;
    transition: color var(--hds-motion-duration-fast) var(--hds-motion-easing-role-default);
  }
  .more:hover,
  .more:focus-visible,
  .more:active {
    font: var(--hds-type-body-lg-strong-link);
    text-decoration: underline;
  }
  .more:focus-visible { color: var(--hds-color-text-link-focused); }
  .more:hover { color: var(--hds-color-text-link-hover); }
  .more:active { color: var(--hds-color-text-link-pressed); }

  .cta:focus-visible,
  .more:focus-visible {
    outline: var(--hds-focus-ring-width) var(--hds-focus-ring-style) var(--hds-color-border-focus);
    outline-offset: var(--hds-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .cta { transition: background-color var(--hds-motion-preset-state-duration-reduced) var(--hds-motion-preset-state-easing); }
    .cta:active {
      transform: none;
      transition-duration: var(--hds-motion-preset-press-duration-reduced);
    }
    .more { transition-duration: var(--hds-motion-duration-reduced-fast); }
  }
</style>
</head>
<body>
<section class="hero">
  <p class="eyebrow">New this spring</p>
  <h1>Slow travel, planned for you</h1>
  <p class="lead">Tell us how much time you have. We plan the trains, the rooms and the long lunches.</p>
  <div class="actions">
    <a class="cta" href="/plan"
       data-component="button"
       data-prop-label="Plan a trip"
       data-prop-appearance="filled"
       data-prop-size="large"
       data-prop-href="/plan">Plan a trip</a>
    <a class="more" href="/how"
       data-component="link"
       data-prop-label="See how it works"
       data-prop-href="/how"
       data-prop-style="standalone"
       data-prop-size="large">See how it works</a>
  </div>
</section>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Harbor hero

It has the same content and order as the Prism3 hero, with the same padding and left-aligned layout, built with Harbor's `--hds-` tokens.

## What changed from Prism3

- **No gradient.** Harbor ships none. The hero sits on the page canvas, `color.background.primary`, with teal on the eyebrow, button and link. **It is no longer a colored band, which is the biggest visible difference.**
- **Headline:** Harbor has no `display-lg-max` style, so it uses `type.display.lg.strong`.
- **Actions:** "Plan a trip" is a large filled Button with an `href`, and "See how it works" is a large standalone Link. I added a wrapper so the two space and wrap cleanly.

## If you want a colored band

- **Solid teal (`color.foreground.brand`):** Prism3's Button and Link don't support this background. The focus ring and link can become very hard to see on it.
- **Pale teal (`color.foreground.brand-subtle`):** this is the closer option. In dark mode the button fill measured 2.8:1 against the tint, under the 3:1 target I used. Its white label is a separate pairing, so whether that matters is a design call.

## Checks

The token check found no invented names. All 44 contrast checks (11 pairs in 4 themes) passed.

I had no browser, so I haven't seen the page rendered. Phone and desktop widths, 320px reflow, 200% text, text spacing, keyboard order, hover and reduced motion are all unchecked. The phone headline size relies on Harbor's stylesheet.

## Ledger

**Used:**
- **Components:** `button`, `link`.
- **Color:** `background.primary`, `text.primary`, `text.brand`, `text.link.*` (default, hover, pressed, focused), `interactive.primary.fill.*` (rest, hover, pressed), `interactive.primary.on-fill`, `border.transparent`, `border.focus`.
- **Type:** `eyebrow.md.emphasis`, `display.lg.strong`, `body.lg.default`, `body.lg.strong`, `body.lg.strong-link`, `label.lg.emphasis`.
- **Size and shape:** `space.100`, `300`, `400`, `1000`, `size.lg.height`, `radius.md`, `border-width.hairline`, `focus.ring.*`.
- **Motion:** `motion.preset.state`, `motion.preset.press`, `motion.duration.fast`, `motion.duration-reduced.fast`, `motion.easing-role.default`.
- **Letter spacing:** `core.font.letter-spacing-role.wider` and `tight`.

**Composed:** the hero section and its row of two actions.

**Invented:** no tokens or components. The button's 128px minimum width is the fixed value from its spec.

**Unsure:**
- Page canvas or pale teal band: a designer should decide.
- Large size for the button and link: the original didn't specify one.
- All the rendered checks listed above.
=== END FILE ===