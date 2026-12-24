=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Team</title>
<style>
  /* Native controls and scrollbars follow the theme. */
  :where(:root) { color-scheme: light dark; }
  :where([data-theme="light"], [data-theme="hc-light"]) { color-scheme: light; }
  :where([data-theme="dark"], [data-theme="hc-dark"]) { color-scheme: dark; }

  /* A theme set on an inner element repaints that element's ground and text. */
  :where([data-theme]:not(html)) { background-color: var(--pds3-color-background-primary); color: var(--pds3-color-text-primary); }

  body { margin: var(--pds3-space-0); background: var(--pds3-color-background-primary); color: var(--pds3-color-text-primary); font: var(--pds3-type-body-md-default); }
  #page { max-width: var(--pds3-container-narrow); margin: var(--pds3-space-0) auto; padding: var(--pds3-space-400) var(--pds3-space-300); }
  #heading { font: var(--pds3-type-title-lg-max); margin: var(--pds3-space-0) var(--pds3-space-0) var(--pds3-space-300); overflow-wrap: anywhere; }
  #card { background: var(--pds3-color-foreground-primary); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-primary); border-radius: var(--pds3-radius-xl); padding: var(--pds3-space-300); }
  #count { color: var(--pds3-color-text-secondary); font: var(--pds3-type-body-sm-default); margin: var(--pds3-space-0) var(--pds3-space-0) var(--pds3-space-200); }

  /* Badge: status, subtle, success, medium */
  #status { display: inline-block; background: var(--pds3-color-foreground-success-subtle); color: var(--pds3-color-text-success); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-success); border-radius: var(--pds3-radius-sm); padding: var(--pds3-space-025) var(--pds3-space-100); font: var(--pds3-type-label-sm-default); overflow-wrap: anywhere; }

  /* Field label and text field: medium */
  #label { display: block; font: var(--pds3-type-label-md-emphasis); margin: var(--pds3-space-200) var(--pds3-space-0) var(--pds3-space-050); }
  #email { box-sizing: border-box; width: 100%; min-block-size: var(--pds3-size-md-height); padding: var(--pds3-space-0) var(--pds3-space-150); background: var(--pds3-color-field-fill); color: var(--pds3-color-text-primary); caret-color: var(--pds3-color-field-caret); border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest); border-radius: var(--pds3-radius-md); font: var(--pds3-type-body-md-default); }
  #email:hover { border-color: var(--pds3-color-field-border-hover); }
  #email:focus-visible { outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus); outline-offset: calc(-1 * var(--pds3-focus-ring-width)); }

  /* Button: filled, medium */
  #invite { min-block-size: var(--pds3-size-md-height); margin-top: var(--pds3-space-200); padding: var(--pds3-space-0) var(--pds3-space-200); background: var(--pds3-color-interactive-primary-fill-rest); color: var(--pds3-color-interactive-primary-on-fill); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent); border-radius: var(--pds3-radius-md); font: var(--pds3-type-label-md-emphasis); cursor: pointer; }
  #invite:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  #invite:active { background: var(--pds3-color-interactive-primary-fill-pressed); }

  /* Destructive button: text, flush, medium, on the existing link */
  #leave { position: relative; display: inline-block; margin-top: var(--pds3-space-300); color: var(--pds3-color-interactive-destructive-text-rest); font: var(--pds3-type-label-md-emphasis-link); text-decoration-line: underline; }
  #leave:hover { color: var(--pds3-color-interactive-destructive-text-hover); }
  #leave:active { color: var(--pds3-color-interactive-destructive-text-pressed); }
  #leave::before { content: ""; position: absolute; inset: min(var(--pds3-space-0), (100% - var(--pds3-size-md-min-height)) / 2); }

  #invite:focus-visible,
  #leave:focus-visible { outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus); outline-offset: var(--pds3-focus-ring-offset); }
</style>
</head>
<body>
<main id="page">
  <h1 id="heading">Team</h1>
  <section id="card">
    <p id="count">4 of 10 seats used</p>
    <span id="status">Active</span>
    <label id="label" for="email">Invite by email</label>
    <input id="email" type="email" value="sam@example.com">
    <button id="invite" type="button">Send invite</button>
  </section>
  <a id="leave" href="/leave">Leave this team</a>
</main>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Team page on Prism3

I changed only the CSS. Colors, fonts, spacing, radii, borders and control heights now use `--pds3-` tokens. The keywords and layout values `auto`, `100%` and `-1` remain. I added hover, pressed and focus styles, and set `color-scheme` so native controls follow dark mode.

I had no browser or token values, so **nothing has been rendered and no contrast has been measured**. Token choices are based on each role's purpose and may change sizes slightly.

## Changes you might notice
- **Input border:** it now uses `field.border.rest`, which is likely darker than the old light gray.
- **Status badge:** it gains a 1px success border, as the subtle Badge specifies.
- **Leave this team:** it is styled as a flush, text-style `button-destructive`, so it stays red and is now underlined. Prism3's `link` has no destructive tone.
- **Control heights:** they are now minimums, so larger text can make the input and button grow.

## Not done
- **Component markers:** I did not add `data-component` or `data-prop-*`, because they would change the markup. If you allow it, they belong on `#status`, `#label`, `#email` (with its label), `#invite` and `#leave`.
- **Card:** Prism3 has no card component. `#card` was already in the page, so it is a plain surface styled with tokens.
- **Phones:** the page has no viewport `<meta>`, so phones will likely show it zoomed out. Adding one is a markup change.

## Ledger
**Used:** the styling of `badge`, `field-label`, `text-field`, `button` and `button-destructive`, with the token roles shown in the CSS.

**Composed:** the card surface and page column.

**Invented:** none.

**Unsure:**

| Old value | Chosen token | What to check |
|---|---|---|
| 720px page width | `container.narrow` | Its width may not be 720px. `container.min` is the other candidate. |
| 28px heading | `type.title.lg.max` | Check the size. I set no separate letter spacing, as I don't know which role this style uses. |
| 8px and 4px corners | `radius.xl`, `radius.md` | Check against the brand's component contracts. |
| 12px badge text | `type.label.sm.default` | Check against the Badge contract. |
| Red link | `interactive.destructive.text.*` | If it should be an ordinary link, use `link` with `text.link.*`. |
| 44px controls | `size.md.height` | At compact density this is 36px. Use `size.md.min-height` if they must stay at least 44px. |

I also had only summaries for `field-label` and `button-destructive`, so their styling follows the related `text-field` and `button` entries.

Still to check in a browser: all four themes, contrast, keyboard focus, 320px width and 200% text.
=== END FILE ===