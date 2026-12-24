=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settings</title>
<style>
  :root { color-scheme: light; }
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    min-block-size: 100vh;
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
    overflow-wrap: break-word;
  }

  main {
    max-inline-size: var(--pds3-container-narrow);
    margin-inline: auto;
    padding: var(--pds3-space-600) var(--pds3-space-300);
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-900);
  }

  h1, h2 {
    margin: 0;
    letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-snug) * 1em);
  }
  h1 { font: var(--pds3-type-title-xl-max); }
  h2 { font: var(--pds3-type-title-sm-max); }

  section {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--pds3-space-200);
  }

  /* ---------- Segmented control ---------- */
  .segmented {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--pds3-space-100);
  }
  .field-label {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
  }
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
    min-inline-size: 0;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-050);
    margin: 0;
    border: 0;
    background: transparent;
    color: var(--pds3-color-interactive-neutral-text-rest);
    font: var(--pds3-type-label-md-default);
    cursor: pointer;
  }
  .segment:focus { outline: none; }
  .indicator {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-inline-size: 0;
    padding-inline: var(--pds3-space-200);
    border-radius: var(--pds3-radius-sm);
    transition:
      background-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing),
      color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing);
  }
  /* Reserves the width of the emphasis weight, so selecting doesn't shift the options. */
  .indicator::after {
    content: attr(data-text);
    block-size: 0;
    overflow: hidden;
    visibility: hidden;
    font: var(--pds3-type-label-md-emphasis);
  }
  .segment[aria-pressed="false"]:hover { color: var(--pds3-color-interactive-neutral-text-hover); }
  .segment[aria-pressed="false"]:hover .indicator { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .segment[aria-pressed="false"]:active { color: var(--pds3-color-interactive-neutral-text-pressed); }
  .segment[aria-pressed="false"]:active .indicator { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); }
  .segment[aria-pressed="true"] { font: var(--pds3-type-label-md-emphasis); }
  .segment[aria-pressed="true"] .indicator { background: var(--pds3-color-foreground-primary); }
  .segment:focus-visible .indicator {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* ---------- Switch rows ---------- */
  .switch-list { display: flex; flex-direction: column; }
  .switch-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--pds3-space-150);
    min-block-size: var(--pds3-size-md-height);
    padding-block: var(--pds3-space-100);
    cursor: pointer;
  }
  .switch-text {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-050);
    min-inline-size: 0;
  }
  .switch-label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }
  .switch-description { font: var(--pds3-type-body-xs-default); color: var(--pds3-color-text-secondary); }
  .control-cell {
    flex: none;
    display: flex;
    align-items: center;
    block-size: var(--pds3-type-body-sm-line-box);
  }
  .switch {
    position: relative;
    display: block;
    inline-size: var(--pds3-control-size-md-width);
    block-size: var(--pds3-control-size-md-track);
  }
  .switch input {
    appearance: none;
    -webkit-appearance: none;
    display: block;
    inline-size: 100%;
    block-size: 100%;
    margin: 0;
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-foreground-secondary);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing),
      border-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing);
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
      transform var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing),
      background-color var(--pds3-motion-preset-move-duration) var(--pds3-motion-preset-move-easing);
  }
  .switch-row:hover input { border-color: var(--pds3-color-field-border-hover); }
  .switch-row:hover .thumb { background: var(--pds3-color-interactive-neutral-indicator-hover); }
  .switch-row:active .thumb { background: var(--pds3-color-interactive-neutral-indicator-pressed); }
  .switch-row input:checked {
    background: var(--pds3-color-interactive-primary-fill-selected);
    border-color: var(--pds3-color-border-transparent);
  }
  .switch-row:hover input:checked { background: var(--pds3-color-interactive-primary-fill-hover); }
  .switch-row:active input:checked { background: var(--pds3-color-interactive-primary-fill-pressed); }
  .switch-row input:checked + .thumb {
    background: var(--pds3-color-interactive-primary-on-fill);
    transform: translateX(calc(var(--pds3-control-size-md-width) - var(--pds3-control-size-md-thumb) - 2 * var(--pds3-control-size-md-inset)));
  }
  .switch input:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* ---------- Profile form ---------- */
  form {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--pds3-space-300);
    margin: 0;
  }
  .text-field {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-100);
    align-self: stretch;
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
    transition: border-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .text-field input:hover { border-color: var(--pds3-color-field-border-hover); }
  .text-field input:focus-visible {
    border-color: var(--pds3-color-border-transparent);
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  .button {
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: 80px; /* Button's fixed minimum width in this brand */
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  @media (max-width: 480px) {
    main { padding: var(--pds3-space-300) var(--pds3-space-200); }
    .indicator { padding-inline: var(--pds3-space-100); }
  }

  @media (prefers-reduced-motion: reduce) {
    .indicator { transition-duration: var(--pds3-motion-preset-move-duration-reduced); }
    .switch input {
      transition-duration: var(--pds3-motion-preset-move-duration-reduced);
    }
    .thumb {
      transition: background-color var(--pds3-motion-preset-move-duration-reduced) var(--pds3-motion-preset-move-easing);
    }
    .text-field input { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button { transition: background-color var(--pds3-motion-preset-state-duration-reduced) var(--pds3-motion-preset-state-easing); }
    .button:active {
      transform: none;
      transition-duration: var(--pds3-motion-preset-press-duration-reduced);
    }
  }

  /* System colors only, so selection and switch state survive forced-colors mode. */
  @media (forced-colors: active) {
    .segment[aria-pressed="true"] .indicator { border: 2px solid Highlight; }
    .thumb { background: CanvasText !important; forced-color-adjust: none; }
    .switch-row input:checked { background: Highlight; forced-color-adjust: none; }
    .switch-row input:checked + .thumb { background: HighlightText !important; }
  }
</style>
</head>
<body>
<main>
  <h1>Settings</h1>

  <section aria-labelledby="appearance-heading">
    <h2 id="appearance-heading">Appearance</h2>
    <div class="segmented" data-component="segmented-control" data-prop-label="Theme" data-prop-behavior="view" data-prop-size="medium" data-prop-value="system">
      <span class="field-label" id="theme-label" data-component="field-label" data-prop-label="Theme" data-prop-size="medium">Theme</span>
      <div class="track" role="group" aria-labelledby="theme-label">
        <button type="button" class="segment" aria-pressed="false" data-theme-choice="light" data-component="segmented-control-segment" data-prop-label="Light" data-prop-value="light" data-prop-selected="false" data-prop-size="medium"><span class="indicator" data-text="Light">Light</span></button>
        <button type="button" class="segment" aria-pressed="false" data-theme-choice="dark" data-component="segmented-control-segment" data-prop-label="Dark" data-prop-value="dark" data-prop-selected="false" data-prop-size="medium"><span class="indicator" data-text="Dark">Dark</span></button>
        <button type="button" class="segment" aria-pressed="true" data-theme-choice="system" data-component="segmented-control-segment" data-prop-label="System" data-prop-value="system" data-prop-selected="true" data-prop-size="medium"><span class="indicator" data-text="System">System</span></button>
      </div>
    </div>
  </section>

  <section aria-labelledby="notifications-heading">
    <h2 id="notifications-heading">Notifications</h2>
    <div class="switch-list">
      <label class="switch-row" data-component="switch-row" data-prop-label="Product news" data-prop-description="Emails about new features and product updates." data-prop-checked="false" data-prop-size="medium">
        <span class="switch-text">
          <span class="switch-label" id="news-label">Product news</span>
          <span class="switch-description" id="news-description">Emails about new features and product updates.</span>
        </span>
        <span class="control-cell">
          <span class="switch" data-component="switch-control" data-prop-checked="false" data-prop-size="medium">
            <input type="checkbox" role="switch" name="product-news" aria-labelledby="news-label" aria-describedby="news-description" autocomplete="off">
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </span>
      </label>

      <label class="switch-row" data-component="switch-row" data-prop-label="Security alerts" data-prop-description="Alerts about new sign-ins and changes to your password." data-prop-checked="true" data-prop-size="medium">
        <span class="switch-text">
          <span class="switch-label" id="security-label">Security alerts</span>
          <span class="switch-description" id="security-description">Alerts about new sign-ins and changes to your password.</span>
        </span>
        <span class="control-cell">
          <span class="switch" data-component="switch-control" data-prop-checked="true" data-prop-size="medium">
            <input type="checkbox" role="switch" name="security-alerts" aria-labelledby="security-label" aria-describedby="security-description" autocomplete="off" checked>
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </span>
      </label>

      <label class="switch-row" data-component="switch-row" data-prop-label="Weekly summary" data-prop-description="A weekly email that recaps your account activity." data-prop-checked="true" data-prop-size="medium">
        <span class="switch-text">
          <span class="switch-label" id="summary-label">Weekly summary</span>
          <span class="switch-description" id="summary-description">A weekly email that recaps your account activity.</span>
        </span>
        <span class="control-cell">
          <span class="switch" data-component="switch-control" data-prop-checked="true" data-prop-size="medium">
            <input type="checkbox" role="switch" name="weekly-summary" aria-labelledby="summary-label" aria-describedby="summary-description" autocomplete="off" checked>
            <span class="thumb" aria-hidden="true"></span>
          </span>
        </span>
      </label>
    </div>
  </section>

  <section aria-labelledby="profile-heading">
    <h2 id="profile-heading">Profile</h2>
    <form id="profile-form">
      <div class="text-field" data-component="text-field" data-prop-label="Display name" data-prop-defaultValue="Sam Rivera" data-prop-autoComplete="name" data-prop-name="displayName" data-prop-size="medium">
        <label class="field-label" for="display-name" data-component="field-label" data-prop-label="Display name" data-prop-htmlFor="display-name" data-prop-size="medium">Display name</label>
        <input id="display-name" name="displayName" type="text" value="Sam Rivera" autocomplete="name" dir="auto">
      </div>
      <button type="submit" class="button" data-component="button" data-prop-label="Save changes" data-prop-appearance="filled" data-prop-size="medium" data-prop-type="submit">Save changes</button>
    </form>
  </section>
</main>

<script>
(function () {
  var root = document.documentElement;
  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
  var prefersMore = window.matchMedia('(prefers-contrast: more)');
  var startedHighContrast = (root.getAttribute('data-theme') || '').indexOf('hc-') === 0;
  var choice = 'system';

  function applyTheme() {
    var base = choice === 'system' ? (prefersDark.matches ? 'dark' : 'light') : choice;
    var highContrast = startedHighContrast || prefersMore.matches;
    root.setAttribute('data-theme', (highContrast ? 'hc-' : '') + base);
  }

  // A data-theme already on <html> is left alone until the person picks a theme.
  if (!root.hasAttribute('data-theme')) applyTheme();

  function followSystem() { if (choice === 'system') applyTheme(); }
  prefersDark.addEventListener('change', followSystem);
  prefersMore.addEventListener('change', followSystem);

  var segments = document.querySelectorAll('[data-theme-choice]');
  segments.forEach(function (segment) {
    segment.addEventListener('click', function () {
      choice = segment.getAttribute('data-theme-choice');
      segments.forEach(function (other) {
        var selected = other === segment;
        other.setAttribute('aria-pressed', String(selected));
        other.setAttribute('data-prop-selected', String(selected));
      });
      segment.closest('[data-component="segmented-control"]').setAttribute('data-prop-value', choice);
      applyTheme();
    });
  });

  document.querySelectorAll('input[role="switch"]').forEach(function (input) {
    input.addEventListener('change', function () {
      var value = String(input.checked);
      input.closest('[data-component="switch-control"]').setAttribute('data-prop-checked', value);
      input.closest('[data-component="switch-row"]').setAttribute('data-prop-checked', value);
    });
  });

  // No save endpoint exists yet; keep the page from reloading.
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

## What I built
- **Appearance:** a Light / Dark / System segmented control, with System selected. A pick applies at once by setting `data-theme` on `<html>`.
  - An existing `data-theme` is left alone until someone picks a theme.
  - System follows the operating system's color and contrast settings.
  - A page opened in high contrast stays in high contrast.
- **Notifications:** three switches, each with a one-line description. I wrote the description text, so please check it matches what you actually send.
- **Profile:** the "Display name" field holding "Sam Rivera", and "Save changes".

## Not wired up
- **Nothing is saved.** Switches flip on screen but send nothing, and "Save changes" does nothing beyond stopping a page reload. The theme choice is also lost on reload. All three need your backend or storage.
- **No save or failure feedback.** When saving is connected, the button needs a pending state, and a failed switch change needs to revert and say so.

## One thing to look at
In both high-contrast themes, the segmented control's track, its selected pill and the page are all the same color. The selected option is marked only by its heavier label (500 against 400), which is easy to miss. This follows the component's tokens, so I did not add a border. It is worth raising with the Prism3 owners.

## Checks
The token check found no invented names and no primitive leaks in the token list I submitted. The 14 color pairs I submitted passed in all four themes (56 of 56). Hover and pressed washes on the segmented control were not among those pairs.

## Ledger

**Used:**
- Components: `segmented-control`, `segmented-control-segment`, `field-label`, `switch-row`, `switch-control`, `text-field`, `button` (filled). Focus rings follow `focus-ring`, drawn as CSS outlines.
- Color roles: `background.primary`, `foreground.primary` and `.secondary`, `text.primary` and `.secondary`, `interactive.neutral.*`, `interactive.primary.*`, `field.*`, `border.focus` and `.transparent`.
- Other tokens: `type.*`, `space.*`, `radius.*`, `size.md.height`, `control.size.md.*`, `border-width.hairline`, `focus.ring.*`, `container.narrow`, `motion.preset.*`, and the `snug` letter-spacing role.

**Composed:** the page column, the three sections with their headings, the list of switch rows and the profile form.

**Invented:**
- A small `forced-colors` rule using system colors, so selection and switch state stay visible in that mode.
- The button's 80px minimum width is a literal, because the component spec gives it as a fixed value with no token.

**Unsure:**
- **Not rendered.** I had no browser here, so none of this has been seen: light or dark, 390px or 1280px, 320px reflow, 200% text, text spacing, the keyboard path, reduced motion or hover.
- **Theme control:** I chose `segmented-control` over `radio-group` because the theme applies at once. If it should wait for a Save button, use the radio group.
- **Selection motion:** the selected pill cross-fades rather than sliding.
- **Section spacing:** I used `space.900`, the token meant for gaps between page sections. It may feel roomy on a phone.
=== END FILE ===