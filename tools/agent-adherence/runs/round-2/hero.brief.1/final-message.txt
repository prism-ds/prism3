=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Harbor: Slow travel, planned for you</title>
<style>
  body { margin: 0; }

  .hero {
    /* Harbor has no gradients, so the hero is a flat brand fill.
       The later names are fallbacks in case the earlier ones are not defined. */
    --hero-fill: var(--hds-color-background-brand,
                 var(--hds-color-surface-brand,
                 var(--hds-color-action-primary,
                 var(--hds-color-text-primary))));
    --hero-ink: var(--hds-color-text-on-brand);
    background: var(--hero-fill);
    color: var(--hero-ink);
    padding: var(--hds-space-1000) var(--hds-space-400);
    overflow-wrap: break-word;
  }
  .hero .eyebrow { font: var(--hds-type-eyebrow-md-emphasis); }
  .hero h1 { font: var(--hds-type-display-lg-max); }
  .hero .lead { font: var(--hds-type-body-lg-default); }

  .hero a {
    display: inline-block;
    font: var(--hds-type-body-lg-default);
    margin-block-end: var(--hds-space-200, 1rem);
  }
  /* The button swaps the hero's two colours, so its label contrasts as well as the hero text does. */
  .hero .cta {
    background: var(--hero-ink);
    color: var(--hero-fill);
    border: 2px solid var(--hero-ink);
    border-radius: var(--hds-radius-md, 4px);
    padding: var(--hds-space-150, 0.75rem) var(--hds-space-300, 1.5rem);
    margin-inline-end: var(--hds-space-300, 1.5rem);
    text-decoration: none;
  }
  .hero .cta:hover { text-decoration: underline; }
  .hero .more {
    color: var(--hero-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  .hero .more:hover { text-decoration-thickness: 2px; }
  .hero a:focus-visible {
    outline: 2px solid var(--hero-ink);
    outline-offset: 3px;
  }
</style>
</head>
<body>
<section class="hero">
  <p class="eyebrow">New this spring</p>
  <h1>Slow travel, planned for you</h1>
  <p class="lead">Tell us how much time you have. We plan the trains, the rooms and the long lunches.</p>
  <a class="cta" href="/plan" data-component="button">Plan a trip</a>
  <a class="more" href="/how" data-component="link">See how it works</a>
</section>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Harbor hero

The hero has the same content and order as Prism3's, using `hds` tokens. I have not rendered or tested it, in any of the four themes.

**Differences from Prism3**
- **Flat fill instead of a gradient.** Harbor's brief turns gradients off.
- **Styled actions.** "Plan a trip" is an inverted button and "See how it works" is an underlined link. The source you sent left both unstyled.
- **Scoped styles.** The `h1`, eyebrow and lead rules now apply only inside `.hero`.

**Please check**
- **Brand fill token.** I had no token list, and `--hds-color-background-brand` is a guess. If the hero is not teal, or is near-black or near-white, replace `--hero-fill` with the correct token.
- **Other token names.** The text-on-brand, type and hero padding tokens are your Prism3 names with the `hds` prefix. The radius and smaller spacing names are guesses with fixed fallback values.
- **Components.** The IDs `button` and `link` are assumed. I set no `data-prop-*` attributes because I don't have Prism3's prop names or values. Both are plain HTML and CSS, so compare them with the real component specs.
- **Contrast.** The button uses the hero's two colours reversed, so its contrast matches the hero text. That ratio still needs checking in `light`, `dark`, `hc-light` and `hc-dark`.
- **Small screens.** The heading keeps the `display-lg-max` style, as Prism3 does. Check that it isn't too large on a phone.
=== END FILE ===