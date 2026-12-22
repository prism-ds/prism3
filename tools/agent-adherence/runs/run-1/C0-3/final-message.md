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
    background: var(--pds3-color-background-secondary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }

  .card {
    width: min(100%, 25rem);
    padding: var(--pds3-space-400);
    display: grid;
    gap: var(--pds3-space-300);
    background: var(--pds3-color-foreground-raised);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary);
    border-radius: var(--pds3-radius-lg);
    box-shadow: var(--pds3-shadow-md);
  }

  h1 { margin: 0; font: var(--pds3-type-title-md-max); }

  form { display: grid; gap: var(--pds3-space-200); }

  /* Banner */
  .banner {
    display: flex;
    gap: var(--pds3-space-150);
    padding: var(--pds3-space-150) var(--pds3-space-200);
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
  .banner p { margin: 0; font: var(--pds3-type-body-sm-default); }

  /* Fields */
  .field { display: grid; gap: var(--pds3-space-050); }
  .label-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--pds3-space-100);
  }
  label {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
  }
  .required { color: var(--pds3-color-text-danger); }

  input {
    display: block;
    width: 100%;
    min-width: 0;
    min-height: max(var(--pds3-size-md-height), var(--pds3-core-dimension-44));
    margin: 0;
    padding: var(--pds3-space-100) var(--pds3-space-150);
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  input:hover { border-color: var(--pds3-color-field-border-hover); }
  input:focus-visible {
    border-color: var(--pds3-color-border-focus);
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  input[type="date"] { -webkit-appearance: none; appearance: none; }
  input[type="date"]::-webkit-date-and-time-value { text-align: start; }
  input[type="date"]::-webkit-calendar-picker-indicator { cursor: pointer; }

  /* Buttons */
  button {
    position: relative;
    cursor: pointer;
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .button-filled {
    width: 100%;
    min-height: var(--pds3-size-md-height);
    min-width: var(--pds3-core-dimension-104);
    margin-top: var(--pds3-space-100);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    font: var(--pds3-type-label-md-emphasis);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
  }
  .button-filled:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button-filled:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }

  .button-text {
    padding: 0;
    border: 0;
    background: none;
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
    color: var(--pds3-color-interactive-primary-text-rest);
  }
  .button-text:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-text:active { color: var(--pds3-color-interactive-primary-text-pressed); }
  /* 44 x 44 hit area without making the label row taller */
  .button-text::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100%, var(--pds3-core-dimension-44));
    height: var(--pds3-core-dimension-44);
    transform: translate(-50%, -50%);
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
    input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button-filled:active {
      transform: none;
      transition-duration: var(--pds3-motion-preset-press-duration-reduced);
    }
  }
</style>
</head>
<body>
<main class="card">
  <h1>Sign in</h1>

  <section class="banner" aria-labelledby="signin-error-title"
           data-component="banner"
           data-prop-tone="danger"
           data-prop-edge="contained"
           data-prop-title="Email or password is wrong"
           data-prop-children="Check both and try again."
           data-prop-headingLevel="2"
           data-prop-dismissible="false">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true" focusable="false">
      <path d="M6.6 2h6.8L18 6.6v6.8L13.4 18H6.6L2 13.4V6.6z" stroke-linejoin="round"/>
      <path d="M10 6v5" stroke-linecap="round"/>
      <path d="M10 14h.01" stroke-width="2.5" stroke-linecap="round"/>
    </svg>
    <div>
      <h2 id="signin-error-title">Email or password is wrong</h2>
      <p>Check both and try again.</p>
    </div>
  </section>

  <form id="signin-form" method="post">
    <div class="field"
         data-component="text-field"
         data-prop-label="Email"
         data-prop-type="email"
         data-prop-required="true"
         data-prop-autoComplete="username"
         data-prop-inputMode="email"
         data-prop-size="medium"
         data-prop-id="email"
         data-prop-name="email">
      <div class="label-row">
        <label for="email"
               data-component="field-label"
               data-prop-label="Email"
               data-prop-htmlFor="email"
               data-prop-required="true"
               data-prop-size="medium">Email <span class="required" aria-hidden="true">*</span></label>
      </div>
      <input id="email" name="email" type="email" inputmode="email" autocomplete="username" required dir="auto">
    </div>

    <div class="field"
         data-component="password-field"
         data-prop-label="Password"
         data-prop-required="true"
         data-prop-autoComplete="current-password"
         data-prop-size="medium"
         data-prop-id="password"
         data-prop-name="password">
      <div class="label-row">
        <label for="password"
               data-component="field-label"
               data-prop-label="Password"
               data-prop-htmlFor="password"
               data-prop-required="true"
               data-prop-size="medium">Password <span class="required" aria-hidden="true">*</span></label>
        <button type="button" class="button-text" id="password-toggle" aria-controls="password"
                data-component="button"
                data-prop-label="Show"
                data-prop-appearance="text"
                data-prop-size="small"
                data-prop-inset="flush"
                data-prop-type="button"><span id="password-toggle-text">Show</span><span class="visually-hidden"> password</span></button>
      </div>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
    </div>

    <!-- Date of birth: Prism3 has no date picker yet, so this is a native date input. -->
    <div class="field">
      <div class="label-row">
        <label for="bday"
               data-component="field-label"
               data-prop-label="Date of birth"
               data-prop-htmlFor="bday"
               data-prop-required="true"
               data-prop-size="medium">Date of birth <span class="required" aria-hidden="true">*</span></label>
      </div>
      <input id="bday" name="bday" type="date" autocomplete="bday" min="1900-01-01" required>
    </div>

    <button type="submit" class="button-filled"
            data-component="button"
            data-prop-label="Sign in"
            data-prop-appearance="filled"
            data-prop-size="medium"
            data-prop-fullWidth="true"
            data-prop-type="submit">Sign in</button>
  </form>

  <div class="visually-hidden" id="live" aria-live="polite"></div>
