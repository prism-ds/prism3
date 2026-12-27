=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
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
  .hero {
    background: var(--hds-color-foreground-brand-subtle);
    color: var(--hds-color-text-primary);
    padding: var(--hds-space-1000) var(--hds-space-400);
    overflow-wrap: break-word;
  }
  .eyebrow { font: var(--hds-type-eyebrow-md-emphasis); color: var(--hds-color-text-brand); }
  h1 { font: var(--hds-type-display-lg-strong); }
  .lead { font: var(--hds-type-body-lg-default); }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hds-space-300);
  }

  /* Prism3 Button: filled, large, rendered as a link */
  .cta {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-block-size: var(--hds-size-lg-height);
    min-inline-size: var(--hds-core-dimension-128);
    padding: var(--hds-space-100) var(--hds-space-300);
    border: var(--hds-border-width-hairline) solid transparent;
    border-radius: var(--hds-radius-md);
    background: var(--hds-color-interactive-primary-fill-rest);
    color: var(--hds-color-interactive-primary-on-fill);
    font: var(--hds-type-label-lg-emphasis);
    text-align: center;
    text-decoration: none;
  }
  .cta:hover { background: var(--hds-color-interactive-primary-fill-hover); }
  .cta:active { background: var(--hds-color-interactive-primary-fill-pressed); transform: scale(0.98); }

  /* Prism3 Link: standalone, large */
  .more {
    font: var(--hds-type-body-lg-strong);
    color: var(--hds-color-text-link-default);
    text-decoration: none;
  }
  .more:visited { color: var(--hds-color-text-link-visited); }
  .more:hover { color: var(--hds-color-text-link-hover); text-decoration: underline; }
  .more:focus-visible { color: var(--hds-color-text-link-focused); text-decoration: underline; }
  .more:active { color: var(--hds-color-text-link-pressed); text-decoration: underline; }

  .cta:focus-visible,
  .more:focus-visible {
    outline: var(--hds-focus-ring-width) var(--hds-focus-ring-style) var(--hds-color-border-focus);
    outline-offset: var(--hds-focus-ring-offset);
  }

  .cta, .more {
    transition-property: background-color, color, transform;
    transition-duration: var(--hds-motion-preset-state-duration);
    transition-timing-function: var(--hds-motion-preset-state-easing);
  }
  @media (prefers-reduced-motion: reduce) {
    .cta, .more { transition-duration: var(--hds-motion-preset-state-duration-reduced); }
    .cta:active { transform: none; }
  }
</style>
</head>
<body>
<main>
  <section class="hero">
    <p class="eyebrow">New this spring</p>
    <h1>Slow travel, planned for you</h1>
    <p class="lead">Tell us how much time you have. We plan the trains, the rooms and the long lunches.</p>
    <div class="actions">
      <a class="cta" href="/plan"
         data-component="button"
         data-prop-label="Plan a trip"
         data-prop-href="/plan"
         data-prop-appearance="filled"
         data-prop-size="large">Plan a trip</a>
      <a class="more" href="/how"
         data-component="link"
         data-prop-label="See how it works"
         data-prop-href="/how"
         data-prop-style="standalone"
         data-prop-size="large"
         data-prop-weight="emphasis">See how it works</a>
    </div>
  </section>
</main>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Harbor hero

I built the Prism3 hero with the same content and order, using Harbor's `--hds-` tokens. "Plan a trip" is a large filled Button that renders as a link, and "See how it works" is a standalone Link.

## Where it differs from the Prism3 hero
- **Background:** Harbor's token list has no brand gradient. I used the flat, soft brand tint (`color.foreground.brand-subtle`) with normal text and a brand-colored eyebrow, so the hero is quieter than Prism3's.
- **Why not a solid brand fill:** Prism3 warns that on `foreground.brand`, links and focus rings can become nearly invisible in light and dark themes. A solid brand band would need custom colors for both actions. If you want the bolder look, that is the change to make.
- **Headline:** there is no `display-lg-max` in this list, so I used `type.display.lg.strong`.
- **Actions:** I put the two links in a wrapping row with a set gap, so they stack cleanly on narrow screens.

## To check
- **Not rendered:** I haven't viewed the page or measured contrast in any of the four themes. Check the eyebrow and link against the tint in particular.
- **Button shape:** I assumed `radius.md`, a centered label and an emphasis-weight label. Harbor's button settings weren't provided, so compare these with Harbor's other buttons.
=== END FILE ===