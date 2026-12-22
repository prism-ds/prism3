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

  .card {
    width: 100%;
    max-width: 25rem;
    padding: var(--pds3-space-400);
    background: var(--pds3-color-foreground-primary);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-primary);
    border-radius: var(--pds3-radius-xl);
  }

  .card h1 {
    margin: 0 0 var(--pds3-space-300);
    font: var(--pds3-type-title-sm-max);
  }

  form {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-300);
  }

  /* Banner */
  .banner {
    display: flex;
    gap: var(--pds3-space-150);
    margin-bottom: var(--pds3-space-300);
    padding: var(--pds3-space-200);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-md);
    color: var(--pds3-color-text-primary);
  }
  .banner svg {
    flex: none;
    width: var(--pds3-icon-size-md);
    height: var(--pds3-icon-size-md);
    color: var(--pds3-color-icon-danger);
  }
  .banner h2 { margin: 0; font: var(--pds3-type-body-md-strong); }
  .banner p { margin: var(--pds3-space-050) 0 0; font: var(--pds3-type-body-md-default); }

  /* Fields */
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-050);
  }
  .label-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--pds3-space-200);
    min-height: var(--pds3-type-body-sm-line-box);
  }
  .field-label {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
  }
  .required-marker { color: var(--pds3-color-text-secondary); }

  .input {
    width: 100%;
    height: var(--pds3-size-md-height);
    min-height: var(--pds3-size-md-min-height);
    padding: 0 var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    color: var(--pds3-color-text-primary);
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
  .button-filled:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
  }

  .button-flush {
    position: relative;
    height: var(--pds3-type-body-sm-line-box);
    padding: 0;
    background: transparent;
    color: var(--pds3-color-interactive-primary-text-rest);
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
  }
  .button-flush:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-flush:active {
    color: var(--pds3-color-interactive-primary-text-pressed);
    transform: scale(0.98);
  }
  /* 44px hit area. It reaches mostly upward so it stays off the input below. */
  .button-flush::before {
    content: "";
    position: absolute;
    left: min(0px, (100% - 44px) / 2);
    right: min(0px, (100% - 44px) / 2);
    bottom: calc(-1 * var(--pds3-space-050));
    top: min(0px, 100% + var(--pds3-space-050) - 44px);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .input, .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button { transition-property: background-color, color; }
    .button:active { transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
    .button-filled:active, .button-flush:active { transform: none; }
  }
</style>
</head>
<body>
<main class="card">
  <h1>Sign in</h1>

  <section class="banner" aria-labelledby="banner-title"
           data-component="banner"
           data-prop-tone="danger"
           data-prop-edge="contained"
           data-prop-title="Sign-in failed"
           data-prop-headingLevel="2"
           data-prop-children="The email or password is wrong. Check both and try again.">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false">
      <path d="M6.7 2h6.6L18 6.7v6.6L13.3 18H6.7L2 13.3V6.7z"/>
      <path d="M10 6v5M10 13.5v.5" stroke-linecap="round"/>
    </svg>
    <div>
      <h2 id="banner-title">Sign-in failed</h2>
      <p>The email or password is wrong. Check both and try again.</p>
    </div>
  </section>

  <form id="sign-in-form" method="post">
    <div class="field"
         data-component="text-field"
         data-prop-label="Email"
         data-prop-type="email"
         data-prop-size="medium"
         data-prop-required="true"
         data-prop-autoComplete="username"
         data-prop-placeholder="name@example.com"
         data-prop-id="email"
         data-prop-name="email">
      <div class="label-row">
        <label class="field-label" for="email"
               data-component="field-label"
               data-prop-label="Email"
               data-prop-htmlFor="email"
               data-prop-required="true"
               data-prop-size="medium">Email <span class="required-marker" aria-hidden="true">*</span></label>
      </div>
      <input class="input" id="email" name="email" type="email" autocomplete="username"
             placeholder="name@example.com" dir="auto" required>
    </div>

    <div class="field"
         data-component="password-field"
         data-prop-label="Password"
         data-prop-size="medium"
         data-prop-required="true"
         data-prop-autoComplete="current-password"
         data-prop-id="password"
         data-prop-name="password">
      <div class="label-row">
        <label class="field-label" for="password"
               data-component="field-label"
               data-prop-label="Password"
               data-prop-htmlFor="password"
               data-prop-required="true"
               data-prop-size="medium">Password <span class="required-marker" aria-hidden="true">*</span></label>
        <button class="button button-flush" id="reveal" type="button" aria-controls="password"
                data-component="button"
                data-prop-label="Show"
                data-prop-appearance="text"
                data-prop-size="small"
                data-prop-inset="flush"
                data-prop-type="button"><span id="reveal-text">Show</span><span class="visually-hidden"> password</span></button>
      </div>
      <input class="input" id="password" name="password" type="password"
             autocomplete="current-password" required>
    </div>

    <button class="button button-filled" type="submit"
            data-component="button"
            data-prop-label="Sign in"
            data-prop-appearance="filled"
            data-prop-size="medium"
            data-prop-fullWidth="true"
            data-prop-type="submit">Sign in</button>
  </form>

  <div class="visually-hidden" id="announcer" role="status"></div>
</main>

<script>
  const form = document.getElementById("sign-in-form");
  const password = document.getElementById("password");
  const reveal = document.getElementById("reveal");
  const revealText = document.getElementById("reveal-text");
  const announcer = document.getElementById("announcer");

  function setShown(shown) {
    password.type = shown ? "text" : "password";
    revealText.textContent = shown ? "Hide" : "Show";
    reveal.dataset.propLabel = revealText.textContent;
  }

  // Keep focus where it is when the button is pressed with a pointer.
  reveal.addEventListener("mousedown", (event) => event.preventDefault());

  reveal.addEventListener("click", () => {
    const shown = password.type === "password";
    setShown(shown);
    announcer.textContent = shown ? "Your password is shown" : "Your password is hidden";
  });

  // No sign-in service is connected, so the form is not sent anywhere.
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    setShown(false);
  });
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in card

