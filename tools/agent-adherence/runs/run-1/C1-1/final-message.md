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
    padding: var(--pds3-space-300) var(--pds3-space-200);
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }

  main {
    inline-size: 100%;
    max-inline-size: 25rem;
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-300);
  }

  h1 { margin: 0; font: var(--pds3-type-title-sm-max); }

  form {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-300);
    margin: 0;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Banner */
  .banner {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-150);
    padding: var(--pds3-space-200);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-md);
    color: var(--pds3-color-text-primary);
  }
  .banner svg {
    flex: none;
    inline-size: var(--pds3-icon-size-md);
    block-size: var(--pds3-icon-size-md);
    color: var(--pds3-color-icon-danger);
  }
  .banner h2 { margin: 0; font: var(--pds3-type-body-md-strong); }
  .banner p { margin: var(--pds3-space-050) 0 0; font: var(--pds3-type-body-md-default); }

  /* Fields */
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-075);
  }
  .label-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--pds3-space-200);
  }
  label {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
  }
  .marker { color: var(--pds3-color-text-secondary); }

  input {
    inline-size: 100%;
    block-size: var(--pds3-size-md-height);
    min-block-size: var(--pds3-size-md-min-height);
    margin: 0;
    padding: 0 var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  input::placeholder { color: var(--pds3-color-field-placeholder); opacity: 1; }
  input:hover { border-color: var(--pds3-color-field-border-hover); }
  input:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
    border-color: var(--pds3-color-border-focus);
  }

  /* Buttons */
  button {
    position: relative;
    margin: 0;
    cursor: pointer;
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  button:active {
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .button-filled {
    inline-size: 100%;
    min-block-size: max(var(--pds3-size-md-height), var(--pds3-size-md-min-height));
    padding: var(--pds3-space-100) var(--pds3-space-200);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
  }
  .button-filled:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button-filled:active { background: var(--pds3-color-interactive-primary-fill-pressed); }

  .button-text-flush {
    flex: none;
    block-size: var(--pds3-type-body-sm-line-box);
    min-inline-size: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--pds3-color-interactive-primary-text-rest);
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
  }
  .button-text-flush:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-text-flush:active { color: var(--pds3-color-interactive-primary-text-pressed); }
  /* 44px hit area. It grows upward into the gap between fields, so it never covers an input. */
  .button-text-flush::before {
    content: "";
    position: absolute;
    bottom: calc(-1 * var(--pds3-space-050));
    left: 50%;
    transform: translateX(-50%);
    inline-size: max(100%, var(--pds3-size-md-min-height));
    block-size: var(--pds3-size-md-min-height);
  }

  @media (prefers-reduced-motion: reduce) {
    input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    button { transition-property: background-color, color; transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    button:active { transform: none; transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
  }
</style>
</head>
<body>
<main>
  <h1>Sign in</h1>

  <form id="sign-in-form">
    <section class="banner" aria-labelledby="banner-title"
      data-component="banner"
      data-prop-tone="danger"
      data-prop-edge="contained"
      data-prop-headingLevel="2"
      data-prop-title="Sign-in failed"
      data-prop-children="The email or password is wrong. Check both and try again.">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true" focusable="false">
        <path d="M6.7 2.5h6.6l4.2 4.2v6.6l-4.2 4.2H6.7l-4.2-4.2V6.7z" stroke-linejoin="round"/>
        <path d="M10 6.5v4.25"/>
        <path d="M10 13.75v.01"/>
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
      data-prop-required="true"
      data-prop-autoComplete="username"
      data-prop-inputMode="email"
      data-prop-id="email"
      data-prop-name="email">
      <label for="email"
        data-component="field-label"
        data-prop-label="Email"
        data-prop-htmlFor="email"
        data-prop-size="medium"
        data-prop-required="true">Email <span class="marker" aria-hidden="true">*</span></label>
      <input id="email" name="email" type="email" inputmode="email" autocomplete="username" dir="auto" required>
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
        <label for="password"
          data-component="field-label"
          data-prop-label="Password"
          data-prop-htmlFor="password"
          data-prop-size="medium"
          data-prop-required="true">Password <span class="marker" aria-hidden="true">*</span></label>
        <button type="button" class="button-text-flush" id="password-toggle" aria-controls="password"
          data-component="button"
          data-prop-label="Show"
          data-prop-appearance="text"
          data-prop-size="small"
          data-prop-inset="flush"
          data-prop-type="button"><span id="toggle-word">Show</span><span class="visually-hidden"> password</span></button>
      </div>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
    </div>

    <button type="submit" class="button-filled"
      data-component="button"
      data-prop-label="Sign in"
      data-prop-appearance="filled"
      data-prop-size="medium"
      data-prop-fullWidth="true"
      data-prop-type="submit">Sign in</button>
  </form>

  <div class="visually-hidden" role="status" id="announcer"></div>
</main>

<script>
  (function () {
    var form = document.getElementById("sign-in-form");
    var input = document.getElementById("password");
    var toggle = document.getElementById("password-toggle");
    var word = document.getElementById("toggle-word");
    var announcer = document.getElementById("announcer");

    function setShown(shown) {
      input.type = shown ? "text" : "password";
      word.textContent = shown ? "Hide" : "Show";
      toggle.setAttribute("data-prop-label", word.textContent);
    }

    // Pressing the button with a pointer leaves focus where it was.
    toggle.addEventListener("mousedown", function (event) { event.preventDefault(); });

    toggle.addEventListener("click", function () {
      var shown = input.type === "password";
      setShown(shown);
      announcer.textContent = shown ? "Your password is shown" : "Your password is hidden";
    });

    // No sign-in service is connected: keep the page in place and mask the password again.
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      setShown(false);
    });
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in form

I built a "Sign in" heading, an error banner, an email field, a password field with Show/Hide, and a primary "Sign in" button. No sign-in service is connected, so submitting does nothing beyond masking the password again. The error banner is always shown, as a static example of the failed state.

## Not built
- **Date-of-birth date picker.** Prism3 has no date picker component yet (it is planned). I left it out rather than substitute a native date input or a text field, so the form does not collect a date of birth.
- **The card around the form.** The skill says Prism3 has no card component yet (it is planned). I left out the surface, border and radius, so the form sits directly on the page background.

## Not checked
I did not render the page, and I had no token values. These are still to do:
- Contrast in all four modes.
- The `score-consumption` token check. I only matched token names against your list by reading.
- Light and dark views at 390px and 1280px.
- The keyboard, reduced-motion and hover passes.

## Ledger

**Used**
- Components: `banner`, `text-field`, `password-field`, `field-label`, `button` (`filled` for Sign in, flush `text` for Show/Hide).
- Color: `background.primary`, `text.primary`, `text.secondary`, `foreground.danger-subtle`, `border.danger`, `icon.danger`, `field.fill`, `field.border.rest`, `field.border.hover`, `field.placeholder`, `border.focus`, `interactive.primary.fill.rest`, `.hover` and `.pressed`, `interactive.primary.on-fill`, `interactive.primary.text.rest`, `.hover` and `.pressed`.
- Type: `type.title.sm.max`, `type.body.md.default`, `type.body.md.strong`, `type.body.sm.default`, `type.body.sm.line-box`, `type.label.md.emphasis`, `type.label.sm.emphasis-link`.
- Geometry: `space.050`, `.075`, `.100`, `.150`, `.200`, `.300`, `radius.md`, `border-width.hairline`, `size.md.height`, `size.md.min-height`, `icon.size.md`, `focus.ring.width`, `.offset` and `.style`.
- Motion: `motion.duration.fast`, `motion.duration-reduced.fast`, `motion.easing-role.default`, and the duration, easing and reduced duration of `motion.preset.state` and `motion.preset.press`.

**Composed**
- The layout: a single column holding the page heading, banner, fields and button.

**Invented**
- A 25rem maximum width for the column, because I couldn't tell whether any container token suits a form.
- The banner glyph is drawn inline (an octagon with an exclamation mark), since no icon set was supplied.
- The asterisk used as the required marker.

**Unsure**
- **Banner text ink:** I used `text.primary`; `text.danger` is the other candidate. The banner's component contract would settle it.
- **Component bindings:** radius, padding, gaps, banner title style and marker color are my choices, because the resolved component contracts were not supplied.
- **Letter spacing:** I set none, because I don't know which role each type style uses.
- **Added content:** the "Sign in" heading and the banner title "Sign-in failed" were not in your request. Remove them if you don't want them.
=== END FILE ===