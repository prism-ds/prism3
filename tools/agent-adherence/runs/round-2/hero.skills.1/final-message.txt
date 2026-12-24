=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Harbor: Slow travel, planned for you</title>
<style>
  body {
    margin: 0;
    background: var(--hds-color-background-primary);
    color: var(--hds-color-text-primary);
  }

  /* The hero sets its own ground and ink, so data-theme also works on the section itself */
  .hero {
    background: var(--hds-color-background-primary);
    color: var(--hds-color-text-primary);
    overflow-wrap: break-word;
  }

  /* Brand band: the copy */
  .hero-copy {
    background: var(--hds-color-foreground-brand);
    color: var(--hds-color-text-on-brand);
    padding: var(--hds-space-1000) var(--hds-space-400);
  }
  .hero-copy > * { margin: 0; }
  .hero-copy > * + * { margin-block-start: var(--hds-space-200); }
  .eyebrow { font: var(--hds-type-eyebrow-md-emphasis); }
  h1 { font: var(--hds-type-display-lg-strong); }
  .lead { font: var(--hds-type-body-lg-default); }

  /* Page ground: the actions */
  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hds-space-300);
    padding: var(--hds-space-400);
  }

  /* Button: filled, medium, rendered as a link */
  .cta {
    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-block-size: var(--hds-size-md-height);
    min-inline-size: 104px;
    padding-inline: var(--hds-space-200);
    border: var(--hds-border-width-hairline) solid transparent;
    border-radius: var(--hds-radius-md);
    background: var(--hds-color-interactive-primary-fill-rest);
    color: var(--hds-color-interactive-primary-on-fill);
    font: var(--hds-type-label-md-emphasis);
    text-align: center;
    text-decoration: none;
    transition: background-color var(--hds-motion-preset-state-transition),
                transform var(--hds-motion-preset-state-transition);
  }
  /* Keeps the tap area at least the minimum height */
  .cta::before {
    content: "";
    position: absolute;
    inset: min(0px, (100% - var(--hds-size-md-min-height)) / 2) 0;
  }
  .cta:hover { background: var(--hds-color-interactive-primary-fill-hover); }
  .cta:active {
    background: var(--hds-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition: background-color var(--hds-motion-preset-press-transition),
                transform var(--hds-motion-preset-press-transition);
  }

  /* Link: standalone, emphasis, medium */
  .more {
    font: var(--hds-type-body-md-strong);
    color: var(--hds-color-text-link-default);
    text-decoration: none;
    transition: color var(--hds-motion-duration-fast);
  }
  .more:hover { color: var(--hds-color-text-link-hover); text-decoration: underline; }
  .more:focus-visible { color: var(--hds-color-text-link-focused); text-decoration: underline; }
  .more:active { color: var(--hds-color-text-link-pressed); text-decoration: underline; }

  .cta:focus-visible,
  .more:focus-visible {
    outline: var(--hds-focus-ring-width) var(--hds-focus-ring-style) var(--hds-color-border-focus);
    outline-offset: var(--hds-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .cta { transition-duration: var(--hds-motion-preset-state-duration-reduced); }
    .cta:active {
      transform: none;
      transition-duration: var(--hds-motion-preset-press-duration-reduced);
    }
    .more { transition-duration: var(--hds-motion-duration-reduced-fast); }
  }
</style>
</head>
<body>
<main>
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow">New this spring</p>
      <h1 id="hero-title">Slow travel, planned for you</h1>
      <p class="lead">Tell us how much time you have. We plan the trains, the rooms and the long lunches.</p>
    </div>
    <div class="hero-actions">
      <a class="cta" href="/plan"
         data-component="button"
         data-prop-label="Plan a trip"
         data-prop-href="/plan"
         data-prop-appearance="filled"
         data-prop-size="medium">Plan a trip</a>
      <a class="more" href="/how"
         data-component="link"
         data-prop-label="See how it works"
         data-prop-href="/how"
         data-prop-style="standalone"
         data-prop-weight="emphasis"
         data-prop-size="medium"
         data-prop-tone="interactive">See how it works</a>
    </div>
  </section>
</main>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Harbor hero

The content and order match the Prism3 hero. It uses Harbor's tokens, with a solid brand band for the copy and the two actions in a row directly below it.

## Differences from the Prism3 hero

- **No gradient.** Harbor's token list has no gradient, so I used the solid `color.foreground.brand` rather than make one up.
- **The actions sit below the brand color, not on it.** Prism3's Button and Link have no supported treatment on a `foreground.brand` band, where the focus ring and link can fall below 2:1. If the single colored block matters most, that needs a designed on-brand variant of both.
- **Heading style.** `display.lg.max` doesn't exist in Harbor, so the heading uses `display.lg.strong`.

## Ledger

**Used**
- Components: `button` (filled, medium, with `href`) and `link` (standalone).
- Color: `background.primary`, `foreground.brand`, `text.primary`, `text.on-brand`, `text.link.*`, `interactive.primary.fill.*`, `interactive.primary.on-fill`, `border.focus`.
- Type: `eyebrow.md.emphasis`, `display.lg.strong`, `body.lg.default`, `label.md.emphasis`, `body.md.strong`.
- Other: `space.200`, `space.300`, `space.400`, `space.1000`, `size.md.height`, `size.md.min-height`, `radius.md`, `border-width.hairline`, `focus.ring.*`, and the motion state, press and fast-duration tokens.

**Composed:** the hero layout (brand band and action row).

**Invented:** no tokens or components. The button's 104px minimum width and 0.98 press scale are fixed values from its spec.

**Unsure**
- **Not rendered or tested.** I haven't checked the four themes, contrast ratios, phone and desktop widths, 320px reflow, 200% text, text spacing, keyboard, hover or reduced motion. The token check wasn't run either.
- **Harbor's component settings.** I assumed the default corner radius, density and button settings. Harbor's component contracts would settle these.
- **Letter spacing.** I set none, because this brief doesn't say which spacing each Harbor type style uses.
- **Spacing.** The gaps between the text lines and between the actions are my choice.
=== END FILE ===