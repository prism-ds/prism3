=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Team</title>
<style>
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  body { margin: var(--pds3-space-0); background: var(--pds3-color-background-primary); color: var(--pds3-color-text-primary); font: var(--pds3-type-body-md-default); }
  #page { max-width: var(--pds3-container-narrow); margin: var(--pds3-space-0) auto; padding: var(--pds3-space-400) var(--pds3-space-300); }
  #heading { font: var(--pds3-type-title-lg-max); margin: var(--pds3-space-0) var(--pds3-space-0) var(--pds3-space-300); }
  #card { background: var(--pds3-color-background-secondary); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-primary); border-radius: var(--pds3-radius-md); padding: var(--pds3-space-300); }
  #count { color: var(--pds3-color-text-secondary); font: var(--pds3-type-body-sm-default); margin: var(--pds3-space-0) var(--pds3-space-0) var(--pds3-space-200); }
  #status { display: inline-block; background: var(--pds3-color-foreground-success-subtle); color: var(--pds3-color-text-success); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-success); border-radius: var(--pds3-radius-sm); padding: var(--pds3-space-025) var(--pds3-space-100); font: var(--pds3-type-label-sm-default); }
  #label { display: block; font: var(--pds3-type-label-md-emphasis); margin: var(--pds3-space-200) var(--pds3-space-0) var(--pds3-space-050); }

  #email { box-sizing: border-box; width: 100%; height: var(--pds3-size-md-height); padding: var(--pds3-space-0) var(--pds3-space-150); background: var(--pds3-color-field-fill); color: var(--pds3-color-text-primary); caret-color: var(--pds3-color-field-caret); border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest); border-radius: var(--pds3-radius-sm); font: inherit; }
  #email:hover { border-color: var(--pds3-color-field-border-hover); }
  #email:focus-visible { outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus); outline-offset: calc(-1 * var(--pds3-focus-ring-width)); }

  #invite { box-sizing: border-box; height: var(--pds3-size-md-height); margin-top: var(--pds3-space-200); padding: var(--pds3-space-0) var(--pds3-space-200); background: var(--pds3-color-interactive-primary-fill-rest); color: var(--pds3-color-interactive-primary-on-fill); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent); border-radius: var(--pds3-radius-sm); font: var(--pds3-type-label-md-emphasis); cursor: pointer; }
  #invite:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  #invite:active { background: var(--pds3-color-interactive-primary-fill-pressed); }

  #leave { display: inline-block; margin-top: var(--pds3-space-300); color: var(--pds3-color-interactive-destructive-text-rest); }
  #leave:hover { color: var(--pds3-color-interactive-destructive-text-hover); }
  #leave:active { color: var(--pds3-color-interactive-destructive-text-pressed); }

  #invite:focus-visible, #leave:focus-visible { outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus); outline-offset: var(--pds3-focus-ring-offset); }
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
I moved the page's colors, lengths and fonts onto `pds3` tokens. Only the CSS changed. I couldn't render it here, so none of the four themes has been checked visually.

**Dark mode**
The colors follow `data-theme`, so dark mode works when something sets `data-theme="dark"` on `<html>`. The page doesn't follow the operating system's setting by itself. That would need a script or your app to set the attribute, and I kept the markup unchanged. I added `color-scheme` rules so native browser controls match the theme.

**Not done: component marking**
I didn't add `data-component` or `data-prop-*`, because that changes the markup. If you want them:

| Element | Attributes |
|---|---|
| `#status` | `data-component="badge" data-prop-tone="success"` |
| `#email`, with `#label` | `data-component="text-field" data-prop-type="email"` |
| `#invite` | `data-component="button"` |
| `#leave` | `data-component="link"` |

**Choices to check**
I had token names but not their values, so these may not match the old sizes exactly:
- **Page width:** `container.narrow` replaces 720px.
- **Heading:** `type.title.lg.max` replaces 28px bold.
- **Corners:** `radius.md` for the card, and `radius.sm` for the badge, input and button.
- **Spacing:** I assumed `space.100` is 8px and the scale follows from that.
- **Heights:** the input and button use `size.md.height`, which may be shorter than 44px at compact density.

**Visible changes beyond a straight swap**
- The "Active" badge now has a thin success-colored edge, as Prism3's subtle badge does.
- The input and button have hover and focus styles. The button and leave link also have pressed styles.
- "Leave this team" uses the destructive text color. Prism3's Link has no destructive tone, so this is a token choice on a plain link.

`100%`, `auto` and the `-1` in the focus offset calculation remain, since they are layout or arithmetic rather than design values.
=== END FILE ===