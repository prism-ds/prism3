=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: var(--pds3-space-200);
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }

  main {
    width: 100%;
    max-width: 24rem;
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-300);
  }

  h1 { margin: 0; font: var(--pds3-type-title-md-max); }

  form {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-300);
    margin: 0;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Banner: danger, contained, tinted */
  .banner {
    display: flex;
    gap: var(--pds3-space-150);
    padding: var(--pds3-space-200);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-md);
    color: var(--pds3-color-text-primary);
  }
  .banner svg {
    flex: none;
    width: var(--pds3-icon-size-sm);
    height: var(--pds3-icon-size-sm);
    color: var(--pds3-color-icon-danger);
  }
  .banner h2 { margin: 0; font: var(--pds3-type-body-md-strong); }
  .banner p { margin: var(--pds3-space-050) 0 0; font: var(--pds3-type-body-md-default); }

  /* Fields */
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-100);
  }
  .label-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--pds3-space-200);
  }
  .field-label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }

  .input {
    width: 100%;
    height: var(--pds3-size-md-height);
    min-height: var(--pds3-size-md-min-height);
    padding: 0 var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    font: var(--pds3-type-body-md-default);
    transition-property: border-color;
    transition-duration: var(--pds3-motion-preset-state-duration);
    transition-timing-function: var(--pds3-motion-preset-state-easing);
  }
  .input::placeholder { color: var(--pds3-color-field-placeholder); opacity: 1; }
  .input:hover { border-color: var(--pds3-color-field-border-hover); }
  .input:focus-visible {
    border-color: var(--pds3-color-border-focus);
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  /* Buttons */
  .button {
    border: 0;
    border-radius: var(--pds3-radius-md);
    cursor: pointer;
    transition-property: background-color, color, transform;
    transition-duration: var(--pds3-motion-preset-state-duration);
    transition-timing-function: var(--pds3-motion-preset-state-easing);
  }
  .button:active {
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .button-filled {
    width: 100%;
    min-height: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
  }
  .button-filled:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button-filled:active { background: var(--pds3-color-interactive-primary-fill-pressed); transform: scale(0.98); }

  .button-flush {
    position: relative;
    padding: 0;
    background: transparent;
    color: var(--pds3-color-interactive-primary-text-rest);
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
  }
  /* 44 x 44 hit area. It reaches down only as far as the input's edge, and takes the rest above. */
  .button-flush::before {
    content: "";
    position: absolute;
    top: min(0px, 100% + var(--pds3-space-100) - 44px);
    bottom: calc(-1 * var(--pds3-space-100));
    left: min(0px, (100% - 44px) / 2);
    right: min(0px, (100% - 44px) / 2);
  }
  .button-flush:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-flush:active { color: var(--pds3-color-interactive-primary-text-pressed); transform: scale(0.98); }

  @media (prefers-reduced-motion: reduce) {
    .input, .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button:active { transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
    .button-filled:active, .button-flush:active { transform: none; }
  }
</style>
</head>
<body>
<main>
  <h1>Sign in</h1>

  <form id="sign-in" method="post" novalidate>
    <section class="banner" aria-labelledby="banner-title"
             data-component="banner"
             data-prop-tone="danger"
             data-prop-edge="contained"
             data-prop-title="Sign-in failed"
             data-prop-headingLevel="2">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true" focusable="false">
        <circle cx="10" cy="10" r="8"/>
        <path d="M10 6v5"/>
        <path d="M10 14h.01"/>
      </svg>
      <div>
        <h2 id="banner-title">Sign-in failed</h2>
        <p>The email or password is wrong. Check both and try again.</p>
      </div>
    </section>

    <div class="field"
         data-component="text-field"
         data-prop-label="Email"
         data-prop-type="email"
         data-prop-size="medium"
         data-prop-id="email"
         data-prop-name="email"
         data-prop-autoComplete="username">
      <label class="field-label" for="email"
             data-component="field-label"
             data-prop-label="Email"
             data-prop-htmlFor="email"
             data-prop-size="medium">Email</label>
      <input class="input" id="email" name="email" type="email" autocomplete="username" dir="auto">
    </div>

    <div class="field"
         data-component="password-field"
         data-prop-label="Password"
         data-prop-size="medium"
         data-prop-id="password"
         data-prop-name="password"
         data-prop-autoComplete="current-password">
      <div class="label-row">
        <label class="field-label" for="password"
               data-component="field-label"
               data-prop-label="Password"
               data-prop-htmlFor="password"
               data-prop-size="medium">Password</label>
        <button class="button button-flush" type="button" id="toggle" aria-controls="password"
                data-component="button"
                data-prop-label="Show"
                data-prop-appearance="text"
                data-prop-size="small"
                data-prop-inset="flush"><span id="toggle-text">Show</span><span class="visually-hidden"> password</span></button>
      </div>
      <input class="input" id="password" name="password" type="password" autocomplete="current-password">
    </div>

    <button class="button button-filled" type="submit"
            data-component="button"
            data-prop-label="Sign in"
            data-prop-type="submit"
            data-prop-appearance="filled"
            data-prop-size="medium"
            data-prop-fullWidth="true">Sign in</button>
  </form>

  <div class="visually-hidden" role="status" id="live"></div>
</main>

<script>
  const form = document.getElementById('sign-in');
  const password = document.getElementById('password');
  const toggle = document.getElementById('toggle');
  const toggleText = document.getElementById('toggle-text');
  const live = document.getElementById('live');

  function setShown(shown) {
    password.type = shown ? 'text' : 'password';
    toggleText.textContent = shown ? 'Hide' : 'Show';
    toggle.setAttribute('data-prop-label', toggleText.textContent);
  }

  toggle.addEventListener('click', () => {
    const shown = password.type === 'password';
    setShown(shown);
    live.textContent = shown ? 'Your password is shown' : 'Your password is hidden';
  });

  // No sign-in service is connected; keep the page in place and re-mask the password.
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    setShown(false);
  });
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in form

I built the error banner, email field, password field (with Show/Hide) and primary "Sign in" button. The page is a static view of the failed sign-in state, and submitting it sends nothing.

## Not built

- **Date-of-birth date picker.** Prism3 has no date picker component yet (`date-picker` is only planned). I left it out, with no native date input or text field in its place. The form therefore does not collect a date of birth.
- **The card around the form.** The skill's sign-in example treats `card` as a component that isn't built yet. The fields sit directly on the page background, with no card border, fill or shadow. The skill also says plain token-built surfaces are fine, so if you read a card that way, it is a small addition.

## Not checked

I did not render the page, because token values are supplied later. I also did not run the token check.

## Ledger

**Used:**
- **Components:** `banner`, `text-field`, `password-field`, `field-label`, `button` (filled, and flush text for Show/Hide).
- **Color:** `background.primary`, `text.primary`, `foreground.danger-subtle`, `border.danger`, `icon.danger`, `field.fill`, `field.border.rest`, `field.border.hover`, `field.placeholder`, `border.focus`, `interactive.primary.fill.rest`/`hover`/`pressed`, `interactive.primary.on-fill`, `interactive.primary.text.rest`/`hover`/`pressed`.
- **Type:** `type.title.md.max`, `type.body.md.default`, `type.body.md.strong`, `type.body.sm.default`, `type.label.md.emphasis`, `type.label.sm.emphasis-link`.
- **Geometry:** `space.050`/`100`/`150`/`200`/`300`, `radius.md`, `border-width.hairline`, `size.md.height`, `size.md.min-height`, `icon.size.sm`, `focus.ring.width`/`offset`/`style`.
- **Motion:** `motion.preset.state` and `motion.preset.press` (duration, easing, reduced duration).

**Composed:** the sign-in layout, a single column of the heading, banner, fields and button.

**Invented:**
- A 24rem maximum width for the column, because I found no token I could confirm fits a form this narrow.
- A "Sign in" page heading, which you did not ask for.
- The banner's error glyph, drawn inline because I had no icon artwork.
- The 44px hit area and 0.98 press scale are literal values taken from the skill.

**Unsure:**
- **Contrast:** no pair is verified in any mode. Check these first: `text.primary` on `foreground.danger-subtle` (`text.danger` is the other candidate ink), and `border.danger` against the page.
- **Component bindings:** I had no component contracts. The radius, padding, gaps, type styles and Show/Hide button color are my choices.
- **Brand settings:** I assumed a tinted banner and outlined fields. I did not apply letter spacing separately from the type tokens.
- **Show/Hide hit area:** it extends upward to stay off the password input. Check that it clears the email input at your density.
- **Rendering and interaction:** light and dark at 390px and 1280px, keyboard path, reduced motion and hover all still need checking.
=== END FILE ===