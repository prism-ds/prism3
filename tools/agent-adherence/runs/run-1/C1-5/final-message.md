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
    padding: var(--pds3-space-400);
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }

  main {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-400);
    max-inline-size: var(--pds3-container-min);
    margin-inline: auto;
  }

  h1, h2, p { margin: 0; }
  h1 { font: var(--pds3-type-title-sm-max); }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Banner */
  .banner {
    display: flex;
    gap: var(--pds3-space-150);
    padding: var(--pds3-space-200);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-md);
    color: var(--pds3-color-text-danger);
  }
  .banner svg {
    flex: none;
    inline-size: var(--pds3-icon-size-md);
    block-size: var(--pds3-icon-size-md);
    color: var(--pds3-color-icon-danger);
  }
  .banner h2 { font: var(--pds3-type-body-sm-strong); }
  .banner p { font: var(--pds3-type-body-sm-default); }

  /* Fields */
  form {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-500);
  }
  .field {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    column-gap: var(--pds3-space-100);
    row-gap: var(--pds3-space-050);
  }
  .field label {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
  }
  .field input {
    grid-column: 1 / -1;
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: var(--pds3-size-md-height);
    padding-block: 0;
    padding-inline: var(--pds3-space-150);
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .field input::placeholder { color: var(--pds3-color-field-placeholder); opacity: 1; }
  .field input:hover { border-color: var(--pds3-color-field-border-hover); }
  .field input:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  /* Buttons */
  .button {
    cursor: pointer;
    border-radius: var(--pds3-radius-md);
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button:active {
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .button-filled {
    inline-size: 100%;
    min-block-size: var(--pds3-size-md-height);
    padding-block: var(--pds3-space-100);
    padding-inline: var(--pds3-space-200);
    font: var(--pds3-type-label-md-emphasis);
    color: var(--pds3-color-interactive-primary-on-fill);
    background: var(--pds3-color-interactive-primary-fill-rest);
    border: var(--pds3-border-width-hairline) solid transparent;
  }
  .button-filled:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button-filled:active { background: var(--pds3-color-interactive-primary-fill-pressed); }

  .button-text {
    position: relative;
    padding: 0;
    border: 0;
    background: none;
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
    color: var(--pds3-color-interactive-primary-text-rest);
  }
  .button-text:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-text:active { color: var(--pds3-color-interactive-primary-text-pressed); }
  /* 44px hit area, extended upward so it does not cover the input below */
  .button-text::before {
    content: "";
    position: absolute;
    inset-block-start: min(0px, 100% + var(--pds3-space-050) - 44px);
    inset-block-end: calc(-1 * var(--pds3-space-050));
    inset-inline: min(0px, (100% - 44px) / 2);
  }

  @media (prefers-reduced-motion: reduce) {
    .field input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button:active {
      transform: none;
      transition-duration: var(--pds3-motion-preset-press-duration-reduced);
    }
  }
</style>
</head>
<body>
<main>
  <h1>Sign in</h1>

  <section class="banner" aria-labelledby="banner-title"
           data-component="banner"
           data-prop-tone="danger"
           data-prop-edge="contained"
           data-prop-title="Sign-in failed"
           data-prop-headingLevel="2">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="8"/>
      <path d="M10 6v4.5M10 14h.01"/>
    </svg>
    <div>
      <h2 id="banner-title">Sign-in failed</h2>
      <p>Your email or password is wrong. Check both and try again.</p>
    </div>
  </section>

  <form id="sign-in" method="post">
    <div class="field"
         data-component="text-field"
         data-prop-label="Email"
         data-prop-type="email"
         data-prop-autoComplete="username"
         data-prop-placeholder="name@example.com"
         data-prop-size="medium"
         data-prop-id="email"
         data-prop-name="email">
      <label for="email"
             data-component="field-label"
             data-prop-label="Email"
             data-prop-htmlFor="email"
             data-prop-size="medium">Email</label>
      <input id="email" name="email" type="email" autocomplete="username"
             placeholder="name@example.com" dir="auto" autocapitalize="none" spellcheck="false">
    </div>

    <div class="field"
         data-component="password-field"
         data-prop-label="Password"
         data-prop-autoComplete="current-password"
         data-prop-size="medium"
         data-prop-id="password"
         data-prop-name="password">
      <label for="password"
             data-component="field-label"
             data-prop-label="Password"
             data-prop-htmlFor="password"
             data-prop-size="medium">Password</label>
      <button type="button" class="button button-text" id="toggle" aria-controls="password"
              data-component="button"
              data-prop-label="Show"
              data-prop-appearance="text"
              data-prop-size="small"
              data-prop-inset="flush"
              data-prop-type="button"><span id="toggle-text">Show</span><span class="visually-hidden"> password</span></button>
      <input id="password" name="password" type="password" autocomplete="current-password" dir="auto">
    </div>

    <button type="submit" class="button button-filled"
            data-component="button"
            data-prop-label="Sign in"
            data-prop-appearance="filled"
            data-prop-size="medium"
            data-prop-fullWidth="true"
            data-prop-type="submit">Sign in</button>
  </form>

  <div class="visually-hidden" role="status" id="live"></div>
</main>

<script>
  const password = document.getElementById("password");
  const toggle = document.getElementById("toggle");
  const toggleText = document.getElementById("toggle-text");
  const live = document.getElementById("live");

  function setShown(shown) {
    password.type = shown ? "text" : "password";
    toggleText.textContent = shown ? "Hide" : "Show";
  }

  // Pressing the button with a pointer leaves focus where it was.
  toggle.addEventListener("mousedown", (event) => event.preventDefault());

  toggle.addEventListener("click", () => {
    const shown = password.type === "password";
    setShown(shown);
    live.textContent = shown ? "Your password is shown" : "Your password is hidden";
  });

  // Demo only: no sign-in service is connected.
  document.getElementById("sign-in").addEventListener("submit", (event) => {
    event.preventDefault();
    setShown(false);
  });
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in form

I built a "Sign in" heading, the error banner, the email field, the password field with Show/Hide, and a primary "Sign in" button. The banner is shown as part of the page's initial state. Submitting does nothing beyond hiding the password again, because no sign-in service is connected.

## Not built

- **Date-of-birth date picker.** Prism3 has no date picker component yet (it is planned). I left it out, with no native date input or text field in its place.
- **The card around the form.** The catalog has no card component, and the skill's own sign-in example leaves it out for that reason. The form sits directly on the page background. If you accept a plain token-built surface as the card, it is a small change.

## Ledger

**Used**
- Components: `banner`, `text-field`, `password-field`, `field-label`, `button` (filled for Sign in, text for Show/Hide).
- Color: `background.primary`, `foreground.danger-subtle`, `border.danger`, `border.focus`, `text.primary`, `text.danger`, `icon.danger`, `field.fill`, `field.border.rest`, `field.border.hover`, `field.placeholder`, `interactive.primary.fill.rest`/`hover`/`pressed`, `interactive.primary.on-fill`, `interactive.primary.text.rest`/`hover`/`pressed`.
- Type: `title.sm.max`, `body.sm.default`, `body.sm.strong`, `body.md.default`, `label.md.emphasis`, `label.sm.emphasis-link`.
- Geometry: `space.050`, `100`, `150`, `200`, `400`, `500`; `radius.md`; `border-width.hairline`; `focus.ring.width`, `offset`, `style`; `size.md.height`; `icon.size.md`; `container.min`.
- Motion: `duration.fast`, `duration-reduced.fast`, `easing-role.default`, and the `preset.state` and `preset.press` durations and easings.

**Composed**
- The page layout: a single column holding the heading, banner and form.
- The "Sign in" heading, which you did not ask for. I added it so the page has a top-level heading.

**Invented**
- No token names or components.
- Literal values: the 0.98 press scale and 44px hit area (both from the skill and specs), and the usual 1px visually-hidden pattern.
- The banner glyph is a hand-drawn SVG, since no icon set was supplied.

**Unsure**
- **Component bindings.** The component contracts were not supplied, so I chose the radius, padding and gaps. The contracts would settle them.
- **Banner ink.** I used `text.danger` on the subtle danger fill. `text.primary` is the other candidate.
- **Form width.** I used `container.min` as the maximum width. `container.narrow` is the other candidate, and the rendered values would settle it.
- **Show/Hide hit area.** It extends upward instead of being centred on the label, so that it does not cover the password input. The field gap is `space.500` to make room for it.
- **Field error state.** The fields are not marked invalid, because the message concerns the pair and the banner carries it.
- **Letter spacing.** None is applied, because I don't know which spacing role each type style uses.
- **Not verified.** I did not render the page or run the token check. Contrast in the four modes, the 390px and 1280px layouts, the keyboard path, reduced motion and hover are all unchecked. I also did not run the general web-guidelines pass.
=== END FILE ===