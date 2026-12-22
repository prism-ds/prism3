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
    padding: var(--pds3-grid-sm-margin);
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }

  main {
    inline-size: 100%;
    max-inline-size: var(--pds3-container-min);
  }

  form {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-400);
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  /* Banner */
  .banner {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-150);
    padding: var(--pds3-space-200);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-lg);
    color: var(--pds3-color-text-danger);
  }
  .banner svg {
    flex: none;
    inline-size: var(--pds3-icon-size-md);
    block-size: var(--pds3-icon-size-md);
    color: var(--pds3-color-icon-danger);
  }
  .banner-content { min-inline-size: 0; }
  .banner h2 {
    margin: 0 0 var(--pds3-space-050);
    font: var(--pds3-type-body-md-strong);
  }
  .banner p {
    margin: 0;
    font: var(--pds3-type-body-md-default);
  }

  /* Fields */
  .field {
    display: flex;
    flex-direction: column;
    /* Leaves room for the Show button's 44px hit area above the input. */
    gap: max(var(--pds3-space-100), calc((44px - var(--pds3-type-label-sm-line-box)) / 2));
  }
  .label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--pds3-space-200);
  }
  .field-label {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
  }
  .input {
    inline-size: 100%;
    block-size: var(--pds3-size-md-height);
    min-block-size: var(--pds3-size-md-min-height);
    margin: 0;
    padding: 0 var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    font: var(--pds3-type-body-md-default);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .input:hover { border-color: var(--pds3-color-field-border-hover); }
  .input:focus-visible {
    border-color: var(--pds3-color-border-focus);
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  /* Buttons */
  .button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    border: 0;
    border-radius: var(--pds3-radius-md);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  .button:active {
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }

  .button-filled {
    inline-size: 100%;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
  }
  .button-filled:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button-filled:active { background: var(--pds3-color-interactive-primary-fill-pressed); }

  .button-flush {
    padding: 0;
    background: transparent;
    color: var(--pds3-color-interactive-primary-text-rest);
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
  }
  .button-flush:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-flush:active { color: var(--pds3-color-interactive-primary-text-pressed); }
  .button-flush::before {
    content: "";
    position: absolute;
    inset: min(0px, (100% - 44px) / 2);
  }

  @media (prefers-reduced-motion: reduce) {
    .input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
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
  <h1 class="visually-hidden">Sign in</h1>

  <form id="sign-in" method="post" novalidate>
    <section class="banner" aria-labelledby="banner-title"
             data-component="banner"
             data-prop-tone="danger"
             data-prop-edge="contained"
             data-prop-title="Sign-in failed"
             data-prop-headingLevel="2">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true" focusable="false">
        <circle cx="10" cy="10" r="8"></circle>
        <path d="M10 6v5"></path>
        <path d="M10 14h.01"></path>
      </svg>
      <div class="banner-content">
        <h2 id="banner-title">Sign-in failed</h2>
        <p>The email or password is wrong. Check both and try again.</p>
      </div>
    </section>

    <div class="field"
         data-component="text-field"
         data-prop-label="Email"
         data-prop-type="email"
         data-prop-autoComplete="username"
         data-prop-id="email"
         data-prop-name="email"
         data-prop-size="medium">
      <div class="label-row">
        <label class="field-label" for="email"
               data-component="field-label"
               data-prop-label="Email"
               data-prop-htmlFor="email"
               data-prop-size="medium">Email</label>
      </div>
      <input class="input" id="email" name="email" type="email" autocomplete="username"
             dir="auto" autocapitalize="none" spellcheck="false">
    </div>

    <div class="field"
         data-component="password-field"
         data-prop-label="Password"
         data-prop-autoComplete="current-password"
         data-prop-id="password"
         data-prop-name="password"
         data-prop-size="medium">
      <div class="label-row">
        <label class="field-label" for="password"
               data-component="field-label"
               data-prop-label="Password"
               data-prop-htmlFor="password"
               data-prop-size="medium">Password</label>
        <button class="button button-flush" id="reveal" type="button" aria-controls="password"
                data-component="button"
                data-prop-label="Show"
                data-prop-appearance="text"
                data-prop-size="small"
                data-prop-inset="flush"
                data-prop-type="button"><span id="reveal-text">Show</span><span class="visually-hidden"> password</span></button>
      </div>
      <input class="input" id="password" name="password" type="password" autocomplete="current-password"
             dir="auto" autocapitalize="none" spellcheck="false">
    </div>

    <button class="button button-filled" type="submit"
            data-component="button"
            data-prop-label="Sign in"
            data-prop-appearance="filled"
            data-prop-size="medium"
            data-prop-fullWidth="true"
            data-prop-type="submit">Sign in</button>
  </form>

  <p class="visually-hidden" id="live" role="status"></p>
</main>

<script>
  const form = document.getElementById("sign-in");
  const password = document.getElementById("password");
  const reveal = document.getElementById("reveal");
  const revealText = document.getElementById("reveal-text");
  const live = document.getElementById("live");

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
    live.textContent = shown ? "Your password is shown" : "Your password is hidden";
  });

  // No sign-in service is connected. Nothing is sent.
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    setShown(false);
  });
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in form

