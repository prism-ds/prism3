=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Harbor: Slow travel, planned for you</title>
<style>
  body { margin: 0; }
  .hero { background: var(--hds-gradient-brand); color: var(--hds-color-text-on-brand); padding: var(--hds-space-1000) var(--hds-space-400); }
  .eyebrow { font: var(--hds-type-eyebrow-md-emphasis); }
  h1 { font: var(--hds-type-display-lg-max); overflow-wrap: break-word; }
  .lead { font: var(--hds-type-body-lg-default); }

  /* Actions take the on-brand text color, so they follow the theme with the rest of the hero. */
  .cta, .more {
    display: inline-block;
    margin-block-start: var(--hds-space-400);
    margin-inline-end: var(--hds-space-400);
    font: var(--hds-type-body-lg-default);
    color: inherit;
  }
  .cta {
    padding: 0.5em 1.25em;
    border: 2px solid currentColor;
    border-radius: var(--hds-radius-md, 0.5rem);
    font-weight: 700;
    text-decoration: none;
  }
  .more { padding-block: 0.5em; text-decoration: underline; text-underline-offset: 0.2em; }
  .cta:hover { text-decoration: underline; text-underline-offset: 0.2em; }
  .more:hover { text-decoration-thickness: 2px; }
  .cta:focus-visible, .more:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
</style>
</head>
<body>
<section class="hero">
  <p class="eyebrow">New this spring</p>
  <h1>Slow travel, planned for you</h1>
  <p class="lead">Tell us how much time you have. We plan the trains, the rooms and the long lunches.</p>
  <a class="cta" data-component="button" href="/plan">Plan a trip</a>
  <a class="more" data-component="link" href="/how">See how it works</a>
</section>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
I built the Harbor hero with the same content and layout as Prism3's, using `--hds-` tokens in place of `--pds3-`. I haven't rendered or tested it, because I had no browser or Harbor stylesheet.

**Check these before shipping**
- **Token names:** I assumed Harbor uses the same token paths as your Prism3 hero. If `--hds-gradient-brand` doesn't exist, the background will be transparent and the on-brand text may be invisible.
- **Corner radius:** `--hds-radius-md` is my guess at a name. If it doesn't exist, the button uses `0.5rem`.
- **Component markers:** I marked the two actions as `button` and `link`. I didn't have the component list, so confirm those ids. I set no `data-prop-*` attributes, since I didn't know the prop names or values.
- **Themes:** check all four (`light`, `dark`, `hc-light`, `hc-dark`), especially text contrast across the whole gradient.
- **Narrow screens:** the headline keeps the `display-lg-max` size at every width, as the original does. Check that it isn't too large on a phone.

**Additions to the original**
- **Action styles:** your snippet had none. "Plan a trip" is an outlined button and "See how it works" is an underlined link, both in the on-brand text color, with hover and keyboard focus states. If Harbor has a filled button style for use on brand backgrounds, use that for "Plan a trip".
- **Page setup:** I added the HTML wrapper, removed the default body margin and let long headline words wrap. The page starts in `light`.
=== END FILE ===