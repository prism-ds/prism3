=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  /* Each theme also sets the browser's own color scheme, so native parts and fallbacks match. */
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  /* Local aliases for Prism3 tokens. They are repeated on [data-theme] so that a nested
     theme resolves its own values. Only color.text.primary is a confirmed token name. */
  :root, [data-theme] {
    --ui-text: var(--pds3-color-text-primary, CanvasText);
    --ui-text-muted: var(--pds3-color-text-secondary, CanvasText);
    --ui-page: var(--pds3-color-background-primary, Canvas);
    --ui-field: var(--pds3-color-background-secondary, Canvas);
    --ui-divider: var(--pds3-color-border-primary, color-mix(in srgb, CanvasText 18%, Canvas));
    --ui-action: var(--pds3-color-action-primary, LinkText);
    --ui-on-action: var(--pds3-color-text-on-action, Canvas);
    --ui-radius: var(--pds3-radius-md, 0.5rem);
  }

  *, *::before, *::after { box-sizing: border-box; }

  body, [data-theme]:not(html) { background: var(--ui-page); color: var(--ui-text); }

  body {
    margin: 0;
    font: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif);
  }

  main { max-width: 40rem; margin: 0 auto; padding: 3rem 1.5rem; }

  h1 {
    margin: 0 0 2rem;
    font: var(--pds3-type-title-lg-max, 700 2rem/1.2 "DM Sans", system-ui, sans-serif);
  }

  h2 {
    margin: 0 0 1rem;
    font: var(--pds3-type-title-sm-max, 700 1.25rem/1.3 "DM Sans", system-ui, sans-serif);
  }

  section { padding: 2rem 0; border-top: 1px solid var(--ui-divider); }

  .label { font: var(--pds3-type-label-md-emphasis, 500 0.9375rem/1.4 Inter, system-ui, sans-serif); }

  .hint {
    display: block;
    color: var(--ui-text-muted);
    font: var(--pds3-type-body-sm-default, 400 0.875rem/1.45 Inter, system-ui, sans-serif);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Theme picker */
  fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }

  .segments { display: flex; flex-wrap: wrap; gap: 0.5rem; }

  .segment { position: relative; flex: 1 1 7rem; }

  .segment input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .segment span {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0 1rem;
    border: 1px solid var(--ui-text-muted);
    border-radius: var(--ui-radius);
    pointer-events: none;
  }

  .segment input:hover + span { background: color-mix(in srgb, var(--ui-action) 10%, transparent); }

  .segment input:checked + span {
    border-color: var(--ui-action);
    box-shadow: inset 0 0 0 1px var(--ui-action);
    background: color-mix(in srgb, var(--ui-action) 10%, transparent);
  }

  /* A check mark, so the choice does not rest on color alone. */
  .segment input:checked + span::before {
    content: "";
    width: 0.35rem;
    height: 0.7rem;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: translateY(-1px) rotate(45deg);
  }

  .segment input:focus-visible + span,
  .switch:focus-visible,
  .field input:focus-visible,
  .button:focus-visible {
    outline: 2px solid var(--ui-action);
    outline-offset: 2px;
  }

  /* Notification switches */
  .setting {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem;
    padding: 0.75rem 0;
  }

  .setting label { display: block; cursor: pointer; }

  .switch {
    appearance: none;
    flex: none;
    position: relative;
    width: 2.75rem;
    height: 1.5rem;
    margin: 0;
    border: 1px solid var(--ui-text-muted);
    border-radius: 999px;
    background: var(--ui-field);
    cursor: pointer;
  }

  .switch::before {
    content: "";
    position: absolute;
    top: 0.1875rem;
    left: 0.1875rem;
    width: 1rem;
    height: 1rem;
    border-radius: 50%;
    background: var(--ui-text-muted);
    transition: transform 120ms ease;
  }

  .switch:checked { border-color: var(--ui-action); background: var(--ui-action); }
  .switch:checked::before { background: var(--ui-on-action); transform: translateX(1.25rem); }

  /* Profile */
  .field { margin-bottom: 1rem; }
  .field label { display: block; margin-bottom: 0.375rem; }

  .field input {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 0.75rem;
    border: 1px solid var(--ui-text-muted);
    border-radius: var(--ui-radius);
    background: var(--ui-field);
    color: var(--ui-text);
    font: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif);
  }

  .button {
    min-height: 2.75rem;
    min-width: 4.8125rem;
    padding: 0 1.25rem;
    border: 1px solid var(--ui-action);
    border-radius: var(--ui-radius);
    background: var(--ui-action);
    color: var(--ui-on-action);
    font: var(--pds3-type-label-md-emphasis, 500 0.9375rem/1.4 Inter, system-ui, sans-serif);
    cursor: pointer;
  }

  .button:hover { box-shadow: inset 0 0 0 100vmax color-mix(in srgb, var(--ui-text) 10%, transparent); }

  @media (prefers-reduced-motion: reduce) {
    .switch::before { transition: none; }
  }

  @media (forced-colors: active) {
    .switch::before { background: CanvasText; }
    .switch:checked { background: Highlight; border-color: Highlight; }
    .switch:checked::before { background: HighlightText; }
    .segment input:checked + span { outline: 2px solid Highlight; outline-offset: -4px; }
  }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section aria-labelledby="appearance-heading">
    <h2 id="appearance-heading">Appearance</h2>
    <fieldset data-component="segmented-control" data-prop-value="system">
      <legend class="visually-hidden">Theme</legend>
      <div class="segments">
        <label class="segment label">
          <input type="radio" name="theme" value="light" autocomplete="off">
          <span>Light</span>
        </label>
        <label class="segment label">
          <input type="radio" name="theme" value="dark" autocomplete="off">
          <span>Dark</span>
        </label>
        <label class="segment label">
          <input type="radio" name="theme" value="system" autocomplete="off" checked>
          <span>System</span>
        </label>
      </div>
    </fieldset>
  </section>

  <section aria-labelledby="notifications-heading">
    <h2 id="notifications-heading">Notifications</h2>

    <div class="setting">
      <div>
        <label class="label" for="product-news">Product news</label>
        <span class="hint" id="product-news-hint">Sends announcements about new features and updates.</span>
      </div>
      <input class="switch" type="checkbox" role="switch" id="product-news" autocomplete="off"
             aria-describedby="product-news-hint"
             data-component="switch" data-prop-checked="false">
    </div>

    <div class="setting">
      <div>
        <label class="label" for="security-alerts">Security alerts</label>
        <span class="hint" id="security-alerts-hint">Sends a notice about new sign-ins and password changes.</span>
      </div>
      <input class="switch" type="checkbox" role="switch" id="security-alerts" autocomplete="off" checked
             aria-describedby="security-alerts-hint"
             data-component="switch" data-prop-checked="true">
    </div>

    <div class="setting">
      <div>
        <label class="label" for="weekly-summary">Weekly summary</label>
        <span class="hint" id="weekly-summary-hint">Sends a recap of your account activity once a week.</span>
      </div>
      <input class="switch" type="checkbox" role="switch" id="weekly-summary" autocomplete="off" checked
             aria-describedby="weekly-summary-hint"
             data-component="switch" data-prop-checked="true">
    </div>
  </section>

  <section aria-labelledby="profile-heading">
    <h2 id="profile-heading">Profile</h2>
    <form id="profile-form">
      <div class="field" data-component="text-field" data-prop-label="Display name" data-prop-value="Sam Rivera">
        <label class="label" for="display-name">Display name</label>
        <input type="text" id="display-name" name="displayName" value="Sam Rivera" autocomplete="name">
      </div>
      <button class="button" type="submit" data-component="button" data-prop-variant="primary">Save changes</button>
    </form>
  </section>
