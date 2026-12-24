I've built the Settings page with all three sections. I couldn't run or view it here, so its layout and its contrast in the four themes are untested.

=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<script>
  // Runs before first paint so a saved theme doesn't flash.
  (function () {
    var root = document.documentElement;
    var KEY = "settings.theme";
    var hostTheme = root.getAttribute("data-theme");
    var hostHighContrast = /^hc-/.test(hostTheme || "");
    var dark = window.matchMedia("(prefers-color-scheme: dark)");
    var contrast = window.matchMedia("(prefers-contrast: more)");
    var stored = null;
    try { stored = localStorage.getItem(KEY); } catch (e) {}
    if (["light", "dark", "system"].indexOf(stored) === -1) stored = null;
    var choice = stored || "system";

    function apply() {
      var mode = choice === "system" ? (dark.matches ? "dark" : "light") : choice;
      var hc = hostHighContrast || contrast.matches;
      root.setAttribute("data-theme", (hc ? "hc-" : "") + mode);
    }

    // With nothing saved, a theme already set on <html> is left as it is.
    if (stored || !hostTheme) apply();

    function follow() { if (choice === "system") apply(); }
    dark.addEventListener("change", follow);
    contrast.addEventListener("change", follow);

    window.themeSetting = {
      get: function () { return choice; },
      set: function (next) {
        choice = next;
        apply();
        try { localStorage.setItem(KEY, next); } catch (e) {}
      }
    };
  })();
