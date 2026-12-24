=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }

  /* Repaint wherever a theme is set, so nested themes resolve too */
  :where(html, body, [data-theme]) {
    background-color: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  :where([data-theme="light"], [data-theme="hc-light"]) { color-scheme: light; }
  :where([data-theme="dark"], [data-theme="hc-dark"]) { color-scheme: dark; }

  body { margin: 0; font: var(--pds3-type-body-md-default); }

  main {
    max-inline-size: var(--pds3-container-narrow);
    margin-inline: auto;
    padding: var(--pds3-space-400) var(--pds3-space-200);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--pds3-space-400);
  }
  h1, h2, p { margin: 0; overflow-wrap: anywhere; }
  h1 { font: var(--pds3-type-title-lg-max); }
  h2 { font: var(--pds3-type-title-xs-max); }
  section { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--pds3-space-200); }
  hr {
    inline-size: 100%;
    margin: 0;
    border: 0;
    border-block-start: var(--pds3-border-width-hairline) solid var(--pds3-color-border-secondary);
  }
  .field-label { font: var(--pds3-type-label-sm-emphasis); color: var(--pds3-color-text-primary); }
  .stack { display: grid; gap: var(--pds3-space-100); justify-items: start; }

  /* Segmented control */
  .segmented {
    display: inline-grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    max-inline-size: 100%;
    background: var(--pds3-color-background-secondary);
    border-radius: var(--pds3-radius-md);
  }
  .segment {
    position: relative;
    isolation: isolate;
    display: grid;
    place-content: center;
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: 0;
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: 0;
    background: transparent;
    color: var(--pds3-color-text-secondary);
    font: var(--pds3-type-label-md-default);
    overflow-wrap: anywhere;
    cursor: pointer;
  }
  .segment::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: var(--pds3-space-050);
    border-radius: var(--pds3-radius-sm);
    transition: background-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  /* Reserves the bold width, so selecting never shifts the row */
  .segment::after {
    content: attr(data-text);
    content: attr(data-text) / "";
    block-size: 0;
    visibility: hidden;
    overflow: hidden;
    font: var(--pds3-type-label-md-emphasis);
  }
  .segment:hover { color: var(--pds3-color-text-primary); }
  .segment:hover::before { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .segment:active::before { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); }
  .segment[aria-pressed="true"] { color: var(--pds3-color-text-primary); font: var(--pds3-type-label-md-emphasis); }
  .segment[aria-pressed="true"]::before { background: var(--pds3-color-background-primary); }
  .segment:focus-visible { outline: none; }
  .segment:focus-visible::before {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
  }

  /* Switch rows */
  .rows { display: grid; gap: var(--pds3-space-100); }
  .switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--pds3-space-200);
    min-block-size: var(--pds3-size-md-min-height);
    padding-block: var(--pds3-space-100);
    cursor: pointer;
  }
  .switch-text { display: grid; min-inline-size: 0; overflow-wrap: anywhere; }
  .switch-label { font: var(--pds3-type-label-md-default); }
  .description { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-secondary); }

  .switch {
    --height: var(--pds3-control-size-md-height);
    --width: var(--pds3-control-size-md-width);
    --inset: var(--pds3-control-size-md-inset);
    --edge: var(--pds3-border-width-hairline);
    --thumb: calc(var(--height) - 2 * var(--inset));
    appearance: none;
    position: relative;
    flex: none;
    inline-size: var(--width);
    block-size: var(--height);
    margin: 0;
    border: var(--edge) solid var(--pds3-color-border-tertiary);
    border-radius: var(--pds3-radius-capsule);
    background: var(--pds3-color-background-primary);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing),
      border-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing);
  }
  .switch::before {
    content: "";
    position: absolute;
    inset-block-start: calc(var(--inset) - var(--edge));
    inset-inline-start: calc(var(--inset) - var(--edge));
    inline-size: var(--thumb);
    block-size: var(--thumb);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-border-tertiary);
    transition: inset-inline-start var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing);
  }
  .switch:checked {
    background: var(--pds3-color-interactive-primary-fill-rest);
    border-color: var(--pds3-color-interactive-primary-fill-rest);
  }
  .switch:checked::before {
    inset-inline-start: calc(var(--width) - var(--thumb) - var(--inset) - var(--edge));
    background: var(--pds3-color-interactive-primary-on-fill);
  }
  .switch-row:hover .switch:checked {
    background: var(--pds3-color-interactive-primary-fill-hover);
    border-color: var(--pds3-color-interactive-primary-fill-hover);
  }
  .switch-row:hover .switch:not(:checked) { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .switch-row:active .switch:checked {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    border-color: var(--pds3-color-interactive-primary-fill-pressed);
  }
  .switch-row:active .switch:not(:checked) { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); }
  .switch-row .switch[aria-invalid="true"] { border-color: var(--pds3-color-border-danger); }
  .switch:focus-visible, .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Text field */
  form { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--pds3-space-200); justify-items: start; }
  .text-field { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--pds3-space-100); inline-size: 100%; }
  .input {
    inline-size: 100%;
    min-block-size: max(var(--pds3-size-md-height), var(--pds3-size-md-min-height));
    padding: var(--pds3-space-100) var(--pds3-space-150);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    font: var(--pds3-type-body-md-default);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .input:hover { border-color: var(--pds3-color-field-border-hover); }
  .input:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  /* Button */
  .button {
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: calc(var(--pds3-size-md-height) * 2.25);
    min-inline-size: round(up, calc(var(--pds3-size-md-height) * 2.25), 8px);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      scale var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    scale: 0.98;
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }

  /* Field message */
  .message { font: var(--pds3-type-caption-md-default); }
  .message:empty { position: absolute; }
  .message[data-prop-status="success"] { color: var(--pds3-color-text-success); }
  .message[data-prop-status="error"] { color: var(--pds3-color-text-danger); }

  @media (prefers-reduced-motion: reduce) {
    .segment::before, .input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .switch { transition-duration: var(--pds3-motion-preset-move-duration-reduced); }
    .switch::before { transition: none; }
    .button { transition: background-color var(--pds3-motion-preset-state-duration-reduced) var(--pds3-motion-preset-state-easing); }
    .button:active { scale: none; transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
  }

  @media (forced-colors: active) {
    .segment[aria-pressed="true"]::before { border: var(--pds3-border-width-thick) solid Highlight; }
    .switch::before { background: CanvasText; }
    .switch:checked { background: Highlight; border-color: Highlight; }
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
    <div class="stack">
      <span class="field-label" id="theme-label" data-component="field-label">Theme</span>
      <div class="segmented" role="group" aria-labelledby="theme-label"
           data-component="segmented-control" data-prop-label="Theme" data-prop-behavior="view" data-prop-value="system">
        <button type="button" class="segment" aria-pressed="false" data-text="Light" data-theme-choice="light"
                data-component="segmented-control-segment" data-prop-label="Light" data-prop-value="light">Light</button>
        <button type="button" class="segment" aria-pressed="false" data-text="Dark" data-theme-choice="dark"
                data-component="segmented-control-segment" data-prop-label="Dark" data-prop-value="dark">Dark</button>
        <button type="button" class="segment" aria-pressed="true" data-text="System" data-theme-choice="system"
                data-component="segmented-control-segment" data-prop-label="System" data-prop-value="system">System</button>
      </div>
    </div>
  </section>

  <hr data-component="divider">

  <section aria-labelledby="notifications-heading">
    <h2 id="notifications-heading">Notifications</h2>
    <div class="rows">
      <div>
        <label class="switch-row" data-component="switch-row" data-prop-label="Product news"
               data-prop-description="New features and product updates." data-prop-checked="false">
          <span class="switch-text">
            <span class="switch-label" id="news-label">Product news</span>
            <span class="description" id="news-description">New features and product updates.</span>
          </span>
          <input class="switch" type="checkbox" role="switch" name="productNews" autocomplete="off"
                 aria-labelledby="news-label" aria-describedby="news-description news-message" data-component="switch-control">
        </label>
        <p class="message" id="news-message" role="status"></p>
      </div>
      <div>
        <label class="switch-row" data-component="switch-row" data-prop-label="Security alerts"
               data-prop-description="Sign-in and password change alerts." data-prop-checked="true">
          <span class="switch-text">
            <span class="switch-label" id="security-label">Security alerts</span>
            <span class="description" id="security-description">Sign-in and password change alerts.</span>
          </span>
          <input class="switch" type="checkbox" role="switch" name="securityAlerts" autocomplete="off" checked
                 aria-labelledby="security-label" aria-describedby="security-description security-message" data-component="switch-control">
        </label>
        <p class="message" id="security-message" role="status"></p>
      </div>
      <div>
        <label class="switch-row" data-component="switch-row" data-prop-label="Weekly summary"
               data-prop-description="A weekly digest of your activity." data-prop-checked="true">
          <span class="switch-text">
            <span class="switch-label" id="summary-label">Weekly summary</span>
            <span class="description" id="summary-description">A weekly digest of your activity.</span>
          </span>
          <input class="switch" type="checkbox" role="switch" name="weeklySummary" autocomplete="off" checked
                 aria-labelledby="summary-label" aria-describedby="summary-description summary-message" data-component="switch-control">
        </label>
        <p class="message" id="summary-message" role="status"></p>
      </div>
    </div>
  </section>

  <hr data-component="divider">

  <section aria-labelledby="profile-heading">
    <h2 id="profile-heading">Profile</h2>
    <form id="profile-form">
      <div class="text-field" data-component="text-field" data-prop-label="Display name"
           data-prop-defaultValue="Sam Rivera" data-prop-name="displayName" data-prop-autoComplete="name" data-prop-id="display-name">
        <label class="field-label" for="display-name" data-component="field-label">Display name</label>
        <input class="input" id="display-name" name="displayName" type="text" value="Sam Rivera" autocomplete="name" dir="auto">
      </div>
      <button class="button" type="submit" data-component="button" data-prop-label="Save changes"
              data-prop-type="submit">Save changes</button>
      <p class="message" id="profile-message" role="status"></p>
    </form>
  </section>
</main>

<script>
(() => {
  // Replace these two with real requests. They should reject when a save fails.
  async function saveSetting(name, value) {}
  async function saveProfile(displayName) {}

  function showMessage(element, status, text) {
    element.setAttribute('data-component', 'field-message');
    element.setAttribute('data-prop-status', status);
    element.textContent = text;
  }
  function clearMessage(element) {
    element.removeAttribute('data-component');
    element.removeAttribute('data-prop-status');
    element.textContent = '';
  }

  // Theme. A data-theme already on <html> is left alone until the person picks one.
  const root = document.documentElement;
  const prefersDark = matchMedia('(prefers-color-scheme: dark)');
  const prefersContrast = matchMedia('(prefers-contrast: more)');
  const openedInHighContrast = (root.getAttribute('data-theme') || '').startsWith('hc-');
  const control = document.querySelector('[data-component="segmented-control"]');
  const segments = control.querySelectorAll('[data-theme-choice]');
  let choice = 'system';

  function applyTheme() {
    const mode = choice === 'system' ? (prefersDark.matches ? 'dark' : 'light') : choice;
    const high = prefersContrast.matches || openedInHighContrast;
    root.setAttribute('data-theme', (high ? 'hc-' : '') + mode);
  }

  segments.forEach(segment => segment.addEventListener('click', () => {
    choice = segment.dataset.themeChoice;
    segments.forEach(other => other.setAttribute('aria-pressed', String(other === segment)));
    control.setAttribute('data-prop-value', choice);
    applyTheme();
  }));
  [prefersDark, prefersContrast].forEach(query => query.addEventListener('change', () => {
    if (choice === 'system') applyTheme();
  }));
  if (!root.hasAttribute('data-theme')) applyTheme();

  // Notifications: apply at once, revert and say so if the save fails
  document.querySelectorAll('.switch').forEach(input => {
    const row = input.closest('.switch-row');
    const message = row.nextElementSibling;
    let busy = false;

    input.addEventListener('click', event => { if (busy) event.preventDefault(); });
    input.addEventListener('change', async () => {
      const wanted = input.checked;
      busy = true;
      input.removeAttribute('aria-invalid');
      row.removeAttribute('data-prop-validation');
      clearMessage(message);
      row.setAttribute('data-prop-checked', String(wanted));
      try {
        await saveSetting(input.name, wanted);
      } catch {
        input.checked = !wanted;
        input.setAttribute('aria-invalid', 'true');
        row.setAttribute('data-prop-checked', String(!wanted));
        row.setAttribute('data-prop-validation', 'error');
        const label = row.getAttribute('data-prop-label').toLowerCase();
        showMessage(message, 'error', `Couldn't turn ${wanted ? 'on' : 'off'} ${label}. Try again.`);
      } finally {
        busy = false;
      }
    });
  });

  // Profile
  const form = document.getElementById('profile-form');
  const name = document.getElementById('display-name');
  const profileMessage = document.getElementById('profile-message');
  let saving = false;

  name.addEventListener('input', () => clearMessage(profileMessage));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (saving) return;
    saving = true;
    clearMessage(profileMessage);
    try {
      await saveProfile(name.value);
      showMessage(profileMessage, 'success', 'Changes saved.');
    } catch {
      showMessage(profileMessage, 'error', "Couldn't save your changes. Try again.");
    } finally {
      saving = false;
    }
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

I built the page with a three-option theme control, three switch rows and a display name form. I had no browser or tools, so **none of it has been rendered or checked**.

## Behavior to know about
- **Theme:** Light, Dark and System change `data-theme` on `<html>`. System follows the device's color and contrast settings. On load, an existing `data-theme` is left as it is, even though System is selected.
- **Not saved:** `saveSetting` and `saveProfile` are empty placeholders, so nothing persists. "Changes saved." appears even so. Connect both before release. The theme choice also resets on reload.
- **Copy:** I wrote the three notification descriptions and the save and error messages. Check them against what the product really sends.

## Not built or incomplete
- **Cards:** Prism3 has no card component yet, so sections are separated by headings and dividers.
- **Message icons:** I had no icon artwork, so status messages are text only.
- **Letter spacing:** I was not told which spacing each type style uses, so I set none.

## Ledger
**Used:** `segmented-control`, `segmented-control-segment`, `switch-row`, `switch-control`, `text-field`, `field-label`, `field-message`, `button`, `divider`. Focus rings use the focus tokens. Colors, type, spacing, radius, size and motion use `--pds3-` tokens.

**Composed:** the page column, the three headed sections, the list of switch rows and the profile form.

**Invented:** no tokens or components. The 0.98 press scale and 2.25 button width ratio come from the Button spec.

**Unsure:**
- **Missing specs:** I had no full entry for the segment, switch control, field label, field message or divider. Their styling, and the segment's `label` and `value` props, are my inference.
- **Token choices:** check the segmented control's track and pill colors, and the switch's off-state colors and geometry, against the component contracts.
- **Checks still to run:**
  - The token check.
  - Contrast and layout in all four themes.
  - Widths of 320, 390 and 1280px.
  - Text spacing and 200% text.
  - Keyboard, hover and reduced motion.
=== END FILE ===