I built the page with the delete dialog open. I couldn't run or view it here, so the layout and contrast in the four themes are untested.

=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studio session</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }

  .page {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    min-height: 100dvh;
    padding: var(--pds3-space-300);
    gap: var(--pds3-space-300);
    overflow-wrap: anywhere;
  }

  /* The title and caption sit above the scrim, so it doesn't dim them. */
  .page-header { position: relative; z-index: 2; }
  .page-header h1 {
    margin: 0 0 var(--pds3-space-050);
    font: var(--pds3-type-title-md-max);
    color: var(--pds3-color-text-primary);
  }
  .page-header p {
    margin: 0;
    font: var(--pds3-type-caption-lg-default);
    color: var(--pds3-color-text-secondary);
  }
  .page-header h1:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .scrim {
    position: fixed;
    inset: 0;
    z-index: 1;
    background: var(--pds3-color-scrim-default);
  }

  /* The dialog is centered in the space below the header, so it can't overlap it. */
  .dialog-area {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .dialog {
    position: relative;
    z-index: 3;
    inset: auto;
    margin: 0;
    padding: 0;
    border: 0;
    width: 100%;
    max-width: 400px;
    background: var(--pds3-color-foreground-raised);
    color: var(--pds3-color-text-primary);
    border-radius: var(--pds3-radius-lg);
    box-shadow: var(--pds3-shadow-xl);
    outline: 1px solid transparent;
    outline-offset: -1px;
  }
  .dialog:not([open]), .scrim[hidden], .dialog-area[hidden] { display: none; }
  :root[data-theme^="hc-"] .dialog { outline-color: var(--pds3-color-border-primary); }

  .dialog-inner { padding: var(--pds3-space-300); }
  .dialog h2 {
    margin: 0 0 var(--pds3-space-100);
    font: var(--pds3-type-title-xs-max);
    color: var(--pds3-color-text-primary);
  }
  .dialog p {
    margin: 0;
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-secondary);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--pds3-space-100);
    margin-top: var(--pds3-space-300);
  }

  .button {
    min-height: var(--pds3-size-md-height);
    min-width: 104px;
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition-property: background-color, border-color, color, transform;
    transition-duration: var(--pds3-motion-preset-state-duration);
    transition-timing-function: var(--pds3-motion-preset-state-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  .button:active {
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  .button-neutral {
    background: transparent;
    border-color: var(--pds3-color-interactive-neutral-border-rest);
    color: var(--pds3-color-interactive-neutral-text-rest);
  }
  .button-neutral:hover {
    background: var(--pds3-color-interactive-neutral-subtle-fill-hover);
    border-color: var(--pds3-color-interactive-neutral-border-hover);
    color: var(--pds3-color-interactive-neutral-text-hover);
  }
  .button-neutral:active {
    background: var(--pds3-color-interactive-neutral-subtle-fill-pressed);
    border-color: var(--pds3-color-interactive-neutral-border-pressed);
    color: var(--pds3-color-interactive-neutral-text-pressed);
  }
  .button-destructive {
    background: var(--pds3-color-interactive-destructive-fill-rest);
    color: var(--pds3-color-interactive-destructive-on-fill);
  }
  .button-destructive:hover { background: var(--pds3-color-interactive-destructive-fill-hover); }
  .button-destructive:active { background: var(--pds3-color-interactive-destructive-fill-pressed); }

  @media (max-width: 479px) {
    .page { padding: var(--pds3-space-200); }
    .dialog-inner { padding: var(--pds3-space-200); }
  }
  @media (prefers-reduced-motion: reduce) {
    .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button:active {
      transform: none;
      transition-duration: var(--pds3-motion-preset-press-duration-reduced);
    }
  }
</style>
</head>
<body style="background: #000">
  <div class="page">
    <!-- The page is always black, so this region always takes a dark theme. -->
    <header class="page-header" id="page-header" data-theme="dark" inert>
      <h1 id="page-title" tabindex="-1">Studio session</h1>
      <p>Recording 14, 2 min 31 s</p>
    </header>

    <div class="scrim" id="scrim" data-component="scrim" aria-hidden="true"></div>

    <div class="dialog-area" id="dialog-area">
      <dialog class="dialog" id="delete-dialog" open
        role="alertdialog" aria-modal="true"
        aria-labelledby="dialog-title" aria-describedby="dialog-description"
        data-component="dialog"
        data-prop-open="true"
        data-prop-role="alertdialog"
        data-prop-title="Delete this recording?"
        data-prop-description="You can't undo this."
        data-prop-size="small"
        data-prop-placement="center"
        data-prop-footer="inline">
        <div class="dialog-inner">
          <h2 id="dialog-title">Delete this recording?</h2>
          <p id="dialog-description">You can't undo this.</p>
          <div class="actions">
            <button type="button" class="button button-neutral" id="cancel"
              data-component="button-neutral"
              data-prop-label="Cancel"
              data-prop-appearance="outline"
              data-prop-size="medium">Cancel</button>
            <button type="button" class="button button-destructive" id="delete"
              data-component="button-destructive"
              data-prop-label="Delete recording"
              data-prop-appearance="filled"
              data-prop-size="medium">Delete recording</button>
          </div>
        </div>
      </dialog>
    </div>
  </div>

<script>
  (function () {
    var root = document.documentElement;
    var header = document.getElementById('page-header');
    var dialog = document.getElementById('delete-dialog');
    var cancel = document.getElementById('cancel');
    var remove = document.getElementById('delete');

    function syncHeaderTheme() {
      var theme = root.getAttribute('data-theme') || '';
      header.setAttribute('data-theme', theme.indexOf('hc-') === 0 ? 'hc-dark' : 'dark');
    }
    syncHeaderTheme();
    new MutationObserver(syncHeaderTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    function closeDialog() {
      dialog.close();
      dialog.setAttribute('data-prop-open', 'false');
      document.getElementById('dialog-area').hidden = true;
      document.getElementById('scrim').hidden = true;
      header.inert = false;
      document.getElementById('page-title').focus();
    }

    cancel.addEventListener('click', closeDialog);
    remove.addEventListener('click', function () {
      /* Connect the real deletion to this event. */
      document.dispatchEvent(new CustomEvent('recording-delete'));
      closeDialog();
    });

    document.addEventListener('keydown', function (event) {
      if (!dialog.open || event.defaultPrevented) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDialog();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        (document.activeElement === cancel ? remove : cancel).focus();
      }
    });

    cancel.focus();
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
**Built:** the black page with "Studio session" and its caption, and the delete dialog open over a scrim. The dialog is an alert dialog with "Cancel" (neutral, outline) and "Delete recording" (destructive, filled). Focus starts on Cancel, Tab stays inside, and Escape acts as Cancel.

**Choices you might want to change**
- **Title and caption colors:** light-mode text would be dark on your black page. The header therefore always uses `dark`, or `hc-dark` in either high-contrast mode. The dialog follows the page's theme.
- **Scrim:** the title and caption sit above it, so it doesn't dim them. On a black page, dimming would mainly make that text harder to read. They are still inert while the dialog is open.
- **Dialog position:** it is centered in the space below the header, not in the whole window, so the two can't overlap. On short screens the page scrolls.
- **Not a native modal:** `showModal()` would put its backdrop over the title and caption. The page uses `inert`, its own scrim and a small focus loop instead.

**Limits**
- **Untested:** I had no browser, so I haven't checked the rendering or measured contrast in any of the four themes.
- **Deletion:** "Delete recording" only closes the dialog and sends a `recording-delete` event. There is no real deletion, progress state or error message.
- **Reopening:** you didn't ask for a button that opens the dialog, so once closed it returns only on reload. Focus moves to the page title.
- **Animation:** the dialog has no enter or exit animation.
=== END FILE ===