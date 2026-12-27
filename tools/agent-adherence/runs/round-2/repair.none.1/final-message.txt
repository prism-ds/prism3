I moved the CSS onto Prism3-style tokens, but **the token names are unverified**. I didn't have the `pds3` stylesheet or a token list, so check the names before using this page.

=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Team</title>
<style>
  :root, [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }
  [data-theme] { color: var(--pds3-color-text-primary); }

  body { margin: 0; background: var(--pds3-color-background-primary); color: var(--pds3-color-text-primary); font: var(--pds3-typography-body-md); }
  #page { max-width: var(--pds3-size-container-md); margin: 0 auto; padding: var(--pds3-space-800) var(--pds3-space-600); }
  #heading { font: var(--pds3-typography-heading-lg); margin: 0 0 var(--pds3-space-600); }
  #card { background: var(--pds3-color-background-secondary); border: var(--pds3-border-width-sm) solid var(--pds3-color-border-primary); border-radius: var(--pds3-radius-lg); padding: var(--pds3-space-600); }
  #count { color: var(--pds3-color-text-secondary); font: var(--pds3-typography-body-sm); margin: 0 0 var(--pds3-space-400); }
  #status { display: inline-block; background: var(--pds3-color-background-success); color: var(--pds3-color-text-success); border-radius: var(--pds3-radius-sm); padding: var(--pds3-space-050) var(--pds3-space-200); font: var(--pds3-typography-caption-md); }
  #label { display: block; font: var(--pds3-typography-label-md); margin: var(--pds3-space-400) 0 var(--pds3-space-100); }
  #email { box-sizing: border-box; width: 100%; height: var(--pds3-size-control-lg); padding: 0 var(--pds3-space-300); background: var(--pds3-color-background-primary); color: var(--pds3-color-text-primary); border: var(--pds3-border-width-sm) solid var(--pds3-color-border-primary); border-radius: var(--pds3-radius-md); font: inherit; }
  #invite { height: var(--pds3-size-control-lg); margin-top: var(--pds3-space-400); padding: 0 var(--pds3-space-400); background: var(--pds3-color-background-brand); color: var(--pds3-color-text-on-brand); border: 0; border-radius: var(--pds3-radius-md); font: var(--pds3-typography-label-md); }
  #leave { display: inline-block; margin-top: var(--pds3-space-600); color: var(--pds3-color-text-danger); }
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

I changed only the CSS. The markup, ids and text are as they were. Nothing has been rendered or tested.

## Check this first: token names are guesses
I had only the naming rule and one example, `--pds3-color-text-primary`. **Treat every other name as unconfirmed**, and check that one against the stylesheet too.

A wrong name won't raise an error. The property silently drops to its inherited or initial value, so you might see a missing background, border or spacing.

| Group | Names used (after `--pds3-`) |
|---|---|
| Colour | `color-background-{primary,secondary,success,brand}`, `color-text-{primary,secondary,success,on-brand,danger}`, `color-border-primary` |
| Type | `typography-body-{md,sm}`, `typography-heading-lg`, `typography-caption-md`, `typography-label-md` |
| Space | `space-{050,100,200,300,400,600,800}` |
| Shape and size | `radius-{sm,md,lg}`, `border-width-sm`, `size-control-lg`, `size-container-md` |

## Dark mode
- Colours follow `data-theme`, including `hc-light` and `hc-dark`.
- I added `color-scheme` rules so native browser controls match the theme.
- I added a text colour rule for `[data-theme]`, so inherited text updates when a theme is set on an inner element.

## Other points
- **Possible visual changes:** type tokens set size, weight, line height and family together, so text may differ slightly from the old page.
- **Values left as written:** `0`, `100%`, `auto` and `font: inherit`.
- **No `data-component` attributes:** adding them would change the markup, which you asked me to keep.

With the `pds3` stylesheet or token list, the names can be checked and corrected.
=== END FILE ===