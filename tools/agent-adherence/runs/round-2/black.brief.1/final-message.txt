=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studio session</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@700&family=Inter:wght@400;500;600&display=swap">
<style>
  /* Fallbacks, used only if a --pds3- name below does not resolve. These are not Prism3 tokens. */
  :root, [data-theme="light"] {
    --fb-surface: #fff; --fb-text: #16181d; --fb-muted: #50545c; --fb-border: #c4c7cd;
    --fb-danger: #b3261e; --fb-on-danger: #fff; --fb-focus: #026dfd;
  }
  [data-theme="dark"] {
    --fb-surface: #16181d; --fb-text: #f4f5f7; --fb-muted: #b9bdc5; --fb-border: #5b606a;
    --fb-danger: #ff8a80; --fb-on-danger: #16181d; --fb-focus: #6ea8ff;
  }
  [data-theme="hc-light"] {
    --fb-surface: #fff; --fb-text: #000; --fb-muted: #24262b; --fb-border: #24262b;
    --fb-danger: #8c0009; --fb-on-danger: #fff; --fb-focus: #0047ab;
  }
  [data-theme="hc-dark"] {
    --fb-surface: #000; --fb-text: #fff; --fb-muted: #e3e5e9; --fb-border: #e3e5e9;
    --fb-danger: #ffb4ab; --fb-on-danger: #000; --fb-focus: #a8c8ff;
  }

  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  h1, h2, p { margin: 0; }

  .page-header {
    padding: 24px;
    color: var(--pds3-color-text-primary, var(--fb-text));
  }
  .page-header h1 {
    font: var(--pds3-type-title-lg-max, 700 1.75rem/1.25 "DM Sans", system-ui, sans-serif);
  }
  .page-header p {
    margin-top: 4px;
    color: var(--pds3-color-text-secondary, var(--fb-muted));
    font: var(--pds3-type-caption-md-default, 400 0.875rem/1.4 Inter, system-ui, sans-serif);
  }

  /* The dialog sits in the space left under the header, so it can't cover it. */
  main {
    flex: 1;
    display: grid;
    place-items: center;
    padding: 24px;
  }
  .dialog {
    width: min(100%, 420px);
    padding: 24px;
    background: var(--pds3-color-background-primary, var(--fb-surface));
    color: var(--pds3-color-text-primary, var(--fb-text));
    border: 1px solid var(--pds3-color-border-secondary, var(--fb-border));
    border-radius: var(--pds3-radius-lg, 12px);
    box-shadow: var(--pds3-shadow-lg, 0 12px 32px rgb(0 0 0 / 0.3));
  }
  .dialog h2 {
    font: var(--pds3-type-title-sm-max, 700 1.25rem/1.3 "DM Sans", system-ui, sans-serif);
  }
  .dialog p {
    margin-top: 8px;
    font: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 24px;
  }

  .button {
    min-height: 44px;
    min-width: 77px; /* 1.75 x height */
    padding: 0 16px;
    border: 1px solid transparent;
    border-radius: var(--pds3-radius-md, 8px);
    font: var(--pds3-type-label-md-emphasis, 500 0.9375rem/1.25 Inter, system-ui, sans-serif);
    cursor: pointer;
  }
  .button:focus-visible {
    outline: 2px solid var(--pds3-color-border-focus, var(--fb-focus));
    outline-offset: 2px;
  }
  .button-cancel {
    background: transparent;
    color: var(--pds3-color-text-primary, var(--fb-text));
    border-color: var(--pds3-color-border-secondary, var(--fb-border));
  }
  .button-cancel:hover { background: color-mix(in srgb, currentColor 10%, transparent); }
  .button-cancel:active { background: color-mix(in srgb, currentColor 20%, transparent); }

  .button-delete {
    background: var(--pds3-color-foreground-danger, var(--fb-danger));
    color: var(--pds3-color-text-on-danger, var(--fb-on-danger));
  }
  .button-delete:hover { filter: brightness(0.92); }
  .button-delete:active { filter: brightness(0.85); }
</style>
</head>
<body style="background: #000">
  <!-- The header sits on our black, so it always uses a dark theme. -->
  <header class="page-header" data-theme="dark">
    <h1>Studio session</h1>
    <p>Recording 14, 2 min 31 s</p>
  </header>

  <main>
    <div class="dialog" role="alertdialog" aria-labelledby="dialog-title" aria-describedby="dialog-text"
         data-component="dialog" data-prop-isOpen="true">
      <h2 id="dialog-title">Delete this recording?</h2>
      <p id="dialog-text">You can't undo this.</p>
      <div class="actions">
        <button type="button" class="button button-cancel" autofocus
                data-component="button" data-prop-appearance="outline" data-prop-intent="neutral" data-prop-size="md">Cancel</button>
        <button type="button" class="button button-delete"
                data-component="button" data-prop-appearance="solid" data-prop-intent="danger" data-prop-size="md">Delete recording</button>
      </div>
    </div>
  </main>

  <script>
    // Match the header to the page's contrast level: dark, or hc-dark for either high-contrast theme.
    (function () {
      var root = document.documentElement;
      var header = document.querySelector('.page-header');
      function sync() {
        var isHighContrast = (root.getAttribute('data-theme') || '').indexOf('hc-') === 0;
        header.setAttribute('data-theme', isHighContrast ? 'hc-dark' : 'dark');
      }
      new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      sync();
    })();
  </script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Delete dialog on the black player page

**Built**
- Your `<body style="background: #000">`, unchanged.
- The title and caption sit at the top, and the open dialog sits below them. There is no scrim, so nothing dims or covers them.
- The header always uses `dark`, or `hc-dark` in either high-contrast mode, because light-mode text would be unreadable on black. A small script keeps it in step with `<html>`.
- The dialog follows the page's theme. It has a border so its edge shows against the black in dark modes.

**Check before using**
- **Token names are mostly guesses.** Your message didn't include the token list. `color.text.primary` is given, but check the other `--pds3-` names against the stylesheet.
- **A wrong name won't be obvious.** Each one has a hard-coded fallback for all four themes, so the page may look reasonable while not using Prism3's value.
- **Component ids and props are guesses too:** `dialog` with `isOpen`, and `button` with `appearance`, `intent` and `size`.
- **Nothing was rendered or tested.** I had no browser, so layout and contrast are unchecked.

**Not included**
- The buttons have no click behavior, and Escape doesn't close the dialog. You asked for the open state.
- Fonts load from Google Fonts. Remove that link if your page already provides DM Sans and Inter.
=== END FILE ===