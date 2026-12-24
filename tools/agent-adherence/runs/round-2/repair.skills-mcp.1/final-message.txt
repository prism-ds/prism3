I moved the page onto Prism3. Only the CSS changed. The token and contrast check found no invented names and no contrast failures on the pairs I gave it, across light, dark and both high-contrast modes. I had no browser, so I haven't seen it rendered.

=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Team</title>
<style>
  :root, [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }
  @media (prefers-color-scheme: dark) { :root:not([data-theme]) { color-scheme: dark; } }

  body { margin: 0; background: var(--pds3-color-background-primary); color: var(--pds3-color-text-primary); font: var(--pds3-type-body-md-default); }
  #page { max-width: var(--pds3-container-narrow); margin: 0 auto; padding: var(--pds3-space-400) var(--pds3-space-300); }
  #heading { font: var(--pds3-type-title-lg-max); letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-snug) * 1em); margin: 0 0 var(--pds3-space-300); }
  #card { background: var(--pds3-color-foreground-primary); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-primary); border-radius: var(--pds3-radius-xl); padding: var(--pds3-space-300); }
  #count { color: var(--pds3-color-text-secondary); font: var(--pds3-type-body-sm-default); margin: 0 0 var(--pds3-space-200); }

  /* Badge: status, success, subtle, medium */
  #status { display: inline-block; background: var(--pds3-color-foreground-success-subtle); color: var(--pds3-color-text-success); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-success); border-radius: var(--pds3-radius-sm); padding: var(--pds3-space-050) var(--pds3-space-150); font: var(--pds3-type-label-sm-emphasis); }

  /* TextField: medium */
  #label { display: block; font: var(--pds3-type-label-md-emphasis); margin: var(--pds3-space-200) 0 var(--pds3-space-100); }
  #email { box-sizing: border-box; width: 100%; min-height: var(--pds3-size-md-height); padding: var(--pds3-space-075) var(--pds3-space-200); background: var(--pds3-color-field-fill); color: var(--pds3-color-text-primary); caret-color: var(--pds3-color-field-caret); border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest); border-radius: var(--pds3-radius-md); font: var(--pds3-type-body-md-default); }
  #email:hover { border-color: var(--pds3-color-field-border-hover); }
  #email:focus-visible { border-color: var(--pds3-color-border-focus); outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus); outline-offset: calc(-1 * var(--pds3-focus-ring-width)); }

  /* Button: filled, medium */
  #invite { min-height: var(--pds3-size-md-height); margin-top: var(--pds3-space-200); padding: var(--pds3-space-100) var(--pds3-space-200); background: var(--pds3-color-interactive-primary-fill-rest); color: var(--pds3-color-interactive-primary-on-fill); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent); border-radius: var(--pds3-radius-md); font: var(--pds3-type-label-md-emphasis); cursor: pointer; }
  #invite:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  #invite:active { background: var(--pds3-color-interactive-primary-fill-pressed); }
  #invite:focus-visible { outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus); outline-offset: var(--pds3-focus-ring-offset); }

  /* Link: standalone, medium, default weight */
  #leave { display: inline-block; margin-top: var(--pds3-space-300); color: var(--pds3-color-text-link-default); font: var(--pds3-type-body-md-default); text-decoration-line: none; }
  #leave:hover { color: var(--pds3-color-text-link-hover); text-decoration-line: underline; }
  #leave:focus-visible { color: var(--pds3-color-text-link-focused); text-decoration-line: underline; outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus); outline-offset: var(--pds3-focus-ring-offset); }
  #leave:active { color: var(--pds3-color-text-link-pressed); text-decoration-line: underline; }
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

The page now uses Prism3 tokens for its colors, type, spacing, radii, borders and control heights. The markup, ids and text are unchanged. Dark mode follows `data-theme`, or the system setting when there is none.

## Changes you will see
- **"Leave this team" is no longer red.** Prism3's Link has no destructive tone, so it uses the link color. If leaving needs a warning, that belongs on the `/leave` page, for example with a destructive button.
- **The link is underlined only on hover, focus and press**, as a standalone Link is.
- **The email field has a darker edge and more side padding** (16px, was 12px).
- **The status badge gains a border.**
- **The heading** has tighter line and letter spacing, and takes the brand's phone size on narrow screens.
- **Small spacing shifts:** the gap under the label is 8px (was 4px).
- **Hover, pressed and focus states** are new on the field, button and link.

## Not done
- **No `data-component` or `data-prop-*` attributes.** You asked for CSS changes only, and these go in the markup. If you want them:

| Element | Attributes |
|---|---|
| `#status` | `data-component="badge"`, `type="status"`, `tone="success"` |
| `#email` with `#label` | `data-component="text-field"`, `type="email"` |
| `#invite` | `data-component="button"`, `appearance="filled"` |
| `#leave` | `data-component="link"`, `weight="default"` |

  Each prop takes the `data-prop-` prefix, for example `data-prop-tone="success"`.
- **No Card component exists in Prism3 yet.** `#card` is already in your markup, so I styled it as a plain surface.
- **No motion.** State changes are instant.
- **Not rendered.** I haven't checked layout, the four themes, 320px reflow, text spacing, 200% text or keyboard order in a browser.
- **No viewport meta tag.** Adding one is a markup change, but phones need it to lay the page out at their own width.

## Ledger
**Used:**
- Components: `badge`, `text-field`, `button`, `link`.
- Color: `background.primary`, `foreground.primary`, `foreground.success-subtle`, `text.primary`, `text.secondary`, `text.success`, `text.link.*` (default, hover, focused, pressed), `border.primary`, `border.success`, `border.focus`, `border.transparent`, `field.fill`, `field.caret`, `field.border.*` (rest, hover), `interactive.primary.fill.*` (rest, hover, pressed), `interactive.primary.on-fill`.
- Type: `type.title.lg.max`, `type.body.md.default`, `type.body.sm.default`, `type.label.md.emphasis`, `type.label.sm.emphasis`, `core.font.letter-spacing-role.snug`.
- Layout: `space.*`, `container.narrow`, `radius.sm`, `radius.md`, `radius.xl`, `border-width.hairline`, `size.md.height`, `focus.ring.*`.

**Composed:** the page column and the card surface.

**Invented:** none.

**Unsure:**
- **Link color:** `text.link.default` or `text.danger`. I followed the Link component. A designer can decide whether the red warning matters.
- **Invite button:** primary or neutral. Prism3 makes the routine action neutral beside a destructive one. I treated "Leave this team" as navigation, so Invite stays primary.
- **Link weight:** I kept the regular weight your page had; Prism3's Link defaults to the heavier one.
=== END FILE ===