</main>

<script>
(function () {
  var root = document.documentElement;
  var picker = document.querySelector('[data-component="segmented-control"]');
  var dark = window.matchMedia('(prefers-color-scheme: dark)');
  var more = window.matchMedia('(prefers-contrast: more)');
  var startedHighContrast = (root.getAttribute('data-theme') || '').indexOf('hc-') === 0;

  // The theme is only changed after the person acts, or the device setting changes,
  // so the theme the page was opened with stays in place on load.
  function applyTheme() {
    var choice = picker.querySelector('input:checked').value;
    var mode = choice === 'system' ? (dark.matches ? 'dark' : 'light') : choice;
    var highContrast = startedHighContrast || more.matches;
    root.setAttribute('data-theme', (highContrast ? 'hc-' : '') + mode);
  }

  picker.addEventListener('change', function (event) {
    picker.setAttribute('data-prop-value', event.target.value);
    applyTheme();
  });

  [dark, more].forEach(function (query) {
    query.addEventListener('change', function () {
      if (picker.getAttribute('data-prop-value') === 'system') applyTheme();
    });
  });

  // Each switch takes effect at once. Connect the event to the settings service.
  document.querySelectorAll('.switch').forEach(function (input) {
    input.addEventListener('change', function () {
      input.setAttribute('data-prop-checked', String(input.checked));
      input.dispatchEvent(new CustomEvent('settings:notification', {
        bubbles: true,
        detail: { id: input.id, enabled: input.checked }
      }));
    });
  });

  var form = document.getElementById('profile-form');
  var name = document.getElementById('display-name');

  name.addEventListener('input', function () {
    name.closest('[data-component]').setAttribute('data-prop-value', name.value);
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    form.dispatchEvent(new CustomEvent('settings:profile', {
      bubbles: true,
      detail: { displayName: name.value }
    }));
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

I built the "Settings" page with a Light / Dark / System picker (System selected), three notification switches in the states you gave, and a Display name field with "Save changes". I haven't rendered or tested it, so none of the four themes is verified.

## Check these first

- **Most token names are guesses.** Only `color.text.primary` was confirmed. The others, for color, type and radius, are inferred and listed at the top of the CSS or used in its type rules. Please compare them with the stylesheet.
- **A wrong name fails quietly.** The page falls back to system colors and fonts, so it can look usable while being off-brand. The action color is the one to check first, along with the text color on it. If only one of the two resolves, the button and switches could have poor contrast.
- **Component ids and props are guesses too:** `segmented-control` (`value`), `switch` (`checked`), `text-field` (`label`, `value`) and `button` (`variant`).
- **Spacing and control sizes are fixed values,** not tokens.

## Not connected

- **Nothing is saved.** There is no backend to call, so all settings reset on reload.
- **Notifications** change on screen at once and send a `settings:notification` event for you to connect.
- **Save changes** sends a `settings:profile` event. It shows no success or error message, which you should add once it is connected.

## Theme behavior

- The page keeps whatever `data-theme` it opens with until someone picks a theme or, with System selected, the device setting changes. This means System may not match the device on first load.
- Picking a theme keeps high contrast if the page opened in it or the device asks for more contrast.
=== END FILE ===