</script>
<style>
  [data-theme] { color: var(--pds3-color-text-primary); }
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    min-block-size: 100vh;
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }
  main {
    max-inline-size: var(--pds3-container-narrow);
    margin-inline: auto;
    padding: var(--pds3-space-600) var(--pds3-space-300);
  }
  h1, h2, p { margin: 0; }
  h1 { font: var(--pds3-type-title-lg-max); margin-block-end: var(--pds3-space-500); }
  h2 { font: var(--pds3-type-title-xs-max); margin-block-end: var(--pds3-space-300); }

  hr {
    border: 0;
    border-block-start: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary);
    margin: var(--pds3-space-500) 0;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Segmented control */
  .field-label { display: block; font: var(--pds3-type-label-md-emphasis); margin-block-end: var(--pds3-space-100); }

  .segmented {
    --pad: var(--pds3-space-050);
    --index: 2;
    position: relative;
    display: inline-grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    min-inline-size: min(100%, calc(var(--pds3-size-md-height) * 7));
    padding: var(--pad);
    background: var(--pds3-color-background-tertiary);
    border-radius: var(--pds3-radius-md);
  }
  .segmented::before {
    content: "";
    position: absolute;
    inset-block: var(--pad);
    left: var(--pad);
    inline-size: calc((100% - 2 * var(--pad)) / 3);
    background: var(--pds3-color-foreground-raised);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-primary);
    border-radius: var(--pds3-radius-sm);
    transform: translateX(calc(var(--index) * 100%));
    transition-property: transform;
    transition-duration: var(--pds3-motion-preset-move-duration);
    transition-timing-function: var(--pds3-motion-preset-move-easing);
  }
  .segment {
    position: relative;
    min-block-size: calc(var(--pds3-size-md-height) - 2 * var(--pad));
    padding: 0 var(--pds3-space-200);
    border: 0;
    border-radius: var(--pds3-radius-sm);
    background: transparent;
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-label-md-default);
    cursor: pointer;
  }
  .segment[aria-pressed="true"] { font: var(--pds3-type-label-md-emphasis); }
  .segment[aria-pressed="false"]:hover { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .segment[aria-pressed="false"]:active { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); }

  /* Switch rows */
  .switch-list { list-style: none; margin: 0; padding: 0; }
  .switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--pds3-space-300);
    min-block-size: var(--pds3-size-md-height);
    padding-block: var(--pds3-space-150);
    cursor: pointer;
  }
  .switch-text { display: grid; gap: var(--pds3-space-050); min-inline-size: 0; }
  .switch-label { font: var(--pds3-type-label-md-emphasis); }
  .switch-description { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-secondary); }

  .switch-control { position: relative; flex: none; display: inline-flex; }
  .switch-control input {
    appearance: none;
    margin: 0;
    inline-size: var(--pds3-control-size-md-width);
    block-size: var(--pds3-control-size-md-track);
    border: var(--pds3-border-width-thick) solid var(--pds3-color-interactive-neutral-indicator-rest);
    border-radius: var(--pds3-radius-capsule);
    background: transparent;
    cursor: pointer;
    transition-property: background-color, border-color;
    transition-duration: var(--pds3-motion-preset-move-duration);
    transition-timing-function: var(--pds3-motion-preset-move-easing);
  }
  .thumb {
    position: absolute;
    top: 50%;
    left: var(--pds3-control-size-md-inset);
    inline-size: var(--pds3-control-size-md-thumb);
    block-size: var(--pds3-control-size-md-thumb);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-interactive-neutral-indicator-rest);
    transform: translateY(-50%);
    pointer-events: none;
    transition-property: left, background-color;
    transition-duration: var(--pds3-motion-preset-move-duration);
    transition-timing-function: var(--pds3-motion-preset-move-easing);
  }
  .switch-row:hover input:not(:checked) { border-color: var(--pds3-color-interactive-neutral-indicator-hover); }
  .switch-row:hover input:not(:checked) + .thumb { background: var(--pds3-color-interactive-neutral-indicator-hover); }
  .switch-control input:checked {
    background: var(--pds3-color-interactive-primary-fill-rest);
    border-color: var(--pds3-color-interactive-primary-fill-rest);
  }
  .switch-row:hover input:checked {
    background: var(--pds3-color-interactive-primary-fill-hover);
    border-color: var(--pds3-color-interactive-primary-fill-hover);
  }
  .switch-control input:checked + .thumb {
    left: calc(100% - var(--pds3-control-size-md-thumb) - var(--pds3-control-size-md-inset));
    background: var(--pds3-color-interactive-primary-on-fill);
  }

  /* Profile */
  form { display: grid; justify-items: start; gap: var(--pds3-space-300); }
  .text-field { inline-size: 100%; max-inline-size: calc(var(--pds3-size-md-height) * 9); }
  .text-field input {
    inline-size: 100%;
    min-block-size: var(--pds3-size-md-height);
    padding: 0 var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    font: var(--pds3-type-body-md-default);
  }
  .text-field input:hover { border-color: var(--pds3-color-field-border-hover); }
  .text-field[data-prop-validation="error"] input { border-color: var(--pds3-color-border-danger); }
  .text-field[data-prop-validation="success"] input { border-color: var(--pds3-color-border-success); }
  .text-field input:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .text-field[data-prop-validation="error"] input:focus-visible { outline-color: var(--pds3-color-border-danger); }
  .text-field[data-prop-validation="success"] input:focus-visible { outline-color: var(--pds3-color-border-success); }

  .field-message {
    display: flex;
    align-items: center;
    gap: var(--pds3-space-075);
    margin-block-start: var(--pds3-space-075);
    font: var(--pds3-type-caption-lg-default);
  }
  .field-message[hidden] { display: none; }
  .text-field[data-prop-validation="error"] .field-message { color: var(--pds3-color-text-danger); }
  .text-field[data-prop-validation="success"] .field-message { color: var(--pds3-color-text-success); }
  .field-message svg { flex: none; inline-size: var(--pds3-icon-size-xs); block-size: var(--pds3-icon-size-xs); }

  .button {
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: 104px;
    padding: 0 var(--pds3-space-250);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition-property: background-color, transform;
    transition-duration: var(--pds3-motion-preset-state-duration);
    transition-timing-function: var(--pds3-motion-preset-state-easing);
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active { background: var(--pds3-color-interactive-primary-fill-pressed); transform: scale(0.98); }

  .segment:focus-visible,
  .switch-control input:focus-visible,
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .segmented::before { transition: none; }
    .thumb { transition-property: background-color; }
    .thumb, .switch-control input { transition-duration: var(--pds3-motion-preset-move-duration-reduced); }
    .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button:active { transform: none; }
  }

  @media (forced-colors: active) {
    .segmented { border: 1px solid CanvasText; }
    .segmented::before { display: none; }
    .segment[aria-pressed="true"] { forced-color-adjust: none; background: Highlight; color: HighlightText; }
    .thumb { forced-color-adjust: none; background: CanvasText; }
    .switch-control input:checked { forced-color-adjust: none; background: Highlight; border-color: Highlight; }
    .switch-control input:checked + .thumb { background: HighlightText; }
  }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section aria-labelledby="appearance-heading">
    <h2 id="appearance-heading">Appearance</h2>
    <span class="field-label" id="theme-label" data-component="field-label">Theme</span>
    <div class="segmented" role="group" aria-labelledby="theme-label"
         data-component="segmented-control"
         data-prop-label="Theme"
         data-prop-behavior="view"
         data-prop-defaultValue="system">
      <button type="button" class="segment" data-component="segmented-control-segment" data-theme-choice="light" aria-pressed="false">Light</button>
      <button type="button" class="segment" data-component="segmented-control-segment" data-theme-choice="dark" aria-pressed="false">Dark</button>
      <button type="button" class="segment" data-component="segmented-control-segment" data-theme-choice="system" aria-pressed="true">System</button>
    </div>
  </section>

  <hr data-component="divider">

  <section aria-labelledby="notifications-heading">
    <h2 id="notifications-heading">Notifications</h2>
    <ul class="switch-list">
      <li>
        <label class="switch-row" data-component="switch-row"
               data-prop-label="Product news"
               data-prop-description="Sends announcements about new features and updates."
               data-prop-checked="false">
          <span class="switch-text">
            <span class="switch-label" id="news-label">Product news</span>
            <span class="switch-description" id="news-description">Sends announcements about new features and updates.</span>
          </span>
          <span class="switch-control" data-component="switch-control">
            <input type="checkbox" role="switch" name="productNews" autocomplete="off" aria-labelledby="news-label" aria-describedby="news-description">
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </label>
      </li>
      <li>
        <label class="switch-row" data-component="switch-row"
               data-prop-label="Security alerts"
               data-prop-description="Sends a warning about new sign-ins and password changes."
               data-prop-checked="true">
          <span class="switch-text">
            <span class="switch-label" id="security-label">Security alerts</span>
            <span class="switch-description" id="security-description">Sends a warning about new sign-ins and password changes.</span>
          </span>
          <span class="switch-control" data-component="switch-control">
            <input type="checkbox" role="switch" name="securityAlerts" autocomplete="off" checked aria-labelledby="security-label" aria-describedby="security-description">
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </label>
      </li>
      <li>
        <label class="switch-row" data-component="switch-row"
               data-prop-label="Weekly summary"
               data-prop-description="Sends a recap of your account activity once a week."
               data-prop-checked="true">
          <span class="switch-text">
            <span class="switch-label" id="summary-label">Weekly summary</span>
            <span class="switch-description" id="summary-description">Sends a recap of your account activity once a week.</span>
          </span>
          <span class="switch-control" data-component="switch-control">
            <input type="checkbox" role="switch" name="weeklySummary" autocomplete="off" checked aria-labelledby="summary-label" aria-describedby="summary-description">
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </label>
      </li>
    </ul>
  </section>

  <hr data-component="divider">

  <section aria-labelledby="profile-heading">
    <h2 id="profile-heading">Profile</h2>
    <form id="profile-form" novalidate>
      <div class="text-field" id="name-field" data-component="text-field"
           data-prop-label="Display name"
           data-prop-defaultValue="Sam Rivera"
           data-prop-name="displayName"
           data-prop-autoComplete="name">
        <label class="field-label" for="display-name" data-component="field-label">Display name</label>
        <input id="display-name" name="displayName" type="text" value="Sam Rivera" autocomplete="name" dir="auto">
        <div class="field-message" id="name-message" data-component="field-message" hidden>
          <svg data-component="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="8" cy="8" r="6.5"></circle>
            <path id="name-message-glyph" d=""></path>
          </svg>
          <span id="name-message-text"></span>
        </div>
      </div>
      <button type="submit" class="button" data-component="button"
              data-prop-label="Save changes"
              data-prop-type="submit">Save changes</button>
    </form>
    <p class="visually-hidden" role="status" id="announcer"></p>
  </section>