I built the card with a "Sign in" heading, an error banner, an email field, a password field with Show/Hide, and a primary "Sign in" button.

## Not built

**The date-of-birth date picker.** Prism3 has no date picker component yet (it is planned). I left it out rather than substitute a native date input or a text field, so the card does not collect a date of birth.

## Limits

- **No sign-in service:** submitting hides the password and sends nothing. The error banner is always shown, as a static error state.
- **Not checked:** I did not run the token check, measure contrast or render the page.

## Ledger

**Used**
- Components: `banner`, `text-field`, `password-field`, `field-label`, `button` (filled for Sign in, flush text for Show/Hide).
- Color roles:
  - `color.background.primary`, `color.foreground.primary`, `color.foreground.danger-subtle`
  - `color.text.primary`, `color.text.secondary`, `color.icon.danger`
  - `color.border.primary`, `color.border.danger`, `color.border.focus`
  - `color.field.fill`, `color.field.border.rest`, `color.field.border.hover`, `color.field.placeholder`
  - `color.interactive.primary.fill.rest`, `.hover`, `.pressed`, `color.interactive.primary.on-fill`
  - `color.interactive.primary.text.rest`, `.hover`, `.pressed`
- Type: `type.title.sm.max`, `type.body.md.default`, `type.body.md.strong`, `type.body.sm.default`, `type.body.sm.line-box`, `type.label.md.emphasis`, `type.label.sm.emphasis-link`.
- Geometry: `space.050`, `.100`, `.150`, `.200`, `.300`, `.400`; `radius.md`, `radius.xl`; `border-width.hairline`; `size.md.height`, `size.md.min-height`; `icon.size.md`; `focus.ring.width`, `.offset`, `.style`.
- Motion: `motion.preset.state` and `motion.preset.press` (duration, easing, reduced duration).

**Composed**
- The card: a plain surface made from tokens, since there is no card component among those given.
- The "Sign in" heading, which you did not ask for. It gives the banner's level-2 title a parent in the page outline.
- The page layout and the form column.

**Invented**
- Card width of `25rem`: I found no token that clearly means a form-card width.
- Raw values for the 44px hit area, the 0.98 press scale and the visually hidden text.
- The banner's octagon glyph and the `*` required marker, drawn here because no artwork was supplied.

**Unsure**
- **Component bindings:** the resolved component contracts were not provided. The padding, radius, banner type styles and Tinted banner style are my choices.
- **Show/Hide button:** I used `button`; `button-neutral` may be what the real component uses.
- **Hit area:** the Show/Hide target reaches mostly upward, not centered, so it does not cover the password input.
- **Letter spacing:** not applied separately, because the role for each type style was not given.
- **Contrast:** token values were not supplied. Check these pairs in all four modes:
  - `text.primary` on `foreground.primary`, `foreground.danger-subtle` and `field.fill`
  - `text.secondary` and `interactive.primary.text.rest` on `foreground.primary`
  - `on-fill` on `fill.rest`
  - `field.placeholder` on `field.fill`
  - `icon.danger` on `foreground.danger-subtle`
  - `border.danger`, `field.border.rest` and `border.focus` against `foreground.primary`
- **Views not seen:** light and dark at 390px and 1280px.
- **Passes not made:** keyboard path, reduced motion and hover.
=== END FILE ===