I built the Settings page from Prism3 components and tokens. I haven't rendered or tested it, so treat dark mode, contrast and layout as unverified.

=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }

  /* Native controls and scrollbars follow the theme */
  :where([data-theme="light"], [data-theme="hc-light"]) { color-scheme: light; }
  :where([data-theme="dark"], [data-theme="hc-dark"]) { color-scheme: dark; }

  /* Any themed element paints its own surface and ink */
  :where(body, [data-theme]) {
    background-color: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body { margin: 0; font: var(--pds3-type-body-md-default); }

  main {
    max-inline-size: var(--pds3-container-narrow);
    margin-inline: auto;
    padding: var(--pds3-space-400) var(--pds3-space-200);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--pds3-space-600);
    overflow-wrap: anywhere;
  }
  h1, h2 { margin: 0; }
  h1 { font: var(--pds3-type-title-lg-max); }
  h2 { font: var(--pds3-type-title-xs-max); }
  section { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--pds3-space-200); }

  .field-label { font: var(--pds3-type-label-sm-default); color: var(--pds3-color-text-primary); }

  /* Segmented control */
  .segmented { display: grid; justify-items: start; gap: var(--pds3-space-100); }
  .track {
    position: relative;
    isolation: isolate;
    display: inline-grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    max-inline-size: 100%;
    background: var(--pds3-color-background-secondary);
    border-radius: var(--pds3-radius-md);
  }
  .track::before { /* the selected pill */
    content: "";
    position: absolute;
    z-index: -1;
    inset-block: var(--pds3-space-050);
    left: var(--pds3-space-050);
    width: calc(100% / 3 - 2 * var(--pds3-space-050));
    background: var(--pds3-color-background-primary);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-secondary);
    border-radius: var(--pds3-radius-sm);
    box-shadow: var(--pds3-shadow-xs);
    transform: translateX(calc(var(--index) * (100% + 2 * var(--pds3-space-050))));
    transition: transform var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing);
  }
  .track[data-index="0"] { --index: 0; }
  .track[data-index="1"] { --index: 1; }
  .track[data-index="2"] { --index: 2; }

  .segment {
    display: grid;
    min-inline-size: 0;
    min-block-size: var(--pds3-size-md-height);
    margin: 0;
    padding: var(--pds3-space-050);
    border: 0;
    background: transparent;
    color: var(--pds3-color-text-secondary);
    font: var(--pds3-type-label-md-default);
    cursor: pointer;
  }
  .segment > span {
    display: grid;
    place-items: center;
    padding-inline: var(--pds3-space-200);
    border-radius: var(--pds3-radius-sm);
  }
  .segment[aria-pressed="true"] { color: var(--pds3-color-text-primary); font: var(--pds3-type-label-md-emphasis); }
  .segment[aria-pressed="false"]:hover { color: var(--pds3-color-text-primary); }
  .segment[aria-pressed="false"]:hover > span { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .segment[aria-pressed="false"]:active > span { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); }
  .segment:focus-visible { outline: none; }
  .segment:focus-visible > span {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Switch rows */
  .switch-list { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--pds3-space-100); }
  .switch-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--pds3-space-200);
    min-block-size: var(--pds3-size-md-height);
    padding-block: var(--pds3-space-100);
    cursor: pointer;
  }
  .switch-text { display: grid; min-inline-size: 0; gap: var(--pds3-space-050); }
  .switch-label { font: var(--pds3-type-body-md-default); }
  .switch-description { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-secondary); }

  .switch-control { position: relative; flex: none; display: inline-flex; }
  .switch-control input {
    appearance: none;
    margin: 0;
    inline-size: var(--pds3-control-size-md-width);
    block-size: var(--pds3-control-size-md-height);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-round);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing),
      border-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing);
  }
  .switch-thumb {
    position: absolute;
    pointer-events: none;
    inline-size: var(--pds3-control-size-md-thumb);
    block-size: var(--pds3-control-size-md-thumb);
    top: calc((var(--pds3-control-size-md-height) - var(--pds3-control-size-md-thumb)) / 2);
    left: calc((var(--pds3-control-size-md-height) - var(--pds3-control-size-md-thumb)) / 2);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-field-border-rest);
    transition: transform var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing);
  }
  .switch-row:hover input { border-color: var(--pds3-color-field-border-hover); }
  .switch-control input:checked {
    background: var(--pds3-color-interactive-primary-fill-rest);
    border-color: var(--pds3-color-interactive-primary-fill-rest);
  }
  .switch-row:hover input:checked {
    background: var(--pds3-color-interactive-primary-fill-hover);
    border-color: var(--pds3-color-interactive-primary-fill-hover);
  }
  .switch-row:active input:checked {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    border-color: var(--pds3-color-interactive-primary-fill-pressed);
  }
  .switch-control input:checked + .switch-thumb {
    background: var(--pds3-color-interactive-primary-on-fill);
    transform: translateX(calc(var(--pds3-control-size-md-width) - var(--pds3-control-size-md-height)));
  }
  .switch-control input:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Profile form */
  form { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; gap: var(--pds3-space-200); }
  .text-field { display: grid; gap: var(--pds3-space-100); inline-size: 100%; }
  .text-field input {
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: max(var(--pds3-size-md-height), var(--pds3-size-md-min-height));
    padding-inline: var(--pds3-space-150);
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .text-field input:hover { border-color: var(--pds3-color-field-border-hover); }
  .text-field input:focus-visible {
    border-color: var(--pds3-color-border-focus);
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  .button {
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: calc(var(--pds3-size-md-height) * 2.25);
    min-inline-size: round(up, calc(var(--pds3-size-md-height) * 2.25), 8px);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    font: var(--pds3-type-label-md-emphasis);
    color: var(--pds3-color-interactive-primary-on-fill);
    background: var(--pds3-color-interactive-primary-fill-rest);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    cursor: pointer;
    transition: background-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition: all var(--pds3-motion-preset-press-duration) var(--pds3-motion-preset-press-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .track::before, .switch-thumb { transition: none; }
    .switch-control input { transition-duration: var(--pds3-motion-preset-move-duration-reduced); }
    .text-field input, .button { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button:active { transform: none; }
  }

  @media (forced-colors: active) {
    .track::before { border: var(--pds3-focus-ring-width) solid Highlight; }
    .switch-thumb { background: CanvasText; forced-color-adjust: none; }
    .switch-control input:checked { background: Highlight; border-color: Highlight; forced-color-adjust: none; }
    .switch-control input:checked + .switch-thumb { background: HighlightText; }
  }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section aria-labelledby="appearance-heading">
    <h2 id="appearance-heading">Appearance</h2>
    <div class="segmented" data-component="segmented-control" data-prop-label="Theme" data-prop-value="system"
         data-prop-behavior="view" data-prop-size="medium" data-prop-width="auto">
      <span class="field-label" id="theme-label" data-component="field-label">Theme</span>
      <div class="track" role="group" aria-labelledby="theme-label" data-index="2">
        <button type="button" class="segment" aria-pressed="false"
                data-component="segmented-control-segment" data-prop-value="light" data-prop-label="Light"><span>Light</span></button>
        <button type="button" class="segment" aria-pressed="false"
                data-component="segmented-control-segment" data-prop-value="dark" data-prop-label="Dark"><span>Dark</span></button>
        <button type="button" class="segment" aria-pressed="true"
                data-component="segmented-control-segment" data-prop-value="system" data-prop-label="System"><span>System</span></button>
      </div>
    </div>
  </section>

  <section aria-labelledby="notifications-heading">
    <h2 id="notifications-heading">Notifications</h2>
    <div class="switch-list">
      <label class="switch-row" data-component="switch-row" data-prop-label="Product news"
             data-prop-description="News about new features and updates." data-prop-checked="false"
             data-prop-size="medium" data-prop-label-position="leading">
        <span class="switch-text">
          <span class="switch-label" id="news-label">Product news</span>
          <span class="switch-description" id="news-description">News about new features and updates.</span>
        </span>
        <span class="switch-control" data-component="switch-control">
          <input type="checkbox" role="switch" name="productNews" autocomplete="off"
                 aria-labelledby="news-label" aria-describedby="news-description">
          <span class="switch-thumb" aria-hidden="true"></span>
        </span>
      </label>

      <label class="switch-row" data-component="switch-row" data-prop-label="Security alerts"
             data-prop-description="Alerts about sign-ins and password changes." data-prop-checked="true"
             data-prop-size="medium" data-prop-label-position="leading">
        <span class="switch-text">
          <span class="switch-label" id="security-label">Security alerts</span>
          <span class="switch-description" id="security-description">Alerts about sign-ins and password changes.</span>
        </span>
        <span class="switch-control" data-component="switch-control">
          <input type="checkbox" role="switch" name="securityAlerts" autocomplete="off" checked
                 aria-labelledby="security-label" aria-describedby="security-description">
          <span class="switch-thumb" aria-hidden="true"></span>
        </span>
      </label>

      <label class="switch-row" data-component="switch-row" data-prop-label="Weekly summary"
             data-prop-description="A recap of your activity, once a week." data-prop-checked="true"
             data-prop-size="medium" data-prop-label-position="leading">
        <span class="switch-text">
          <span class="switch-label" id="summary-label">Weekly summary</span>
          <span class="switch-description" id="summary-description">A recap of your activity, once a week.</span>
        </span>
        <span class="switch-control" data-component="switch-control">
          <input type="checkbox" role="switch" name="weeklySummary" autocomplete="off" checked
                 aria-labelledby="summary-label" aria-describedby="summary-description">
          <span class="switch-thumb" aria-hidden="true"></span>
        </span>
      </label>
    </div>
  </section>

  <section aria-labelledby="profile-heading">
    <h2 id="profile-heading">Profile</h2>
    <form id="profile-form">
      <div class="text-field" data-component="text-field" data-prop-label="Display name"
           data-prop-default-value="Sam Rivera" data-prop-name="displayName"
           data-prop-auto-complete="name" data-prop-size="medium" data-prop-id="display-name">
        <label class="field-label" for="display-name" data-component="field-label">Display name</label>
        <input id="display-name" name="displayName" type="text" value="Sam Rivera" autocomplete="name" dir="auto">
      </div>
      <button type="submit" class="button" data-component="button" data-prop-label="Save changes"
              data-prop-type="submit" data-prop-appearance="filled" data-prop-size="medium">Save changes</button>
    </form>
  </section>
</main>

<script>
(function () {
  var root = document.documentElement;
  var dark = window.matchMedia('(prefers-color-scheme: dark)');
  var contrast = window.matchMedia('(prefers-contrast: more)');
  var initial = root.getAttribute('data-theme');
  var startedHighContrast = !!initial && initial.indexOf('hc-') === 0;
  // A theme already set by the host is left alone until the person picks one.
  var managesTheme = !initial;
  var preference = 'system';

  function applyTheme() {
    var mode = preference === 'system' ? (dark.matches ? 'dark' : 'light') : preference;
    var prefix = startedHighContrast || contrast.matches ? 'hc-' : '';
    root.setAttribute('data-theme', prefix + mode);
  }

  function announceChange(name, value) {
    // Connect saving here.
    document.dispatchEvent(new CustomEvent('settings:change', { detail: { name: name, value: value } }));
  }

  if (managesTheme) applyTheme();
  [dark, contrast].forEach(function (query) {
    query.addEventListener('change', function () { if (managesTheme) applyTheme(); });
  });

  var control = document.querySelector('[data-component="segmented-control"]');
  var track = control.querySelector('.track');
  var segments = Array.prototype.slice.call(track.querySelectorAll('.segment'));
  segments.forEach(function (segment, index) {
    segment.addEventListener('click', function () {
      var value = segment.getAttribute('data-prop-value');
      if (value === preference) return;
      preference = value;
      managesTheme = true;
      segments.forEach(function (other) { other.setAttribute('aria-pressed', String(other === segment)); });
      track.setAttribute('data-index', String(index));
      control.setAttribute('data-prop-value', value);
      applyTheme();
      announceChange('theme', value);
    });
  });

  document.querySelectorAll('input[role="switch"]').forEach(function (input) {
    var row = input.closest('[data-component="switch-row"]');
    input.addEventListener('change', function () {
      row.setAttribute('data-prop-checked', String(input.checked));
      announceChange(input.name, input.checked);
    });
  });

  document.getElementById('profile-form').addEventListener('submit', function (event) {
    event.preventDefault();
    announceChange('displayName', document.getElementById('display-name').value);
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Settings page

## What's built
- **Appearance:** a segmented control with Light, Dark and System (System selected). A choice applies at once.
- **Notifications:** three switch rows that change at once, set to off, on and on.
- **Profile:** a "Display name" field holding "Sam Rivera", and a "Save changes" button.

**Theme behavior:** if `<html>` already has `data-theme`, the page keeps it until someone picks a theme. Otherwise it follows the system setting. High contrast is kept if the page started in it or the system asks for more contrast.

## Not done
- **Nothing is saved.** There is no backend, so the theme, switches and name reset on reload. "Save changes" shows no confirmation. The page sends a `settings:change` event where saving can be connected.
- **No save-failure or pending states.** These need a real save request.
- **Not checked:** I couldn't render or run anything. That covers all four themes, contrast, 390px and 320px widths, text spacing, 200% text, keyboard, hover and reduced motion. The Prism3 token check wasn't run either.

The descriptions under the three switches are my wording. Check them against what you actually send.

## Ledger
**Used:** `segmented-control`, `segmented-control-segment`, `switch-row`, `switch-control`, `text-field`, `field-label`, `button`.

Token roles:
- **Color:** `background.primary` and `.secondary`; `text.primary` and `.secondary`; `border.secondary` and `.focus`; `field.fill`, `.caret`, `.border.rest` and `.border.hover`; `interactive.primary.fill.*` and `.on-fill`; `interactive.neutral.subtle-fill.*`.
- **Type:** `type.title.*`, `type.body.*`, `type.label.*`.
- **Geometry and effects:** `space.*`, `size.md.*`, `control.size.md.*`, `radius.*`, `border-width.hairline`, `focus.ring.*`, `container.narrow`, `shadow.xs`, `motion.*`.

**Composed:** the page column, the three headed sections and the list of switch rows.

**Invented:** no tokens or components. The `2.25` button width ratio and `8px` rounding come from the button spec.

**Unsure:**
- **Segmented control styling:** I had no token bindings for it. Check the track, pill and radius roles against the component contract.
- **Switch size:** I read `control.size.md.width`, `.height` and `.thumb` as the track length, track height and thumb. Check this first when you render it.
- **Switch colors:** the off and on color roles are also my choice.
- **Props:** the segment's `value` and `label` props are assumed, as its full entry wasn't provided.
- **Letter spacing:** none is applied, because I didn't have each type style's spacing role.
- **Spacing:** the gaps assume comfortable density.
=== END FILE ===