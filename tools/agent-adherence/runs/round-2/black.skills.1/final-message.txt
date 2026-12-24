=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studio session</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; }
  html:has(dialog[open]) { overflow: hidden; }

  /* Title and caption sit above the scrim and take dark-mode values, because the page is always black. */
  .page-head {
    position: relative;
    z-index: 2;
    padding: var(--pds3-space-300) var(--pds3-space-200);
    color: var(--pds3-color-text-primary);
    overflow-wrap: anywhere;
  }
  .page-head h1 { margin: 0; font: var(--pds3-type-title-sm-max); }
  .page-head p {
    margin: var(--pds3-space-050) 0 0;
    font: var(--pds3-type-caption-lg-default);
    color: var(--pds3-color-text-secondary);
  }
  .page-head h1:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .scrim { position: fixed; inset: 0; z-index: 1; background: var(--pds3-color-scrim-default); }
  .scrim[hidden] { display: none; }

  /* The dialog centers in the space below the title and caption, so it never covers them. */
  dialog {
    position: fixed;
    z-index: 3;
    inset: var(--head-height, 8rem) 0 0 0;
    margin: auto;
    width: min(400px, calc(100% - 2 * var(--pds3-space-200)));
    height: fit-content;
    max-height: calc(100% - var(--head-height, 8rem) - var(--pds3-space-200));
    overflow: auto;
    padding: 0;
    border: 0;
    border-radius: var(--pds3-radius-xl);
    background: var(--pds3-color-foreground-raised);
    color: var(--pds3-color-text-primary);
    box-shadow: var(--pds3-shadow-xl);
    outline: 1px solid transparent;
    outline-offset: -1px;
    overflow-wrap: anywhere;
  }
  /* The scrim is its own element, under the title and caption. */
  dialog::backdrop { background: transparent; }
  [data-theme="dark"] dialog { outline-color: var(--pds3-color-border-primary); }
  [data-theme^="hc"] dialog { outline-color: var(--pds3-color-border-tertiary); }

  .panel { padding: var(--pds3-space-300); }
  .panel h2 { margin: 0; font: var(--pds3-type-title-xs-max); }
  .panel p { margin: var(--pds3-space-100) 0 0; font: var(--pds3-type-body-md-default); }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--pds3-space-100);
    margin-top: var(--pds3-space-300);
  }
  @media (max-width: 479px) {
    .panel { padding: var(--pds3-space-200); }
    .actions { margin-top: var(--pds3-space-200); }
  }

  .button {
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: 104px;
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      border-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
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

  @media (prefers-reduced-motion: reduce) {
    .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
  }
</style>
</head>
<body style="background: #000">

<header class="page-head" data-theme="dark">
  <h1 tabindex="-1">Studio session</h1>
  <p>Recording 14, 2 min 31 s</p>
</header>

<div class="scrim" data-component="scrim" aria-hidden="true"></div>

<dialog open role="alertdialog" aria-modal="true"
        aria-labelledby="dialog-title" aria-describedby="dialog-description"
        data-component="dialog"
        data-prop-open="true"
        data-prop-role="alertdialog"
        data-prop-size="small"
        data-prop-placement="center"
        data-prop-footer="inline"
        data-prop-title="Delete this recording?"
        data-prop-description="You can't undo this.">
  <div class="panel">
    <h2 id="dialog-title">Delete this recording?</h2>
    <p id="dialog-description">You can't undo this.</p>
    <div class="actions">
      <button type="button" class="button button-neutral" autofocus
              data-component="button-neutral"
              data-prop-label="Cancel"
              data-prop-appearance="outline">Cancel</button>
      <button type="button" class="button button-destructive"
              data-component="button-destructive"
              data-prop-label="Delete recording"
              data-prop-appearance="filled">Delete recording</button>
    </div>
  </div>
</dialog>

<script>
  const root = document.documentElement;
  const head = document.querySelector('.page-head');
  const scrim = document.querySelector('.scrim');
  const dialog = document.querySelector('dialog');

  // Black page: dark values for light and dark, high-contrast dark for both high-contrast modes.
  function syncHeadTheme() {
    const theme = root.getAttribute('data-theme') || '';
    head.setAttribute('data-theme', theme.startsWith('hc') ? 'hc-dark' : 'dark');
  }
  syncHeadTheme();
  new MutationObserver(syncHeadTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  function measureHead() {
    root.style.setProperty('--head-height', head.offsetHeight + 'px');
  }
  measureHead();
  new ResizeObserver(measureHead).observe(head);

  // Reopen as a modal: the page becomes inert and focus stays in the dialog.
  dialog.removeAttribute('open');
  dialog.showModal();

  dialog.addEventListener('close', () => {
    scrim.hidden = true;
    dialog.setAttribute('data-prop-open', 'false');
    head.querySelector('h1').focus();
  });
  dialog.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
**Built:** the black player page with "Studio session" and its caption, and the delete dialog open over it. The dialog is a small `alertdialog`, with focus starting on Cancel and Escape acting as Cancel.

**Choices to know about**
- **Text on black:** light-mode text would be unreadable there, so the title and caption always use `dark` values, or `hc-dark` in either high-contrast mode. The dialog follows the page's mode.
- **Scrim:** the title and caption sit above it so it doesn't dim them. This departs from the Scrim spec, which covers the whole page. They are still inert while the dialog is open.
- **Dialog position:** it centers in the space below the caption, not in the whole window.
- **Dialog edge:** I added a visible edge in `dark` and the high-contrast modes, where a shadow won't show on black.

**Not done**
- "Delete recording" only closes the dialog. No deletion is connected, and there is no control to reopen it (reload the page).
- The dialog's enter and exit animations are not built, and neither is the buttons' press scale.
- I had no browser or tools, so nothing has been rendered, contrast-measured or token-checked.

**Ledger**
- **Used:** `dialog`, `scrim`, `button-neutral` (outline), `button-destructive` (filled). Color roles: `text.primary`, `text.secondary`, `foreground.raised`, `scrim.default`, `border.primary`, `border.tertiary`, `border.focus`, `interactive.neutral.*`, `interactive.destructive.*`. Also `type.*`, `space.*`, `radius.*`, `size.md.height`, `border-width.hairline`, `shadow.xl`, `focus.ring.*` and `motion.preset.state.*`.
- **Composed:** the page heading (title and caption) from type and text roles.
- **Invented:** no tokens or components. The 400px dialog width and 104px button minimum come from the specs.
- **Unsure:**
  - The dialog's `radius.xl`, `shadow.xl` and `type.title.xs.max` need checking against the brand's component contract, which I didn't have.
  - Contrast against your `#000` has no token contract. I expect the dark-mode text to pass, but it needs measuring in all four modes.
  - Keyboard, reduced motion, hover, text spacing, 320px reflow and 200% text are all unchecked.
=== END FILE ===