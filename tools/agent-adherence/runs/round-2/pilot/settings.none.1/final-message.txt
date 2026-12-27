I had no token list or component reference for Prism3, so most token names, and all component IDs and props, are my guesses. Check those before relying on this; details are in the report. I haven't run or viewed the page.

=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }
  :root { color-scheme: light dark; }
  :root[data-theme="light"], :root[data-theme="hc-light"] { color-scheme: light; }
  :root[data-theme="dark"], :root[data-theme="hc-dark"] { color-scheme: dark; }

  /* Local aliases. Only --pds3-color-text-primary is a confirmed token name.
     Declared on [data-theme] too, so nested themes resolve their own values. */
  :root, [data-theme] {
    --s-text: var(--pds3-color-text-primary, CanvasText);
    --s-muted: var(--pds3-color-text-secondary, var(--pds3-color-text-primary, CanvasText));
    --s-bg: var(--pds3-color-background-primary, Canvas);
    --s-line: var(--pds3-color-border-primary, GrayText);
    --s-radius: var(--pds3-radius-md, 0.5rem);
    --s-1: var(--pds3-space-100, 0.5rem);
    --s-2: var(--pds3-space-200, 1rem);
    --s-3: var(--pds3-space-300, 1.5rem);
    --s-body: var(--pds3-typography-body-md, 400 1rem/1.5 system-ui, sans-serif);
    --s-small: var(--pds3-typography-body-sm, 400 0.875rem/1.45 system-ui, sans-serif);
  }

  *, *::before, *::after { box-sizing: border-box; }
  body, [data-theme] { background: var(--s-bg); color: var(--s-text); }
  body { margin: 0; font: var(--s-body); }
  main { max-width: 40rem; margin: 0 auto; padding: var(--s-3) var(--s-2); }
  h1 { font: var(--pds3-typography-heading-lg, 700 1.75rem/1.25 system-ui, sans-serif); margin: 0 0 var(--s-3); }
  h2, legend { font: var(--pds3-typography-heading-sm, 600 1.125rem/1.35 system-ui, sans-serif); }
  h2 { margin: 0 0 var(--s-2); }
  section { border: 1px solid var(--s-line); border-radius: var(--s-radius); padding: var(--s-3); margin-bottom: var(--s-3); }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  legend { padding: 0; margin-bottom: var(--s-1); }

  .options { display: flex; flex-wrap: wrap; column-gap: var(--s-3); }
  .options label { display: flex; align-items: center; gap: var(--s-1); min-height: 2.75rem; cursor: pointer; }
  .options input { width: 1.25rem; height: 1.25rem; margin: 0; accent-color: var(--s-text); }

  .row { display: flex; justify-content: space-between; align-items: center; gap: var(--s-2); padding: var(--s-2) 0; }
  .row + .row { border-top: 1px solid var(--s-line); }
  .row label { display: block; font-weight: 600; cursor: pointer; }
  .row p { margin: 0; font: var(--s-small); color: var(--s-muted); }

  .switch {
    appearance: none; flex: none; position: relative; margin: 0; cursor: pointer;
    width: 2.75rem; height: 1.5rem; border: 2px solid var(--s-muted); border-radius: 999px; background: var(--s-bg);
  }
  .switch::before {
    content: ""; position: absolute; top: 0.1875rem; left: 0.1875rem;
    width: 0.875rem; height: 0.875rem; border-radius: 50%; background: var(--s-muted);
  }
  .switch:checked { background: var(--s-text); border-color: var(--s-text); }
  .switch:checked::before { background: var(--s-bg); transform: translateX(1.25rem); }
  @media (prefers-reduced-motion: no-preference) { .switch::before { transition: transform 120ms; } }
  @media (forced-colors: active) {
    .switch::before { background: CanvasText; }
    .switch:checked { background: Highlight; border-color: Highlight; }
    .switch:checked::before { background: HighlightText; }
  }

  .field label { display: block; font-weight: 600; margin-bottom: var(--s-1); }
  .field input {
    width: 100%; min-height: 2.75rem; padding: 0 var(--s-2); font: var(--s-body);
    color: var(--s-text); background: var(--s-bg); border: 1px solid var(--s-muted); border-radius: var(--s-radius);
  }
  button {
    margin-top: var(--s-2); min-height: 2.75rem; padding: 0 var(--s-3); font: var(--s-body); font-weight: 600; cursor: pointer;
    color: var(--s-bg); background: var(--s-text); border: 1px solid var(--s-text); border-radius: var(--s-radius);
  }
  input:focus-visible, button:focus-visible { outline: 2px solid var(--s-text); outline-offset: 2px; }
  #save-status { margin: var(--s-1) 0 0; font: var(--s-small); }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section>
    <fieldset data-component="radio-group" data-prop-label="Appearance" data-prop-value="system" id="theme">
      <legend>Appearance</legend>
      <div class="options">
        <label><input type="radio" name="theme" value="light"> Light</label>
        <label><input type="radio" name="theme" value="dark"> Dark</label>
        <label><input type="radio" name="theme" value="system" checked> System</label>
      </div>
    </fieldset>
  </section>

  <section aria-labelledby="notifications-title">
    <h2 id="notifications-title">Notifications</h2>
    <div class="row">
      <div>
        <label for="news">Product news</label>
        <p id="news-help">Announcements about new features and product updates.</p>
      </div>
      <input class="switch" type="checkbox" role="switch" id="news" aria-describedby="news-help"
             data-component="switch" data-prop-label="Product news" data-prop-checked="false">
    </div>
    <div class="row">
      <div>
        <label for="security">Security alerts</label>
        <p id="security-help">Notices about new sign-ins and changes to your password.</p>
      </div>
      <input class="switch" type="checkbox" role="switch" id="security" aria-describedby="security-help" checked
             data-component="switch" data-prop-label="Security alerts" data-prop-checked="true">
    </div>
    <div class="row">
      <div>
        <label for="summary">Weekly summary</label>
        <p id="summary-help">A recap of your account activity, sent once a week.</p>
      </div>
      <input class="switch" type="checkbox" role="switch" id="summary" aria-describedby="summary-help" checked
             data-component="switch" data-prop-label="Weekly summary" data-prop-checked="true">
    </div>
  </section>

  <section aria-labelledby="profile-title">
    <h2 id="profile-title">Profile</h2>
    <form id="profile">
      <div class="field" data-component="text-field" data-prop-label="Display name" data-prop-value="Sam Rivera">
        <label for="name">Display name</label>
        <input type="text" id="name" name="displayName" value="Sam Rivera" autocomplete="name">
      </div>
      <button type="submit" data-component="button" data-prop-variant="primary" data-prop-type="submit">Save changes</button>
      <p id="save-status" role="status"></p>
    </form>
  </section>
