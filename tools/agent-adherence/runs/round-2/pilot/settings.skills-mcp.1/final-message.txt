=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  :root { color-scheme: light dark; }
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  *, *::before, *::after { box-sizing: border-box; }

  html, [data-theme] {
    background-color: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body { margin: 0; }
  h1, h2, p { margin: 0; }

  main {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-500);
    max-inline-size: var(--pds3-container-narrow);
    margin-inline: auto;
    padding: var(--pds3-space-400) var(--pds3-space-200);
  }
  section { display: flex; flex-direction: column; gap: var(--pds3-space-200); }

  h1 { font: var(--pds3-type-title-xl-max); }
  h2 { font: var(--pds3-type-title-sm-max); }
  h1, h2 {
    letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-snug) * 1em);
    overflow-wrap: anywhere;
  }

  /* Field label */
  .field-label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }

  /* Segmented control */
  .segmented { display: flex; flex-direction: column; align-items: flex-start; gap: var(--pds3-space-100); }
  .track {
    display: inline-grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    max-inline-size: 100%;
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-foreground-secondary);
  }
  .segment {
    display: flex;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-050);
    border: 0;
    background: none;
    color: var(--pds3-color-interactive-neutral-text-rest);
    font: var(--pds3-type-label-md-default);
    cursor: pointer;
  }
  .segment:focus-visible { outline: none; }
  .indicator {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding-inline: var(--pds3-space-200);
    border-radius: var(--pds3-radius-sm);
    transition:
      background-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing, ease),
      color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing, ease);
  }
  .label-box { display: grid; text-align: center; white-space: nowrap; }
  .label-box > span { grid-area: 1 / 1; }
  .reserve { visibility: hidden; font: var(--pds3-type-label-md-emphasis); }
  .segment[aria-pressed="false"]:hover { color: var(--pds3-color-interactive-neutral-text-hover); }
  .segment[aria-pressed="false"]:hover .indicator { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .segment[aria-pressed="false"]:active { color: var(--pds3-color-interactive-neutral-text-pressed); }
  .segment[aria-pressed="false"]:active .indicator { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); }
  .segment[aria-pressed="true"] .indicator { background: var(--pds3-color-foreground-primary); }
  .segment[aria-pressed="true"] .label { font: var(--pds3-type-label-md-emphasis); }
  .segment:focus-visible .indicator {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  @media (max-width: 17em) {
    .track { grid-auto-flow: row; align-self: stretch; }
  }

  /* Switch rows */
  .switches { display: flex; flex-direction: column; }
  .switch-row {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-150);
    min-block-size: var(--pds3-size-md-height);
    padding-block: var(--pds3-space-100);
    cursor: pointer;
  }
  .text-stack { flex: 1; min-inline-size: 0; display: flex; flex-direction: column; gap: var(--pds3-space-050); }
  .switch-label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }
  .switch-description { font: var(--pds3-type-body-xs-default); color: var(--pds3-color-text-secondary); }
  /* One body-sm line tall, so the track centers on the label's line */
  .control-cell { flex: none; display: flex; align-items: center; block-size: 1.3125rem; }

  .switch {
    position: relative;
    display: block;
    inline-size: var(--pds3-control-size-md-width);
    block-size: var(--pds3-control-size-md-track);
  }
  .switch input {
    appearance: none;
    display: block;
    inline-size: 100%;
    block-size: 100%;
    margin: 0;
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-foreground-secondary);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing, ease),
      border-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing, ease);
  }
  .thumb {
    position: absolute;
    inset-block-start: var(--pds3-control-size-md-inset);
    inset-inline-start: var(--pds3-control-size-md-inset);
    inline-size: var(--pds3-control-size-md-thumb);
    block-size: var(--pds3-control-size-md-thumb);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-interactive-neutral-indicator-rest);
    pointer-events: none;
    transition:
      transform var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing, ease),
      background-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing, ease);
  }
  .switch input:checked {
    border-color: var(--pds3-color-border-transparent);
    background: var(--pds3-color-interactive-primary-fill-selected);
  }
  .switch input:checked + .thumb {
    background: var(--pds3-color-interactive-primary-on-fill);
    transform: translateX(calc(var(--pds3-control-size-md-width) - var(--pds3-control-size-md-thumb) - 2 * var(--pds3-control-size-md-inset)));
  }
  .switch-row:hover input:not(:checked) { border-color: var(--pds3-color-field-border-hover); }
  .switch-row:hover input:not(:checked) + .thumb { background: var(--pds3-color-interactive-neutral-indicator-hover); }
  .switch-row:hover input:checked { background: var(--pds3-color-interactive-primary-fill-hover); }
  .switch-row:active input:not(:checked) + .thumb { background: var(--pds3-color-interactive-neutral-indicator-pressed); }
  .switch-row:active input:checked { background: var(--pds3-color-interactive-primary-fill-pressed); }
  .switch input:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Profile */
  form { display: flex; flex-direction: column; align-items: flex-start; gap: var(--pds3-space-200); }
  .text-field {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-100);
    inline-size: 100%;
    max-inline-size: 320px;
  }
  .text-field input {
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-075) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    font: var(--pds3-type-body-md-default);
    transition: border-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing, ease);
  }
  .text-field input:hover { border-color: var(--pds3-color-field-border-hover); }
  .text-field input:focus-visible {
    border-color: var(--pds3-color-border-focus);
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  .button {
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: 80px;
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing, ease),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing, ease);
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .indicator, .switch input {
      transition-duration: var(--pds3-motion-preset-move-duration-reduced);
    }
    .thumb { transition: background-color var(--pds3-motion-preset-move-duration-reduced); }
    .text-field input, .button {
      transition-property: background-color, border-color;
      transition-duration: var(--pds3-motion-preset-state-duration-reduced);
    }
    .button:active { transform: none; transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
  }

  @media (forced-colors: active) {
    .segment[aria-pressed="true"] .indicator { border: var(--pds3-border-width-hairline) solid Highlight; }
    .thumb { background: CanvasText !important; }
    .switch input:checked { background: Highlight; }
    .switch input:checked + .thumb { background: HighlightText !important; }
  }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section aria-labelledby="appearance-heading">
    <h2 id="appearance-heading">Appearance</h2>
    <div class="segmented" data-component="segmented-control" data-prop-label="Theme" data-prop-behavior="view" data-prop-defaultValue="system">
      <span class="field-label" id="theme-label" data-component="field-label" data-prop-label="Theme" data-prop-size="medium">Theme</span>
      <div class="track" role="group" aria-labelledby="theme-label">
        <button type="button" class="segment" aria-pressed="false" data-value="light" data-component="segmented-control-segment" data-prop-label="Light" data-prop-value="light">
          <span class="indicator"><span class="label-box"><span class="reserve" aria-hidden="true">Light</span><span class="label">Light</span></span></span>
        </button>
        <button type="button" class="segment" aria-pressed="false" data-value="dark" data-component="segmented-control-segment" data-prop-label="Dark" data-prop-value="dark">
          <span class="indicator"><span class="label-box"><span class="reserve" aria-hidden="true">Dark</span><span class="label">Dark</span></span></span>
        </button>
        <button type="button" class="segment" aria-pressed="true" data-value="system" data-component="segmented-control-segment" data-prop-label="System" data-prop-value="system">
          <span class="indicator"><span class="label-box"><span class="reserve" aria-hidden="true">System</span><span class="label">System</span></span></span>
        </button>
      </div>
    </div>
  </section>

  <section aria-labelledby="notifications-heading">
    <h2 id="notifications-heading">Notifications</h2>
    <div class="switches">
      <label class="switch-row" data-component="switch-row" data-prop-label="Product news" data-prop-description="New features and product updates, by email." data-prop-checked="false">
        <span class="text-stack">
          <span class="switch-label" id="news-label">Product news</span>
          <span class="switch-description" id="news-description">New features and product updates, by email.</span>
        </span>
        <span class="control-cell">
          <span class="switch" data-component="switch-control" data-prop-checked="false">
            <input type="checkbox" role="switch" name="productNews" aria-labelledby="news-label" aria-describedby="news-description" autocomplete="off">
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </span>
      </label>

      <label class="switch-row" data-component="switch-row" data-prop-label="Security alerts" data-prop-description="New sign-ins and password changes, by email." data-prop-checked="true">
        <span class="text-stack">
          <span class="switch-label" id="security-label">Security alerts</span>
          <span class="switch-description" id="security-description">New sign-ins and password changes, by email.</span>
        </span>
        <span class="control-cell">
          <span class="switch" data-component="switch-control" data-prop-checked="true">
            <input type="checkbox" role="switch" name="securityAlerts" aria-labelledby="security-label" aria-describedby="security-description" autocomplete="off" checked>
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </span>
      </label>

      <label class="switch-row" data-component="switch-row" data-prop-label="Weekly summary" data-prop-description="Your account activity each week, by email." data-prop-checked="true">
        <span class="text-stack">
          <span class="switch-label" id="summary-label">Weekly summary</span>
          <span class="switch-description" id="summary-description">Your account activity each week, by email.</span>
        </span>
        <span class="control-cell">
          <span class="switch" data-component="switch-control" data-prop-checked="true">
            <input type="checkbox" role="switch" name="weeklySummary" aria-labelledby="summary-label" aria-describedby="summary-description" autocomplete="off" checked>
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </span>
      </label>
    </div>
  </section>

  <section aria-labelledby="profile-heading">
    <h2 id="profile-heading">Profile</h2>
    <form id="profile-form">
      <div class="text-field" data-component="text-field" data-prop-label="Display name" data-prop-defaultValue="Sam Rivera" data-prop-id="display-name" data-prop-name="displayName" data-prop-autoComplete="name">
        <label class="field-label" for="display-name" data-component="field-label" data-prop-label="Display name" data-prop-htmlFor="display-name" data-prop-size="medium">Display name</label>
        <input type="text" id="display-name" name="displayName" value="Sam Rivera" autocomplete="name" dir="auto">
      </div>
      <button type="submit" class="button" data-component="button" data-prop-label="Save changes" data-prop-type="submit">Save changes</button>
    </form>
  </section>
