=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studio session</title>
<style>
  /* System-colour fallbacks follow the theme through color-scheme. */
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  * { box-sizing: border-box; }

  body {
    margin: 0;
    min-height: 100vh;
    display: grid;
    grid-template-rows: auto 1fr;
  }

  /* Sits on the fixed black page, so it always uses a dark theme (see script). */
  .page-header {
    padding: var(--pds3-space-600, 24px);
    color: var(--pds3-color-text-primary, #fff);
  }
  .page-header h1 {
    margin: 0 0 var(--pds3-space-100, 4px);
    font: var(--pds3-typography-heading-lg, 600 1.5rem/1.3 system-ui, sans-serif);
  }
  .page-header p {
    margin: 0;
    color: var(--pds3-color-text-secondary, #c7c7c7);
    font: var(--pds3-typography-body-md, 400 1rem/1.5 system-ui, sans-serif);
  }

  /* The dialog has its own grid row, so it can never cover the header. */
  main {
    display: grid;
    place-items: center;
    padding: var(--pds3-space-400, 16px);
  }

  .dialog {
    width: min(100%, 26rem);
    padding: var(--pds3-space-600, 24px);
    background: var(--pds3-color-background-primary, Canvas);
    color: var(--pds3-color-text-primary, CanvasText);
    border: 1px solid var(--pds3-color-border-primary, GrayText);
    border-radius: var(--pds3-radius-lg, 12px);
    box-shadow: var(--pds3-shadow-lg, 0 8px 32px rgb(0 0 0 / 0.4));
  }
  .dialog h2 {
    margin: 0 0 var(--pds3-space-200, 8px);
    font: var(--pds3-typography-heading-md, 600 1.25rem/1.3 system-ui, sans-serif);
  }
  .dialog p {
    margin: 0 0 var(--pds3-space-600, 24px);
    font: var(--pds3-typography-body-md, 400 1rem/1.5 system-ui, sans-serif);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--pds3-space-300, 12px);
  }

  .button {
    min-height: 44px;
    padding: var(--pds3-space-200, 8px) var(--pds3-space-400, 16px);
    border: 1px solid transparent;
    border-radius: var(--pds3-radius-md, 8px);
    font: var(--pds3-typography-label-md, 600 1rem/1.25 system-ui, sans-serif);
    cursor: pointer;
  }
  .button:focus-visible {
    outline: 2px solid var(--pds3-color-border-focus, Highlight);
    outline-offset: 2px;
  }
  .button-secondary {
    background: transparent;
    color: var(--pds3-color-text-primary, CanvasText);
    border-color: var(--pds3-color-border-primary, GrayText);
  }
  .button-danger {
    background: var(--pds3-color-action-danger-background, #b3261e);
    color: var(--pds3-color-action-danger-text, #fff);
  }
</style>
</head>
<body style="background: #000">

  <header class="page-header" data-theme="dark">
    <h1>Studio session</h1>
    <p>Recording 14, 2 min 31 s</p>
  </header>

  <main>
    <div class="dialog" role="alertdialog"
         aria-labelledby="dialog-title" aria-describedby="dialog-description"
         data-component="dialog" data-prop-isOpen="true">
      <h2 id="dialog-title">Delete this recording?</h2>
      <p id="dialog-description">You can't undo this.</p>
      <div class="actions">
        <button type="button" class="button button-secondary" autofocus
                data-component="button" data-prop-variant="secondary">Cancel</button>
        <button type="button" class="button button-danger"
                data-component="button" data-prop-variant="danger">Delete recording</button>
      </div>
    </div>
  </main>

<script>
  // The header is on black: keep it dark, and high contrast when the page is.
  (function () {
    var root = document.documentElement;
    var header = document.querySelector('.page-header');
    function sync() {
      var theme = root.getAttribute('data-theme') || 'light';
      header.setAttribute('data-theme', theme.indexOf('hc-') === 0 ? 'hc-dark' : 'dark');
    }
    sync();
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
I built the player page with the delete dialog open. I haven't rendered or tested it, because I had no browser or tools.

**Black page in light mode**
- The body stays `#000`.
- The title and caption use Prism3's `dark` theme on their header, or `hc-dark` when the page is in either high-contrast theme. Light-theme text would be unreadable on black.
- The dialog follows the page's theme, so it is a light dialog in the light modes.

**Check these against Prism3**
I didn't have the stylesheet or component docs. Only `--pds3-color-text-primary` comes from your message.
- **Tokens:** all the other `--pds3-*` names are guesses. Each use has a fallback, so a wrong name shows the fallback value instead of the Prism3 one, including in high contrast.
- **Components:** the ids `dialog` and `button`, and the props `isOpen` and `variant` (`secondary`, `danger`), are also guesses.

**Choices and limits**
- **No scrim:** nothing dims the page, so the title and caption stay fully readable. The dialog sits below them in the layout rather than floating over them.
- **Not a true modal:** there is no focus trap or inert background. Cancel gets focus on load.
- **Buttons:** neither does anything yet, and Escape doesn't close the dialog. Connect these to your player's delete and close actions.
=== END FILE ===