</main>
<script>
(function () {
  var root = document.documentElement;
  var group = document.getElementById('theme');
  var dark = window.matchMedia('(prefers-color-scheme: dark)');
  var contrast = window.matchMedia('(prefers-contrast: more)');
  // Keep high contrast if the page arrived with it.
  var startedHighContrast = (root.getAttribute('data-theme') || '').indexOf('hc-') === 0;

  function apply(choice) {
    var mode = choice === 'system' ? (dark.matches ? 'dark' : 'light') : choice;
    var high = startedHighContrast || contrast.matches;
    root.setAttribute('data-theme', (high ? 'hc-' : '') + mode);
  }

  // A theme already set on <html> is left alone on load.
  if (!root.hasAttribute('data-theme')) apply('system');

  group.addEventListener('change', function (e) {
    group.setAttribute('data-prop-value', e.target.value);
    apply(e.target.value);
  });

  function followSystem() {
    if (group.getAttribute('data-prop-value') === 'system') apply('system');
  }
  dark.addEventListener('change', followSystem);
  contrast.addEventListener('change', followSystem);

  document.querySelectorAll('.switch').forEach(function (s) {
    function sync() { s.setAttribute('data-prop-checked', String(s.checked)); }
    sync();
    s.addEventListener('change', sync);
  });

  var status = document.getElementById('save-status');
  var name = document.getElementById('name');
  name.addEventListener('input', function () {
    name.parentElement.setAttribute('data-prop-value', name.value);
    status.textContent = '';
  });
  document.getElementById('profile').addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = 'Not saved: saving is not connected yet.';
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

## What's built
- The "Settings" title, with Appearance, Notifications and Profile sections.
- A Light / Dark / System choice, with System selected. Picking one sets `data-theme` on `<html>`.
- Three switches (off, on, on), each with a one-line description.
- A "Display name" field holding "Sam Rivera", and a "Save changes" button.

## Check these before shipping
- **Token names are guesses**, except `color.text.primary`, which your message gave. A wrong name silently uses the fallback, so the page may not look like Prism3. The guesses are in the alias block and the two heading rules.
- **Component IDs and props are guesses:** `radio-group`, `switch`, `text-field` and `button`, with their `data-prop-*` attributes. Compare them with the Prism3 reference.
- **No brand accent colour is used.** The button and the "on" switches use the primary text and background colours, to avoid pairing unverified tokens.
- **Dark mode is untested.** The fallbacks are system colours that follow each `data-theme`, but I haven't viewed any of the four themes or checked contrast.
- **The notification descriptions are my wording.** Confirm they match what each one really sends.

## Not possible from this brief
- **Nothing is saved.** There is no backend or API to call. Switches change on screen only, and "Save changes" says it isn't connected. The theme choice is lost on reload.
- **Connecting it:** the switches need a save call on change, with a way to undo the switch and show an error if it fails.

## Theme behaviour
- A `data-theme` already on `<html>` is left unchanged on load, even though System is selected. It is replaced when the person picks a theme or their system setting changes.
- High contrast is kept if the page loaded with it or the system asks for more contrast.
=== END FILE ===