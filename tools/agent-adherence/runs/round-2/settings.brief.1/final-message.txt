=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  /* color-scheme makes native controls and system-color fallbacks match the theme */
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  :root {
    color-scheme: light dark;
  }
  :root[data-theme="light"], :root[data-theme="hc-light"] { color-scheme: light; }
  :root[data-theme="dark"], :root[data-theme="hc-dark"] { color-scheme: dark; }

  /* Local aliases for Prism3 tokens. They are set on every themed element so nested themes resolve. */
  :root, [data-theme] {
    --page: var(--pds3-color-background-primary, Canvas);
    --inset: var(--pds3-color-background-secondary, Canvas);
    --text: var(--pds3-color-text-primary, CanvasText);
    --muted: var(--pds3-color-text-secondary, CanvasText);
    --line: var(--pds3-color-border-primary, GrayText);
    --action: var(--pds3-color-action-primary-default, LinkText);
    --on-action: var(--pds3-color-text-on-action, Canvas);
    --focus: var(--pds3-color-border-focus, var(--action));
    --danger: var(--pds3-color-text-danger, CanvasText);
    --radius: var(--pds3-radius-md, 8px);
  }

  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--page);
    color: var(--text);
    font: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif);
  }
  main { max-width: 40rem; margin: 0 auto; padding: 32px 16px 64px; }
  h1 { margin: 0 0 32px; font: var(--pds3-type-title-lg-max, 700 2rem/1.2 "DM Sans", system-ui, sans-serif); }
  section { padding: 24px 0; border-top: 1px solid var(--line); }
  h2 { margin: 0 0 16px; font: var(--pds3-type-title-sm-max, 700 1.25rem/1.3 "DM Sans", system-ui, sans-serif); }
  .label { font: var(--pds3-type-label-md-emphasis, 500 1rem/1.4 Inter, system-ui, sans-serif); }
  .help { display: block; color: var(--muted); font: var(--pds3-type-body-sm-default, 400 .875rem/1.5 Inter, system-ui, sans-serif); }

  input:focus-visible, button:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }

  /* Theme picker */
  fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
  legend { padding: 0; }
  .options { display: flex; flex-wrap: wrap; gap: 8px; }
  .option {
    display: flex; flex: 1 1 8rem; align-items: center; gap: 8px;
    min-height: 44px; padding: 8px 12px;
    border: 1px solid var(--line); border-radius: var(--radius);
    cursor: pointer;
  }
  .option:has(input:checked) { border-color: var(--action); box-shadow: inset 0 0 0 1px var(--action); }
  .option input { width: 20px; height: 20px; margin: 0; accent-color: var(--action); }

  /* Switches */
  .setting { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 0; }
  .setting label { display: block; cursor: pointer; }
  .switch {
    appearance: none; flex: none; position: relative;
    width: 44px; height: 24px; margin: 0;
    border: 2px solid var(--muted); border-radius: 999px;
    background: var(--inset); cursor: pointer;
  }
  .switch::before {
    content: ""; position: absolute; top: 3px; left: 3px;
    width: 14px; height: 14px; border-radius: 50%;
    background: var(--muted);
  }
  .switch:checked { background: var(--action); border-color: var(--action); }
  .switch:checked::before { left: 23px; background: var(--on-action); }
  @media (prefers-reduced-motion: no-preference) {
    .switch::before { transition: left .15s; }
  }
  @media (forced-colors: active) {
    .switch::before { background: CanvasText; }
    .switch:checked { background: Highlight; border-color: Highlight; }
    .switch:checked::before { background: HighlightText; }
    .option:has(input:checked) { outline: 2px solid Highlight; }
  }

  /* Profile */
  .field { display: block; margin-bottom: 16px; }
  .field label { display: block; margin-bottom: 4px; }
  .field input {
    width: 100%; min-height: 44px; padding: 8px 12px;
    border: 1px solid var(--muted); border-radius: var(--radius);
    background: var(--inset); color: var(--text); font: inherit;
  }
  .field input[aria-invalid="true"] { border-color: var(--danger); }
  .error { color: var(--danger); }
  button {
    min-height: 44px; min-width: 77px; padding: 8px 20px;
    border: 1px solid var(--action); border-radius: var(--radius);
    background: var(--action); color: var(--on-action);
    font: var(--pds3-type-label-md-emphasis, 500 1rem/1.4 Inter, system-ui, sans-serif);
    cursor: pointer;
  }
  .status { min-height: 1.5em; margin: 8px 0 0; color: var(--muted); }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section aria-labelledby="appearance-title">
    <h2 id="appearance-title">Appearance</h2>
    <fieldset data-component="radio-group" data-prop-label="Theme" data-prop-value="system">
      <legend class="label" style="margin-bottom:8px">Theme</legend>
      <div class="options">
        <label class="option" data-component="radio" data-prop-value="light">
          <input type="radio" name="theme" value="light"> Light
        </label>
        <label class="option" data-component="radio" data-prop-value="dark">
          <input type="radio" name="theme" value="dark"> Dark
        </label>
        <label class="option" data-component="radio" data-prop-value="system">
          <input type="radio" name="theme" value="system" checked> System
        </label>
      </div>
    </fieldset>
  </section>

  <section aria-labelledby="notifications-title">
    <h2 id="notifications-title">Notifications</h2>

    <div class="setting">
      <div>
        <label class="label" for="news">Product news</label>
        <span class="help" id="news-help">Sends announcements about new features and improvements.</span>
      </div>
      <input class="switch" type="checkbox" role="switch" id="news" aria-describedby="news-help"
             data-component="switch" data-prop-isSelected="false">
    </div>

    <div class="setting">
      <div>
        <label class="label" for="security">Security alerts</label>
        <span class="help" id="security-help">Sends a notice about new sign-ins and password changes.</span>
      </div>
      <input class="switch" type="checkbox" role="switch" id="security" aria-describedby="security-help" checked
             data-component="switch" data-prop-isSelected="true">
    </div>

    <div class="setting">
      <div>
        <label class="label" for="weekly">Weekly summary</label>
        <span class="help" id="weekly-help">Sends a recap of your account activity once a week.</span>
      </div>
      <input class="switch" type="checkbox" role="switch" id="weekly" aria-describedby="weekly-help" checked
             data-component="switch" data-prop-isSelected="true">
    </div>
  </section>

  <section aria-labelledby="profile-title">
    <h2 id="profile-title">Profile</h2>
    <form id="profile" novalidate>
      <div class="field" data-component="text-field" data-prop-label="Display name" data-prop-value="Sam Rivera">
        <label class="label" for="name">Display name</label>
        <input type="text" id="name" name="displayName" value="Sam Rivera" autocomplete="name" required>
        <span class="help error" id="name-error" hidden>Enter a display name.</span>
      </div>
      <button type="submit" data-component="button">Save changes</button>
      <p class="status" id="status" role="status"></p>
    </form>
  </section>
