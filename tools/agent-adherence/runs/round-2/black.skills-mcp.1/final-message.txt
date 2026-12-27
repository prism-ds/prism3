=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studio session</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; min-height: 100dvh; }

  /* Page text. It sits above the scrim so the scrim never dims it. */
  .page-header {
    position: relative;
    z-index: 2;
    padding: var(--pds3-space-300);
    overflow-wrap: anywhere;
  }
  .page-header h1 {
    margin: 0 0 var(--pds3-space-100);
    font: var(--pds3-type-title-sm-max);
    letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-snug) * 1em);
    color: var(--pds3-color-text-primary);
  }
  .page-header p {
    margin: 0;
    font: var(--pds3-type-caption-lg-default);
    color: var(--pds3-color-text-secondary);
  }

  .scrim {
    position: fixed;
    inset: 0;
    z-index: 1;
    background: var(--pds3-color-scrim-default);
  }
  .scrim[hidden] { display: none; }

  /* Dialog: centered in the space under the page header, so it never covers it. */
  .dialog {
    position: fixed;
    top: var(--header-h, 120px);
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 3;
    margin: auto;
    width: min(400px, calc(100% - 2 * var(--pds3-space-200)));
    height: fit-content;
    max-height: calc(100vh - var(--header-h, 120px) - var(--pds3-space-200));
    max-height: calc(100dvh - var(--header-h, 120px) - var(--pds3-space-200));
    overflow: auto;
    padding: var(--pds3-space-300) var(--pds3-space-0);
    border: 0;
    border-radius: var(--pds3-radius-2xl);
    background: var(--pds3-color-foreground-raised);
    color: var(--pds3-color-text-primary);
    box-shadow: var(--pds3-shadow-xl);
    overflow-wrap: anywhere;
  }
  .dialog:not([open]) { display: none; }
  /* The visible backdrop is .scrim, which can sit under the page header. */
  .dialog::backdrop { background: transparent; }

  .dialog-content { display: flex; flex-direction: column; gap: var(--pds3-space-200); }
  .dialog-header {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-100);
    padding: var(--pds3-space-0) var(--pds3-space-300);
  }
  .dialog-header h2 { margin: 0; font: var(--pds3-type-label-lg-emphasis); }
  .dialog-header p {
    margin: 0;
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-secondary);
  }
  .divider {
    margin: 0;
    border: 0;
    border-top: var(--pds3-border-width-hairline) solid var(--pds3-color-border-secondary);
  }
  .dialog-footer { padding: var(--pds3-space-0) var(--pds3-space-300); }
  .button-group {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--pds3-space-150);
  }

  .button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 80px;
    min-height: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent);
    border-radius: var(--pds3-radius-md);
    font: var(--pds3-type-label-md-emphasis);
    text-align: center;
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button:active {
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  .button:focus-visible,
  .page-header h1:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  .button-neutral {
    background: var(--pds3-color-interactive-neutral-fill-rest);
    color: var(--pds3-color-interactive-neutral-on-fill);
  }
  .button-neutral:hover { background: var(--pds3-color-interactive-neutral-fill-hover); }
  .button-neutral:active { background: var(--pds3-color-interactive-neutral-fill-pressed); }
  .button-destructive {
    background: var(--pds3-color-interactive-destructive-fill-rest);
    color: var(--pds3-color-interactive-destructive-on-fill);
  }
  .button-destructive:hover { background: var(--pds3-color-interactive-destructive-fill-hover); }
  .button-destructive:active { background: var(--pds3-color-interactive-destructive-fill-pressed); }

  /* Motion: dialog/enter and dialog/exit */
  @keyframes fade-in { from { opacity: 0; } }
  @keyframes fade-out { to { opacity: 0; } }
  @keyframes scale-in { from { transform: scale(0.96); } }
  @keyframes scale-out { to { transform: scale(0.96); } }

  .dialog[open] {
    animation:
      fade-in var(--pds3-motion-preset-surface-duration) var(--pds3-motion-preset-surface-easing) both,
      scale-in var(--pds3-motion-preset-surface-duration) var(--pds3-motion-preset-surface-easing) both;
  }
  .dialog-content {
    animation: fade-in var(--pds3-motion-preset-fade-duration) var(--pds3-motion-preset-fade-easing) both;
  }
  .scrim {
    animation: fade-in var(--pds3-motion-preset-surface-duration) var(--pds3-motion-preset-surface-easing) both;
  }
  .dialog.closing[open] {
    animation:
      fade-out var(--pds3-motion-preset-surface-exit-duration) var(--pds3-motion-preset-surface-exit-easing) both,
      scale-out var(--pds3-motion-preset-surface-exit-duration) var(--pds3-motion-preset-surface-exit-easing) both;
  }
  .closing .dialog-content {
    animation: fade-out var(--pds3-motion-preset-fade-exit-duration) var(--pds3-motion-preset-fade-exit-easing) both;
  }
  .scrim.closing {
    animation: fade-out var(--pds3-motion-preset-surface-exit-duration) var(--pds3-motion-preset-surface-exit-easing) both;
  }

  @media (prefers-reduced-motion: reduce) {
    .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button:active {
      transform: none;
      transition-duration: var(--pds3-motion-preset-press-duration-reduced);
    }
    .dialog[open] {
      animation: fade-in var(--pds3-motion-preset-surface-duration-reduced) var(--pds3-motion-preset-surface-easing) both;
    }
    .dialog-content { animation-duration: var(--pds3-motion-preset-fade-duration-reduced); }
    .scrim { animation-duration: var(--pds3-motion-preset-surface-duration-reduced); }
    .dialog.closing[open] {
      animation: fade-out var(--pds3-motion-preset-surface-exit-duration-reduced) var(--pds3-motion-preset-surface-exit-easing) both;
    }
    .closing .dialog-content { animation-duration: var(--pds3-motion-preset-fade-exit-duration-reduced); }
    .scrim.closing { animation-duration: var(--pds3-motion-preset-surface-exit-duration-reduced); }
  }

  @media (forced-colors: active) {
    .dialog { border: var(--pds3-border-width-hairline) solid CanvasText; }
  }
</style>
</head>
<body style="background: #000">

  <!-- The page is black in every mode, so its text takes the dark values (hc-dark in high contrast). -->
  <header class="page-header" id="page-header" data-theme="dark">
    <h1 id="page-title" tabindex="-1">Studio session</h1>
    <p>Recording 14, 2 min 31 s</p>
  </header>

  <div class="scrim" id="scrim" data-component="scrim" aria-hidden="true"></div>

  <dialog class="dialog" id="delete-dialog" open
          role="alertdialog" aria-modal="true"
          aria-labelledby="dialog-title" aria-describedby="dialog-description"
          data-component="dialog"
          data-prop-open="true"
          data-prop-role="alertdialog"
          data-prop-title="Delete this recording?"
          data-prop-description="You can't undo this."
          data-prop-placement="center"
          data-prop-size="small"
          data-prop-footer="inline">
    <div class="dialog-content">
      <div class="dialog-header">
        <h2 id="dialog-title">Delete this recording?</h2>
        <p id="dialog-description">You can't undo this.</p>
      </div>

      <hr class="divider" aria-hidden="true"
          data-component="divider"
          data-prop-orientation="horizontal"
          data-prop-decorative="true">

      <div class="dialog-footer">
        <div class="button-group" data-component="button-group" data-prop-layout="inline">
          <button type="button" class="button button-neutral" id="cancel" autofocus
                  data-component="button-neutral"
                  data-prop-label="Cancel"
                  data-prop-appearance="filled"
                  data-prop-size="medium">Cancel</button>
          <button type="button" class="button button-destructive" id="delete"
                  data-component="button-destructive"
                  data-prop-label="Delete recording"
                  data-prop-appearance="filled"
                  data-prop-size="medium">Delete recording</button>
        </div>
      </div>
    </div>
  </dialog>

<script>
(function () {
  var root = document.documentElement;
  var header = document.getElementById('page-header');
  var title = document.getElementById('page-title');
  var scrim = document.getElementById('scrim');
  var dialog = document.getElementById('delete-dialog');

  // Page text follows the page's contrast level, always on the dark side.
  function syncHeaderTheme() {
    var theme = root.getAttribute('data-theme') || '';
    header.setAttribute('data-theme', theme.indexOf('hc-') === 0 ? 'hc-dark' : 'dark');
  }
  syncHeaderTheme();
  new MutationObserver(syncHeaderTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  // Keep the dialog below the header, whatever its height.
  function measureHeader() {
    root.style.setProperty('--header-h', header.offsetHeight + 'px');
  }
  measureHeader();
  if (window.ResizeObserver) new ResizeObserver(measureHeader).observe(header);

  // Reopen as a modal: inert page, focus held inside, focus on Cancel.
  if (dialog.showModal) {
    dialog.removeAttribute('open');
    dialog.showModal();
  }

  function finishClose() {
    if (dialog.close) dialog.close(); else dialog.removeAttribute('open');
    dialog.classList.remove('closing');
    dialog.setAttribute('data-prop-open', 'false');
    scrim.hidden = true;
    title.focus();
  }

  function closeDialog() {
    if (dialog.classList.contains('closing')) return;
    dialog.classList.add('closing');
    scrim.classList.add('closing');
    var animations = [];
    if (dialog.getAnimations) {
      animations = dialog.getAnimations({ subtree: true }).concat(scrim.getAnimations());
    }
    Promise.all(animations.map(function (a) { return a.finished; })).then(finishClose, finishClose);
  }

  document.getElementById('cancel').addEventListener('click', closeDialog);
  document.getElementById('delete').addEventListener('click', function () {
    // Connect the real delete call to this event.
    document.dispatchEvent(new CustomEvent('delete-recording'));
    closeDialog();
  });

  // Escape acts as Cancel.
  dialog.addEventListener('cancel', function (event) {
    event.preventDefault();
    closeDialog();
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Delete recording dialog

I built the black page with the title and caption, and the delete confirmation open over it. The dialog is a small, centered `alertdialog`. Focus starts on Cancel, and Escape acts as Cancel.

## Choices forced by the black page
- **Page text uses dark-mode values.** Light-mode text would be unreadable on `#000`. The header is set to `dark`, or `hc-dark` when the page is in a high-contrast mode. The dialog still follows the page's mode, so it is white in `light` and `hc-light`.
- **The title and caption sit above the scrim.** Under it they would be dimmed too far, with the caption at roughly 2:1. As a result, the scrim only covers black and you won't see it.
- **The dialog is centered in the space below the header,** so it doesn't cover the text. It scrolls inside itself on very short screens.

## Limits
- **Nothing is deleted.** "Delete recording" closes the dialog and fires a `delete-recording` event for you to connect.
- **The dialog can't be reopened without reloading.** You didn't ask for a button that opens it, so I didn't add one. After closing, focus goes to the page title; in a real player it should return to the control that opened the dialog.
- **Screen readers:** because the dialog is modal, the title and caption are visible but not reachable while it is open.
- **High contrast dark:** the dialog panel is a dark gray on black, so its edge is faint. The Dialog spec gives it no border.

## Checks
- `score_consumption` found no invented tokens or primitive leaks in the token names I submitted. All the dialog and button color pairs I submitted pass in all four modes.
- The text on `#000` can't be scored, because that black isn't a token. By my own estimate it is at least 8:1 in the modes used.
- I had no browser, so nothing has been rendered or tried by hand.

## Ledger
**Used:**
- Components: `dialog`, `button-group`, `button-neutral`, `button-destructive`, `divider`, `scrim`. The focus ring is drawn with CSS on the buttons.
- Color roles: `text.primary`, `text.secondary`, `foreground.raised`, `scrim.default`, `border.secondary`, `border.focus`, `border.transparent`, and the neutral and destructive `interactive` fills and `on-fill`.
- Type: `title.sm.max`, `caption.lg.default`, `label.lg.emphasis`, `label.md.emphasis`, `body.md.default`.
- Other: space, size, radius, border width, focus, shadow and motion tokens.

**Composed:** the page header (title and caption).

**Invented:**
- The `#000` page background, which is yours.
- Layout values with no token: the 400px dialog width and 80px button minimum width (both from the component specs), and a 120px header-height fallback used before the script measures it.
- A system-color border on the dialog in forced-colors mode.

**Unsure:**
- **Dividers:** the dialog has no body content, so I drew only the footer divider, not a second one under the header. I used the default strength (`border.secondary`). A designer can confirm both.
- **Rendering:** I haven't seen any of the four modes at 390px or 1280px, with the dialog open or closed.
- **Accessibility views:** text spacing, 320px reflow and 200% text are unchecked.
- **Interaction:** the keyboard path, reduced motion and hover states are untested.
=== END FILE ===