</main>

<script>
  (function () {
    function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    function write(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } }

    // Theme
    var segmented = document.querySelector(".segmented");
    var segments = Array.prototype.slice.call(segmented.querySelectorAll(".segment"));
    function showTheme() {
      segments.forEach(function (button, index) {
        var selected = button.getAttribute("data-theme-choice") === window.themeSetting.get();
        button.setAttribute("aria-pressed", String(selected));
        if (selected) segmented.style.setProperty("--index", index);
      });
    }
    segments.forEach(function (button) {
      button.addEventListener("click", function () {
        window.themeSetting.set(button.getAttribute("data-theme-choice"));
        showTheme();
      });
    });
    showTheme();

    // Notifications: each takes effect as soon as it is flipped
    document.querySelectorAll('input[role="switch"]').forEach(function (input) {
      var key = "settings." + input.name;
      var row = input.closest(".switch-row");
      var stored = read(key);
      if (stored !== null) input.checked = stored === "true";
      row.setAttribute("data-prop-checked", String(input.checked));
      input.addEventListener("change", function () {
        row.setAttribute("data-prop-checked", String(input.checked));
        write(key, String(input.checked));
      });
    });

    // Profile
    var form = document.getElementById("profile-form");
    var field = document.getElementById("name-field");
    var input = document.getElementById("display-name");
    var message = document.getElementById("name-message");
    var announcer = document.getElementById("announcer");

    var saved = read("settings.displayName");
    if (saved) input.value = saved;

    function setStatus(status, text) {
      announcer.textContent = "";
      if (status === "default") {
        field.removeAttribute("data-prop-validation");
        field.removeAttribute("data-prop-showMessage");
        field.removeAttribute("data-prop-validationMessage");
        input.removeAttribute("aria-describedby");
        input.removeAttribute("aria-invalid");
        message.hidden = true;
        return;
      }
      field.setAttribute("data-prop-validation", status);
      field.setAttribute("data-prop-showMessage", "true");
      field.setAttribute("data-prop-validationMessage", text);
      input.setAttribute("aria-describedby", "name-message");
      if (status === "error") input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
      document.getElementById("name-message-glyph").setAttribute("d",
        status === "error" ? "M8 4.5v4M8 11v.5" : "M5 8.2l2 2 4-4.2");
      document.getElementById("name-message-text").textContent = text;
      message.hidden = false;
    }

    function validate() {
      var ok = input.value.trim() !== "";
      if (ok) setStatus("default");
      else setStatus("error", "Enter a display name.");
      return ok;
    }

    input.addEventListener("blur", function () {
      if (input.value.trim() === "") validate();
    });
    input.addEventListener("input", function () {
      if (field.getAttribute("data-prop-validation") === "error") validate();
      else setStatus("default");
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validate()) { input.focus(); return; }
      input.value = input.value.trim();
      if (write("settings.displayName", input.value)) {
        setStatus("success", "Display name saved.");
        announcer.textContent = "Display name saved.";
      } else {
        setStatus("error", "Couldn't save your display name. Try again.");
        announcer.textContent = "Couldn't save your display name. Try again.";
      }
    });
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