</main>

<script>
(function () {
  var root = document.documentElement;
  var dark = window.matchMedia("(prefers-color-scheme: dark)");
  var contrast = window.matchMedia("(prefers-contrast: more)");
  var choice = "system";
  // A data-theme already on <html> belongs to the host, so leave it until the person picks.
  var hostSet = root.hasAttribute("data-theme");
  var hostContrast = (root.getAttribute("data-theme") || "").indexOf("hc-") === 0;

  function applyTheme() {
    var mode = choice === "system" ? (dark.matches ? "dark" : "light") : choice;
    var high = hostContrast || contrast.matches;
    root.setAttribute("data-theme", (high ? "hc-" : "") + mode);
  }

  if (!hostSet) applyTheme();

  function followSystem() {
    if (choice === "system" && !hostSet) applyTheme();
  }
  dark.addEventListener("change", followSystem);
  contrast.addEventListener("change", followSystem);

  var group = document.querySelector('[data-component="radio-group"]');
  group.addEventListener("change", function (event) {
    choice = event.target.value;
    hostSet = false;
    group.setAttribute("data-prop-value", choice);
    applyTheme();
  });

  document.querySelectorAll(".switch").forEach(function (input) {
    input.addEventListener("change", function () {
      input.setAttribute("data-prop-isSelected", String(input.checked));
      // Connect to the notification preferences API here.
    });
  });

  var form = document.getElementById("profile");
  var name = document.getElementById("name");
  var error = document.getElementById("name-error");
  var status = document.getElementById("status");

  name.addEventListener("input", function () {
    name.parentElement.setAttribute("data-prop-value", name.value);
    name.removeAttribute("aria-invalid");
    name.removeAttribute("aria-describedby");
    error.hidden = true;
    status.textContent = "";
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!name.value.trim()) {
      name.setAttribute("aria-invalid", "true");
      name.setAttribute("aria-describedby", "name-error");
      error.hidden = false;
      status.textContent = "";
      name.focus();
      return;
    }
    // Connect to the profile API here.
    status.textContent = "Display name updated on this page only.";
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

**Built:** a "Settings" page with a Light / Dark / System theme picker (System selected), three notification switches that change at once, and a Display name field with a "Save changes" button.

**Theme behavior:** a `data-theme` already set on `<html>` is kept until someone picks a theme. System follows the device's light or dark setting. High contrast is kept if the page opened in it or the device asks for more contrast.

**Not verified**
- I haven't run or viewed the page, so none of the four themes has been checked visually or for contrast.
- **Token names:** the brief and `design.md` confirm only some of them, such as `color.text.primary`, `color.background.secondary` and `color.border.primary`. The action, on-action, secondary text, focus, danger, radius and typography names are my guesses. Check these against the stylesheet. A wrong name falls back to a system color or a fixed value, so the page may look off-brand without obviously breaking.
- **Component ids and props:** I had no component list. `radio-group`, `radio`, `switch`, `text-field`, `button` and their props (`label`, `value`, `isSelected`) are guesses. I set no button variant.

**Limits**
- **Nothing is saved.** There is no API, so choices reset on reload. The code marks where to connect notifications and profile saving.
- **Descriptions:** I wrote the line under each notification setting. Confirm that each matches what the product really sends.
- **Spacing and fonts:** spacing uses fixed pixel values, not tokens. The page doesn't load web fonts itself.
=== END FILE ===