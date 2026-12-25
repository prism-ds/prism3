I moved the page's CSS onto `pds3` tokens, but I couldn't check most of the token names. I had only `design.md`, not the stylesheet, so check the names before you ship (the report shows how).

=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Team</title>
<style>
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  body { margin: 0; background: var(--pds3-color-background-primary); color: var(--pds3-color-text-primary); font: var(--pds3-type-body-md-default); }
  #page { max-width: 720px; margin: 0 auto; padding: var(--pds3-space-400) var(--pds3-space-300); }
  #heading { font: var(--pds3-type-title-md-max); margin: 0 0 var(--pds3-space-300); }
  #card { background: var(--pds3-color-background-secondary); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-primary); border-radius: var(--pds3-radius-lg); padding: var(--pds3-space-300); }
  #count { color: var(--pds3-color-text-secondary); font: var(--pds3-type-body-sm-default); margin: 0 0 var(--pds3-space-200); }
  #status { display: inline-block; background: var(--pds3-color-background-success-subtle); color: var(--pds3-color-text-success); border-radius: var(--pds3-radius-sm); padding: var(--pds3-space-025) var(--pds3-space-100); font: var(--pds3-type-caption-md-default); }
  #label { display: block; font: var(--pds3-type-label-md-emphasis); margin: var(--pds3-space-200) 0 var(--pds3-space-050); }
  #email { box-sizing: border-box; width: 100%; height: var(--pds3-size-control-md); padding: 0 var(--pds3-space-150); background: var(--pds3-color-background-primary); color: var(--pds3-color-text-primary); border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary); border-radius: var(--pds3-radius-md); font: inherit; }
  #invite { height: var(--pds3-size-control-md); margin-top: var(--pds3-space-200); padding: 0 var(--pds3-space-200); background: var(--pds3-color-action-primary-default); color: var(--pds3-color-text-on-action); border: 0; border-radius: var(--pds3-radius-md); font: var(--pds3-type-label-md-emphasis); }
  #leave { display: inline-block; margin-top: var(--pds3-space-300); color: var(--pds3-color-text-danger); }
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
# Team page on Prism3 tokens

I changed only the CSS. I haven't rendered the page in any theme.

## Check the token names first
I didn't have the stylesheet or a token list.

- **Named in the brief or `design.md`, or following its pattern:** `color-text-primary`, `color-background-secondary`, `color-border-primary`, `color-border-tertiary` and `type-body-md-default`.
- **Guessed:** all the others, including the spacing, radius, size, border-width, action, status and remaining type and color names.

A wrong name doesn't raise an error. That style just drops out, so a button could lose its fill. To list any undefined names, run this in the browser console with the page open:

```js
const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('');
const root = getComputedStyle(document.documentElement);
console.log([...new Set(css.match(/--pds3-[\w-]+/g))].filter(n => !root.getPropertyValue(n).trim()));
```

## Not done as asked
- **Page width:** `max-width: 720px` is still a raw value. I know of no Prism3 token for it.
- **Component markers:** I added no `data-component` or `data-prop-*` attributes, because you asked me to keep the markup unchanged. If you want them, the button and email field are the candidates.

## Dark mode
Colors follow `data-theme` through the tokens, for all four themes. The page doesn't set `data-theme` itself or follow the operating system's setting, so whatever hosts it needs to set the attribute on `<html>`. I also set `color-scheme` so that native browser controls match the theme.

## Visible changes to expect
Sizes, weights and colors now come from the tokens, so they may differ slightly from the old page. The email field uses `border-tertiary`, a stronger border than the card's, so the field's edge is easier to see.
=== END FILE ===