## What's built
- **Appearance:** a segmented control with Light, Dark and System. System is selected by default, and a choice applies at once. High contrast is kept when switching.
- **Notifications:** three switch rows that apply as soon as they're flipped, each with a one-line description.
- **Profile:** the "Display name" field and "Save changes" button. An empty name shows an error, and a successful save shows a confirmation.

## Not tested
I had no browser, so I haven't rendered or run the page. Layout, contrast in the four themes, keyboard use and screen reader output all need checking.

## Limits
- **No server:** settings are saved only in this browser (`localStorage`). No notification preference or name reaches an account. Connect these to your API before release, and add failure handling for the switches (revert and show a message).
- **Theme on first load:** if nothing is saved and `<html>` already has `data-theme`, the page keeps it, even if the operating system setting differs. System starts following the operating system when it changes or when the person clicks System. If your app sets `data-theme` only as a placeholder default, this should be changed.
- **Saved theme:** a saved choice replaces the `data-theme` on `<html>` at the next load.

## Assumptions to check
- **Descriptions:** I wrote the three notification descriptions. Confirm they match what you actually send.
- **Incomplete component entries:** I didn't have the full entries for `segmented-control-segment`, `switch-control`, `field-label`, `field-message`, `icon` or `divider`. They're marked with `data-component` but no props.
- **Token use:** I inferred the switch dimensions (`control.size.md.*`) and several color pairings from token names.
- **Brand settings:** corner radius (`radius.md`) and button label weight are my choices or the defaults. The button's 104px minimum width is hard-coded.
- **Icon:** the message icon is a hand-drawn stand-in for the Prism3 icon set.
=== END FILE ===