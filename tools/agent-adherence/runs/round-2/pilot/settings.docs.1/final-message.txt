=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }

  html { color-scheme: light; }
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  html, body, [data-theme] {
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body { margin: 0; font: var(--pds3-type-body-md-default); }

  main {
    max-width: var(--pds3-container-narrow);
    margin-inline: auto;
    padding: var(--pds3-space-600) var(--pds3-space-300);
  }
  h1 { margin: 0 0 var(--pds3-space-500); font: var(--pds3-type-title-lg-max); }
  h2 { margin: 0 0 var(--pds3-space-200); font: var(--pds3-type-title-xs-max); }

  .divider {
    margin: var(--pds3-space-500) 0;
    border: 0;
    border-top: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary);
  }

  /* Theme: segmented control */
  .field-label {
    display: block;
    margin-bottom: var(--pds3-space-100);
    font: var(--pds3-type-label-md-default);
    color: var(--pds3-color-text-primary);
  }
  .segmented {
    display: inline-grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    max-width: 100%;
    padding: var(--pds3-space-050);
    gap: var(--pds3-space-050);
    border-radius: var(--pds3-radius-lg);
    background: var(--pds3-color-background-tertiary);
  }
  .segment {
    min-height: var(--pds3-size-md-height);
    padding: 0 var(--pds3-space-300);
    border: 0;
    border-radius: var(--pds3-radius-md);
    background-color: transparent;
    color: var(--pds3-color-text-secondary);
    font: var(--pds3-type-label-md-default);
    cursor: pointer;
  }
  .segment:hover {
    background-image: linear-gradient(var(--pds3-color-interactive-neutral-subtle-fill-hover), var(--pds3-color-interactive-neutral-subtle-fill-hover));
  }
  .segment:active {
    background-image: linear-gradient(var(--pds3-color-interactive-neutral-subtle-fill-pressed), var(--pds3-color-interactive-neutral-subtle-fill-pressed));
  }
  .segment[aria-pressed="true"] {
    background-color: var(--pds3-color-foreground-raised);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-label-md-emphasis);
  }

  /* Notifications: switch rows */
  .switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--pds3-space-300);
    min-height: var(--pds3-size-md-height);
    padding: var(--pds3-space-150) 0;
    cursor: pointer;
  }
  .switch-text { display: grid; gap: var(--pds3-space-050); min-width: 0; }
  .switch-description {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-secondary);
  }
  .switch {
    appearance: none;
    -webkit-appearance: none;
    position: relative;
    flex: none;
    width: var(--pds3-core-dimension-44);
    height: var(--pds3-core-dimension-24);
    margin: 0;
    border: var(--pds3-border-width-thick) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-field-fill);
    cursor: pointer;
  }
  .switch::before {
    content: "";
    position: absolute;
    top: 50%;
    inset-inline-start: var(--pds3-core-dimension-2);
    width: var(--pds3-core-dimension-16);
    height: var(--pds3-core-dimension-16);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-field-border-rest);
    transform: translateY(-50%);
  }
  .switch-row:hover .switch:not(:checked) { border-color: var(--pds3-color-field-border-hover); }
  .switch:checked {
    border-color: var(--pds3-color-interactive-primary-fill-rest);
    background: var(--pds3-color-interactive-primary-fill-rest);
  }
  .switch-row:hover .switch:checked {
    border-color: var(--pds3-color-interactive-primary-fill-hover);
    background: var(--pds3-color-interactive-primary-fill-hover);
  }
  .switch:checked::before {
    inset-inline-start: calc(100% - var(--pds3-core-dimension-16) - var(--pds3-core-dimension-2));
    background: var(--pds3-color-interactive-primary-on-fill);
  }

  /* Profile */
  .text-field { max-width: calc(var(--pds3-core-dimension-128) * 3); margin-bottom: var(--pds3-space-300); }
  .input {
    display: block;
    width: 100%;
    min-height: var(--pds3-size-md-min-height);
    height: var(--pds3-size-md-height);
    padding: 0 var(--pds3-space-150);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    font: var(--pds3-type-body-md-default);
  }
  .input:hover { border-color: var(--pds3-color-field-border-hover); }

  .button {
    min-height: var(--pds3-size-md-height);
    min-width: var(--pds3-core-dimension-104);
    padding: 0 var(--pds3-space-300);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active { background: var(--pds3-color-interactive-primary-fill-pressed); transform: scale(.98); }

  /* Focus */
  .segment:focus-visible, .switch:focus-visible, .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  .input:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  /* Motion */
  .segment, .switch, .switch::before, .button, .input {
    transition-property: background-color, border-color, color, inset-inline-start, transform;
    transition-duration: var(--pds3-motion-preset-state-duration);
    transition-timing-function: var(--pds3-motion-preset-state-easing);
  }
  @media (prefers-reduced-motion: reduce) {
    .segment, .switch, .switch::before, .button, .input {
      transition-property: background-color, border-color, color;
      transition-duration: var(--pds3-motion-preset-state-duration-reduced);
    }
    .button:active { transform: none; }
  }

  @media (forced-colors: active) {
    .segment[aria-pressed="true"] { forced-color-adjust: none; background: Highlight; color: HighlightText; }
    .switch { forced-color-adjust: none; border-color: ButtonText; background: Canvas; }
    .switch::before { background: ButtonText; }
    .switch:checked, .switch-row:hover .switch:checked { border-color: Highlight; background: Highlight; }
    .switch:checked::before { background: HighlightText; }
    .button { border-color: ButtonText; }
  }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section aria-labelledby="appearance-heading">
    <h2 id="appearance-heading">Appearance</h2>
    <span class="field-label" id="theme-label" data-component="field-label">Theme</span>
    <div class="segmented" role="group" aria-labelledby="theme-label" id="theme"
         data-component="segmented-control" data-prop-label="Theme" data-prop-behavior="view"
         data-prop-value="system" data-prop-size="medium">
      <button type="button" class="segment" aria-pressed="false" value="light"
              data-component="segmented-control-segment" data-prop-value="light" data-prop-label="Light">Light</button>
      <button type="button" class="segment" aria-pressed="false" value="dark"
              data-component="segmented-control-segment" data-prop-value="dark" data-prop-label="Dark">Dark</button>
      <button type="button" class="segment" aria-pressed="true" value="system"
              data-component="segmented-control-segment" data-prop-value="system" data-prop-label="System">System</button>
    </div>
  </section>

  <hr class="divider" data-component="divider">

  <section aria-labelledby="notifications-heading">
    <h2 id="notifications-heading">Notifications</h2>

    <label class="switch-row" data-component="switch-row" data-prop-label="Product news"
           data-prop-description="Emails about new features and product updates."
           data-prop-checked="false" data-prop-size="medium">
      <span class="switch-text">
        <span id="news-label">Product news</span>
        <span class="switch-description" id="news-description">Emails about new features and product updates.</span>
      </span>
      <input type="checkbox" role="switch" class="switch" name="productNews" data-component="switch-control"
             aria-labelledby="news-label" aria-describedby="news-description" autocomplete="off">
    </label>

    <label class="switch-row" data-component="switch-row" data-prop-label="Security alerts"
           data-prop-description="Emails about new sign-ins and changes to your account."
           data-prop-checked="true" data-prop-size="medium">
      <span class="switch-text">
        <span id="security-label">Security alerts</span>
        <span class="switch-description" id="security-description">Emails about new sign-ins and changes to your account.</span>
      </span>
      <input type="checkbox" role="switch" class="switch" name="securityAlerts" data-component="switch-control"
             aria-labelledby="security-label" aria-describedby="security-description" autocomplete="off" checked>
    </label>

    <label class="switch-row" data-component="switch-row" data-prop-label="Weekly summary"
           data-prop-description="A weekly email recapping your account activity."
           data-prop-checked="true" data-prop-size="medium">
      <span class="switch-text">
        <span id="summary-label">Weekly summary</span>
        <span class="switch-description" id="summary-description">A weekly email recapping your account activity.</span>
      </span>
      <input type="checkbox" role="switch" class="switch" name="weeklySummary" data-component="switch-control"
             aria-labelledby="summary-label" aria-describedby="summary-description" autocomplete="off" checked>
    </label>
  </section>

  <hr class="divider" data-component="divider">

  <section aria-labelledby="profile-heading">
    <h2 id="profile-heading">Profile</h2>
    <form id="profile">
      <div class="text-field" data-component="text-field" data-prop-label="Display name"
           data-prop-defaultValue="Sam Rivera" data-prop-name="displayName"
           data-prop-autoComplete="name" data-prop-size="medium">
        <label class="field-label" for="display-name" data-component="field-label">Display name</label>
        <input class="input" id="display-name" name="displayName" type="text" value="Sam Rivera" autocomplete="name" dir="auto">
      </div>
      <button type="submit" class="button" data-component="button" data-prop-label="Save changes"
              data-prop-type="submit" data-prop-appearance="filled" data-prop-size="medium">Save changes</button>
    </form>
  </section>
</main>

<script>
(function () {
  var root = document.documentElement;
  var group = document.getElementById("theme");
  var segments = group.querySelectorAll(".segment");
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  var contrastQuery = window.matchMedia("(prefers-contrast: more)");
  var choice = "system";
  // High contrast already set by the host is kept when the theme changes.
  var hostContrast = (root.getAttribute("data-theme") || "").indexOf("hc-") === 0;

  function applyTheme() {
    var mode = choice === "system" ? (darkQuery.matches ? "dark" : "light") : choice;
    var high = hostContrast || contrastQuery.matches;
    root.setAttribute("data-theme", (high ? "hc-" : "") + mode);
  }

  segments.forEach(function (segment) {
    segment.addEventListener("click", function () {
      choice = segment.value;
      segments.forEach(function (s) { s.setAttribute("aria-pressed", String(s === segment)); });
      group.setAttribute("data-prop-value", choice);
      applyTheme();
    });
  });

  function onSystemChange() { if (choice === "system") applyTheme(); }
  darkQuery.addEventListener("change", onSystemChange);
  contrastQuery.addEventListener("change", applyTheme);

  // On load, a theme already set on <html> is left alone.
  if (!root.hasAttribute("data-theme")) applyTheme();

  document.querySelectorAll(".switch").forEach(function (input) {
    input.addEventListener("change", function () {
      input.closest(".switch-row").setAttribute("data-prop-checked", String(input.checked));
      // Connect the settings service here.
      document.dispatchEvent(new CustomEvent("settings:notification-change", {
        detail: { name: input.name, checked: input.checked }
      }));
    });
  });

  document.getElementById("profile").addEventListener("submit", function (event) {
    event.preventDefault();
    // Connect the profile service here.
    document.dispatchEvent(new CustomEvent("settings:profile-save", {
      detail: { displayName: document.getElementById("display-name").value }
    }));
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

## What's built
- **Theme:** a segmented control with Light, Dark and System, with System selected. A choice applies at once by setting `data-theme` on `<html>`. System follows the operating system, and high contrast is kept.
- **Theme on load:** the page leaves an existing `data-theme` alone, so it can show a theme that differs from the OS while System is selected.
- **Notifications:** three switch rows, each applying on toggle and independent of Save.
- **Profile:** the Display name field and a Save changes button.

## Not connected
- **Nothing is saved.** There is no backend, so a reload restores the defaults, including the theme.
- **Hooks:** the page fires `settings:notification-change` and `settings:profile-save` events for you to connect.
- **No feedback yet:** Save shows no success or error message, and switches have no pending or revert-on-failure state. Add these with the real service calls.
- **No name validation:** an empty display name is accepted, as no rule was given.

## Check these
- **Not rendered or tested:** I had no browser, so check layout, contrast and keyboard use in all four themes.
- **Switch size:** it uses `core.dimension` tokens (44 × 24, thumb 16). The `control.size.md.*` names don't say clearly enough which one is the track length or height.
- **Colour pairings:** the segmented track and pill and the off-state switch use tokens I chose from their names.
- **Partial component specs:** `segmented-control-segment`, `switch-control`, `field-label` and `divider` had no full entry. Their markup, and the segments' `value` and `label` props, are my assumptions.
- **Copy:** I wrote the three notification descriptions, assuming all are emails. Confirm they match what is actually sent.
=== END FILE ===