</main>

<script>
(function () {
  var root = document.documentElement;
  var segments = document.querySelectorAll('.segment');
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  var choice = 'system';
  var picked = false; /* Leave the page's own data-theme alone until the person picks */

  function applyTheme() {
    var highContrast = (root.getAttribute('data-theme') || '').indexOf('hc-') === 0;
    var mode = choice === 'system' ? (darkQuery.matches ? 'dark' : 'light') : choice;
    root.setAttribute('data-theme', (highContrast ? 'hc-' : '') + mode);
  }

  segments.forEach(function (segment) {
    segment.addEventListener('click', function () {
      choice = segment.getAttribute('data-value');
      picked = true;
      segments.forEach(function (other) {
        other.setAttribute('aria-pressed', String(other === segment));
      });
      applyTheme();
    });
  });

  darkQuery.addEventListener('change', function () {
    if (picked && choice === 'system') applyTheme();
  });

  document.querySelectorAll('input[role="switch"]').forEach(function (input) {
    input.addEventListener('change', function () {
      var value = String(input.checked);
      input.closest('[data-component="switch-row"]').setAttribute('data-prop-checked', value);
      input.closest('[data-component="switch-control"]').setAttribute('data-prop-checked', value);
    });
  });

  /* No save endpoint yet: keep the page from reloading */
  document.getElementById('profile-form').addEventListener('submit', function (event) {
    event.preventDefault();
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

I built the page with a Light / Dark / System theme control (System selected), three notification switches and the Profile form. The token check found no invented names or raw primitives in the names I checked after correcting two, and the color pairs I scored passed in light, dark and both high-contrast themes. **I haven't rendered the page in a browser.**

## What doesn't work yet
- **Saving:** "Save changes" does nothing visible. There is no save endpoint, and I didn't want to show "Saved" when nothing was saved.
- **Remembering choices:** the theme and switches change at once on screen, but reset on reload. Connect them to your account settings. A saved theme should be applied to `<html>` before the page draws.

## Choices to check
- **Descriptions:** I wrote the three lines and assumed all three are sent by email. Please correct them if not.
- **Theme and high contrast:** if the page is already in a high-contrast theme, picking Light, Dark or System keeps high contrast.
- **On load:** the page leaves `data-theme` as it finds it until someone picks a theme.

## Ledger
**Used:**
- Components: `segmented-control`, `segmented-control-segment`, `field-label`, `switch-row`, `switch-control`, `text-field`, `button`. The focus ring is drawn as a CSS outline.
- Color roles: `background.primary`, `foreground.primary` and `.secondary`, `text.primary` and `.secondary`, `field.*`, `border.focus` and `.transparent`, and the `interactive.primary` and `interactive.neutral` roles.
- Other tokens: `type.*`, `space.*`, `radius.*`, `size.md.height`, `control.size.md.*`, `border-width.hairline`, `focus.ring.*`, `motion.preset.*`, `container.narrow`.

**Composed:** the page column, its three sections and their headings, and the stacked switch list. There are no cards.

**Invented:** nothing new as a component or color. Some values have no token I bound:
- the 320px field width and 80px button minimum width
- the 1.3125rem switch alignment height (one line of the label)
- the 0.98 press scale
- the 17em width at which the theme options stack
- the system colors used in forced-colors mode

Heading letter spacing uses `core.font.letter-spacing-role.snug`, as the skill's code guidance describes.

**Unsure** (each needs a browser to settle):
- How it looks in all four themes, at 390px and 1280px.
- Reflow at 320px, 200% text and increased text spacing.
- Keyboard order, focus rings, hover states and reduced motion.
- In high contrast, the theme control's track and selected pill are the same color as the page. The bolder label is then the only mark of the selection.
- The selected theme fades to its new position instead of sliding, which the segment spec allows.
- The stylesheet is assumed to load the DM Sans and Inter fonts; the page doesn't load them.
=== END FILE ===