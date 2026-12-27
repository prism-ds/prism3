I've built the settings page below. I couldn't check it against Prism3 or open it in a browser, so **the token names and component ids are my guesses**. Please check those before using it.

=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  /* Fallbacks use system colors, so they follow the theme's color-scheme. */
  :root { color-scheme: light dark; }
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  /* Local aliases. Repeated on [data-theme] so nested themes resolve again.
     The --pds3-* names are unverified. */
  :root, [data-theme] {
    --ui-page: var(--pds3-color-background-primary, Canvas);
    --ui-surface: var(--pds3-color-background-secondary, Canvas);
    --ui-text: var(--pds3-color-text-primary, CanvasText);
    --ui-muted: var(--pds3-color-text-secondary, CanvasText);
    --ui-border: var(--pds3-color-border-primary, GrayText);
    --ui-action: var(--pds3-color-action-primary-background, CanvasText);
    --ui-on-action: var(--pds3-color-action-primary-text, Canvas);
    --ui-focus: var(--pds3-color-border-focus, Highlight);
  }

  * { box-sizing: border-box; }
  body, [data-theme] { background: var(--ui-page); color: var(--ui-text); }
  body {
    margin: 0;
    min-height: 100vh;
    font: var(--pds3-typography-body-medium, 400 1rem/1.5 system-ui, sans-serif);
  }
  main {
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--pds3-space-600, 2rem) var(--pds3-space-400, 1rem);
    display: grid;
    gap: var(--pds3-space-500, 1.5rem);
  }
  h1, h2 { margin: 0; }
  h1 { font: var(--pds3-typography-heading-large, 700 1.75rem/1.25 system-ui, sans-serif); }
  h2 { font: var(--pds3-typography-heading-small, 600 1.125rem/1.4 system-ui, sans-serif); }
  section {
    background: var(--ui-surface);
    border: 1px solid var(--ui-border);
    border-radius: var(--pds3-radius-medium, 0.5rem);
    padding: var(--pds3-space-500, 1.5rem);
  }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  legend { padding: 0; margin-bottom: 0.5rem; color: var(--ui-muted); }
  .radios { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
  .radio { display: flex; align-items: center; gap: 0.5rem; min-height: 2.75rem; cursor: pointer; }
  .radio input { width: 1.25rem; height: 1.25rem; margin: 0; accent-color: var(--ui-action); }

  .setting {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.75rem 0;
    border-top: 1px solid var(--ui-border);
  }
  h2 + .setting { border-top: 0; }
  .setting label { display: block; font-weight: 600; cursor: pointer; }
  .setting p { margin: 0; color: var(--ui-muted); }

  .switch {
    appearance: none;
    flex: none;
    position: relative;
    width: 2.75rem;
    height: 1.5rem;
    margin: 0;
    border: 2px solid var(--ui-text);
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
  }
  .switch::before {
    content: "";
    position: absolute;
    top: 0.125rem;
    left: 0.125rem;
    width: 1rem;
    height: 1rem;
    border-radius: 50%;
    background: var(--ui-text);
  }
  .switch:checked { background: var(--ui-action); border-color: var(--ui-action); }
  .switch:checked::before { background: var(--ui-on-action); transform: translateX(1.25rem); }

  form { display: grid; gap: 0.75rem; justify-items: start; margin-top: 1rem; }
  .field { display: grid; gap: 0.25rem; width: 100%; }
  .field input {
    width: 100%;
    min-height: 2.75rem;
    padding: 0 0.75rem;
    font: inherit;
    color: var(--ui-text);
    background: var(--ui-page);
    border: 1px solid var(--ui-border);
    border-radius: var(--pds3-radius-small, 0.25rem);
  }
  button {
    min-height: 2.75rem;
    padding: 0 1.25rem;
    font: inherit;
    font-weight: 600;
    color: var(--ui-on-action);
    background: var(--ui-action);
    border: 2px solid var(--ui-action);
    border-radius: var(--pds3-radius-small, 0.25rem);
    cursor: pointer;
  }
  input:focus-visible, button:focus-visible { outline: 3px solid var(--ui-focus); outline-offset: 2px; }
  #save-status { margin: 0; color: var(--ui-muted); }

  @media (forced-colors: active) {
    .switch { border-color: ButtonText; }
    .switch::before { background: ButtonText; }
    .switch:checked { background: Highlight; border-color: Highlight; }
    .switch:checked::before { background: HighlightText; }
    .switch, .switch::before { forced-color-adjust: none; }
  }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section aria-labelledby="appearance-title">
    <h2 id="appearance-title">Appearance</h2>
    <fieldset id="theme" data-component="radio-group" data-prop-label="Theme" data-prop-value="system">
      <legend>Theme</legend>
      <div class="radios">
        <label class="radio" data-component="radio" data-prop-value="light">
          <input type="radio" name="theme" value="light" autocomplete="off"> Light
        </label>
        <label class="radio" data-component="radio" data-prop-value="dark">
          <input type="radio" name="theme" value="dark" autocomplete="off"> Dark
        </label>
        <label class="radio" data-component="radio" data-prop-value="system">
          <input type="radio" name="theme" value="system" autocomplete="off" checked> System
        </label>
      </div>
    </fieldset>
  </section>

  <section aria-labelledby="notifications-title">
    <h2 id="notifications-title">Notifications</h2>

    <div class="setting">
      <div>
        <label for="news">Product news</label>
        <p id="news-help">Sends announcements about new features and updates.</p>
      </div>
      <input class="switch" type="checkbox" role="switch" id="news" aria-describedby="news-help" autocomplete="off"
             data-component="switch" data-prop-isSelected="false">
    </div>

    <div class="setting">
      <div>
        <label for="security">Security alerts</label>
        <p id="security-help">Sends a notice about new sign-ins and changes to your account.</p>
      </div>
      <input class="switch" type="checkbox" role="switch" id="security" aria-describedby="security-help" autocomplete="off" checked
             data-component="switch" data-prop-isSelected="true">
    </div>

    <div class="setting">
      <div>
        <label for="summary">Weekly summary</label>
        <p id="summary-help">Sends a recap of your account activity once a week.</p>
      </div>
      <input class="switch" type="checkbox" role="switch" id="summary" aria-describedby="summary-help" autocomplete="off" checked
             data-component="switch" data-prop-isSelected="true">
    </div>
  </section>

  <section aria-labelledby="profile-title">
    <h2 id="profile-title">Profile</h2>
    <form id="profile">
      <div class="field" data-component="text-field" data-prop-label="Display name" data-prop-value="Sam Rivera" data-prop-isRequired="true">
        <label for="display-name">Display name</label>
        <input id="display-name" name="displayName" type="text" value="Sam Rivera" autocomplete="name" required pattern=".*\S.*">
      </div>
      <button type="submit" data-component="button" data-prop-variant="primary" data-prop-type="submit">Save changes</button>
      <p id="save-status" role="status"></p>
    </form>
  </section>
</main>

<script>
  (function () {
    var root = document.documentElement;
    var dark = window.matchMedia("(prefers-color-scheme: dark)");
    var contrast = window.matchMedia("(prefers-contrast: more)");
    var group = document.getElementById("theme");
    var startedHighContrast = (root.getAttribute("data-theme") || "").indexOf("hc-") === 0;
    var choice = "system";

    function applyTheme() {
      var mode = choice === "system" ? (dark.matches ? "dark" : "light") : choice;
      var prefix = startedHighContrast || contrast.matches ? "hc-" : "";
      root.setAttribute("data-theme", prefix + mode);
    }

    // Keep a theme the host page has already set until something changes.
    if (!root.hasAttribute("data-theme")) applyTheme();

    group.addEventListener("change", function (event) {
      choice = event.target.value;
      group.setAttribute("data-prop-value", choice);
      applyTheme();
    });

    [dark, contrast].forEach(function (query) {
      query.addEventListener("change", function () {
        if (choice === "system") applyTheme();
      });
    });

    document.querySelectorAll(".switch").forEach(function (input) {
      input.addEventListener("change", function () {
        input.setAttribute("data-prop-isSelected", String(input.checked));
        // Connect the notification preference request here.
      });
    });

    var form = document.getElementById("profile");
    var status = document.getElementById("save-status");
    var name = document.getElementById("display-name");

    name.addEventListener("input", function () {
      name.parentElement.setAttribute("data-prop-value", name.value);
      status.textContent = "";
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      // Connect the profile save request here.
      status.textContent = "Not saved: saving isn't connected yet.";
    });
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

## What's built
- **Appearance:** Light, Dark and System radio buttons, with System selected. A choice changes `data-theme` on `<html>`.
- **Notifications:** three switches that flip immediately, with the starting states you gave.
- **Profile:** the Display name field and "Save changes" button. A blank name is rejected.
- **Themes:** a theme already set on `<html>` is kept on load. In high contrast, choosing a theme stays in high contrast.

## Not verified
- **Not run:** I had no browser, so none of the four themes, the layout or the script has been tested.
- **Token names:** only `color.text.primary` came from your message. The other `--pds3-*` colour, type, spacing and radius names are guesses.
- **Component ids and props:** `radio-group`, `radio`, `switch`, `text-field`, `button` and their props are also guesses, as I had no Prism3 reference.

## What to check
- A wrong token name silently uses a fallback, so the page may look plain or off-brand.
- If only one token of a background and text pair exists, contrast could be poor. Check the button and the switches that are on in all four themes.

## Not connected
- **Saving:** there is no backend, so nothing persists after a reload, including the theme.
- **Notifications:** the switches change on screen only.
- **Save button:** it shows "Not saved: saving isn't connected yet." Replace this when you add the save request.

## Copy to confirm
I wrote the line under each notification setting. Check that each matches what your product actually sends.
=== END FILE ===