I built the error banner, the email field, the password field with its Show/Hide button, and the primary "Sign in" button. Two things you asked for are not built.

## Not built

- **Date-of-birth date picker.** Prism3 has no date picker component yet (it is only planned). I left it out rather than substitute a native date input, a text field or a custom calendar. The form therefore collects no date of birth.
- **The card around the form.** There is no card component in the catalog, and the skill's sign-in example treats it as not built. The form sits directly on the page background, with no card surface, border or shadow. The skill also allows plain surfaces built from tokens, so if you read a card that way, it is a small addition.

## Behavior

- The banner shows when the page loads, so you can see the error state. It is not announced as an alert and cannot be dismissed.
- No sign-in service is connected. Pressing "Sign in" sends nothing and returns the password to hidden.

## Ledger

**Used**
- Components: `banner`, `text-field`, `password-field`, `field-label`, `button` (a filled "Sign in" and a flush text "Show").
- Color: `background.primary`, `foreground.danger-subtle`, `text.primary`, `text.danger`, `icon.danger`, `border.danger`, `border.focus`, `field.fill`, `field.border.rest`, `field.border.hover`, `interactive.primary.fill.rest`/`hover`/`pressed`, `interactive.primary.on-fill`, `interactive.primary.text.rest`/`hover`/`pressed`.
- Type: `type.body.md.default`, `type.body.md.strong`, `type.body.sm.default`, `type.label.md.emphasis`, `type.label.sm.emphasis-link`, `type.label.sm.line-box`.
- Layout and shape: `space.050`/`100`/`150`/`200`/`400`, `size.md.height`, `size.md.min-height`, `radius.md`, `radius.lg`, `border-width.hairline`, `focus.ring.width`/`offset`/`style`, `icon.size.md`, `container.min`, `grid.sm.margin`.
- Motion: `motion.duration.fast`, `motion.duration-reduced.fast`, `motion.easing-role.default`, and the duration, easing and reduced duration of `motion.preset.state` and `motion.preset.press`.

**Composed**
- The sign-in column: the banner, two fields and the button, `space.400` apart.
- A page heading, "Sign in", that only screen readers get.

**Invented**
- The banner's error glyph is a hand-drawn circled exclamation mark, because no icon art was supplied.
- Fixed values taken from the component guidance rather than tokens: the 44px hit area and the 0.98 press scale.

**Unsure**
- **Not rendered or tested.** Token values are supplied at render time, so I have not seen the page in any mode or width. The keyboard, hover and reduced-motion passes are also not done.
- **Contrast and token checks not run.** I checked token names by eye against your list. The pair to verify first is `text.danger` on `foreground.danger-subtle`.
- **Banner style.** I used the tinted surface. An outlined brand setting would use the page color instead.
- **Component geometry.** The component contracts were not supplied, so the radii, field padding, banner padding and icon size are my estimates.
- **Column width.** I used `container.min`. If it resolves too narrow or too wide for a form, a designer should pick the width.
- **Label gap.** The space between label and input is widened where needed, so the Show button's hit area does not cover the password input.
- **Required fields.** I did not mark either field as required. Turning it on would also add the required marker.
- **Letter spacing.** The type tokens are `font` shorthands, and I did not know which spacing role each style uses, so none is applied.
=== END FILE ===