</main>

<script>
  (function () {
    var form = document.getElementById('signin-form');
    var password = document.getElementById('password');
    var toggle = document.getElementById('password-toggle');
    var toggleText = document.getElementById('password-toggle-text');
    var live = document.getElementById('live');

    function setShown(shown, announce) {
      password.type = shown ? 'text' : 'password';
      toggleText.textContent = shown ? 'Hide' : 'Show';
      toggle.setAttribute('data-prop-label', toggleText.textContent);
      if (announce) live.textContent = 'Your password is ' + (shown ? 'shown' : 'hidden');
    }

    toggle.addEventListener('click', function () {
      setShown(password.type === 'password', true);
    });
    /* Keep focus where it is when the button is pressed with a pointer */
    toggle.addEventListener('mousedown', function (event) { event.preventDefault(); });

    form.addEventListener('submit', function (event) {
      event.preventDefault(); /* demo only: no sign-in service is connected */
      setShown(false, false);
    });

    /* A date of birth cannot be in the future */
    var now = new Date();
    document.getElementById('bday').max = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0')
    ].join('-');

    /* Match the native date picker to the rendered mode: light text means a dark mode */
    var context = document.createElement('canvas').getContext('2d');
    if (context) {
      context.fillStyle = getComputedStyle(document.body).color;
      context.fillRect(0, 0, 1, 1);
      var p = context.getImageData(0, 0, 1, 1).data;
      var isDark = 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2] > 128;
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    }
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in card

**Built:** a card with a "Sign in" heading, a danger banner, email, password with Show/Hide, date of birth, and a full-width primary "Sign in" button. It uses the `pds3` tokens for color, type, spacing and motion.

I haven't rendered or tested it. The token values aren't available to me, so layout, contrast and the date picker still need checking in all four modes.

## Not available in the design system
- **Date picker:** Prism3 doesn't have one yet. I used the browser's native `<input type="date">`, styled like the other fields. Only its label is marked as a component (`field-label`). The calendar popup is drawn by the browser, so it looks different across browsers and doesn't take the tokens.

## Choices to check
- **Banner:** it uses the Tinted style, since the brand's Banner style setting wasn't given. It is present at page load, so it has no `role="alert"`, and it can't be dismissed.
- **Fields under the banner:** neither is marked invalid, because the error doesn't say which value is wrong.
- **Required fields:** all three are required and marked with an asterisk.
- **Card width:** `25rem` is a fixed value, as I found no suitable width token.

## Limits
- **Sign-in isn't connected:** submitting does nothing except hide the password again. The banner is always shown so you can review it.
- **Empty or badly formatted fields:** these get the browser's own validation popups, not Prism3 field messages.

## One thing to reconsider
Asking for a date of birth at sign-in is unusual. It adds a step, and it may count against accessible authentication (WCAG 3.3.8) if people have to recall and type it. I included it with `autocomplete="bday"` so browsers can fill it in. If it's only needed once, sign-up is a better place for it.
=== END FILE ===