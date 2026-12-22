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
    padding: var(--pds3-space-400);
    background: var(--pds3-color-background-secondary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }

  .card {
    width: 100%;
    max-width: 25rem;
    padding: var(--pds3-space-600);
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-400);
    background: var(--pds3-color-background-primary);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary);
    border-radius: var(--pds3-radius-lg);
    box-shadow: var(--pds3-shadow-md);
  }

  h1 { margin: 0; font: var(--pds3-type-title-md-max); }

  /* Banner: danger, contained, tinted */
  .banner {
    display: flex;
    gap: var(--pds3-space-200);
    padding: var(--pds3-space-300);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-md);
  }
  .banner svg {
    flex: none;
    width: var(--pds3-icon-size-md);
    height: var(--pds3-icon-size-md);
    color: var(--pds3-color-icon-danger);
  }
  .banner h2 { margin: 0; font: var(--pds3-type-body-md-strong); }
  .banner p { margin: var(--pds3-space-050) 0 0; font: var(--pds3-type-body-sm-default); }

  form { display: flex; flex-direction: column; gap: var(--pds3-space-400); margin: 0; }

  .field { display: flex; flex-direction: column; gap: var(--pds3-space-100); min-width: 0; }

  .label-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--pds3-space-200);
  }

  .label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }

  .input {
    width: 100%;
    min-width: 0;
    min-height: max(44px, var(--pds3-size-md-height));
    margin: 0;
    padding: var(--pds3-space-200) var(--pds3-space-300);
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .input::placeholder { color: var(--pds3-color-field-placeholder); opacity: 1; }
  .input:hover { border-color: var(--pds3-color-field-border-hover); }
  .input:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
    border-color: var(--pds3-color-border-focus);
  }

  .button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  .button::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: 100%;
    height: 100%;
    min-width: 44px;
    min-height: 44px;
    transform: translate(-50%, -50%);
  }

  .button-primary {
    width: 100%;
    min-height: var(--pds3-size-md-height);
    margin-top: var(--pds3-space-100);
    padding: var(--pds3-space-100) var(--pds3-space-400);
    font: var(--pds3-type-label-md-emphasis);
    color: var(--pds3-color-interactive-primary-on-fill);
    background: var(--pds3-color-interactive-primary-fill-rest);
  }
  .button-primary:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button-primary:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
  }

  .button-reveal {
    flex: none;
    padding: 0;
    border: 0;
    background: none;
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
    color: var(--pds3-color-interactive-primary-text-rest);
  }
  .button-reveal:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-reveal:active { color: var(--pds3-color-interactive-primary-text-pressed); }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button-primary:active {
      transform: none;
      transition-duration: var(--pds3-motion-preset-press-duration-reduced);
    }
  }
</style>
</head>
<body>
<main class="card">
  <h1>Sign in</h1>

  <section class="banner" aria-labelledby="error-title"
           data-component="banner"
           data-prop-tone="danger"
           data-prop-edge="contained"
           data-prop-headingLevel="2"
           data-prop-title="Email or password is wrong"
           data-prop-children="Check both and try again.">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true" focusable="false">
      <path d="M6.6 2h6.8L18 6.6v6.8L13.4 18H6.6L2 13.4V6.6z" stroke-linejoin="round"/>
      <path d="M10 6v5M10 13.5v.5" stroke-linecap="round"/>
    </svg>
    <div>
      <h2 id="error-title">Email or password is wrong</h2>
      <p>Check both and try again.</p>
    </div>
  </section>

  <form id="sign-in">
    <div class="field"
         data-component="text-field"
         data-prop-label="Email"
         data-prop-type="email"
         data-prop-id="email"
         data-prop-name="email"
         data-prop-autoComplete="username"
         data-prop-placeholder="name@example.com"
         data-prop-required="true">
      <label class="label" for="email"
             data-component="field-label"
             data-prop-label="Email"
             data-prop-htmlFor="email"
             data-prop-size="medium"
             data-prop-required="true">Email <span aria-hidden="true">*</span></label>
      <input class="input" id="email" name="email" type="email" autocomplete="username"
             placeholder="name@example.com" dir="auto" required>
    </div>

    <div class="field"
         data-component="password-field"
         data-prop-label="Password"
         data-prop-id="password"
         data-prop-name="password"
         data-prop-autoComplete="current-password"
         data-prop-required="true">
      <div class="label-row">
        <label class="label" for="password"
               data-component="field-label"
               data-prop-label="Password"
               data-prop-htmlFor="password"
               data-prop-size="medium"
               data-prop-required="true">Password <span aria-hidden="true">*</span></label>
        <button class="button button-reveal" id="reveal" type="button" aria-controls="password"
                data-component="button"
                data-prop-label="Show"
                data-prop-appearance="text"
                data-prop-size="small"
                data-prop-inset="flush"><span id="reveal-text">Show</span><span class="visually-hidden"> password</span></button>
      </div>
      <input class="input" id="password" name="password" type="password"
             autocomplete="current-password" required>
    </div>

    <!-- Date of birth: Prism3 has no date picker component yet, so this is a native date input. -->
    <div class="field">
      <label class="label" for="dob"
             data-component="field-label"
             data-prop-label="Date of birth"
             data-prop-htmlFor="dob"
             data-prop-size="medium"
             data-prop-required="true">Date of birth <span aria-hidden="true">*</span></label>
      <input class="input" id="dob" name="dob" type="date" autocomplete="bday" min="1900-01-01" required>
    </div>

    <button class="button button-primary" type="submit"
            data-component="button"
            data-prop-label="Sign in"
            data-prop-type="submit"
            data-prop-appearance="filled"
            data-prop-size="medium"
            data-prop-fullWidth="true">Sign in</button>
  </form>

  <div class="visually-hidden" id="live" role="status"></div>
</main>

<script>
  (function () {
    var password = document.getElementById("password");
    var reveal = document.getElementById("reveal");
    var revealText = document.getElementById("reveal-text");
    var live = document.getElementById("live");
    var dob = document.getElementById("dob");

    function setShown(shown) {
      password.type = shown ? "text" : "password";
      revealText.textContent = shown ? "Hide" : "Show";
      reveal.setAttribute("data-prop-label", revealText.textContent);
    }

    reveal.addEventListener("click", function () {
      var shown = password.type === "password";
      setShown(shown);
      live.textContent = shown ? "Your password is shown" : "Your password is hidden";
    });

    document.getElementById("sign-in").addEventListener("submit", function (event) {
      event.preventDefault(); // No sign-in service is connected.
      setShown(false);
    });

    var now = new Date();
    dob.max = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    // Match the browser's own date picker to the supplied light or dark values.
    function matchColorScheme() {
      var context = document.createElement("canvas").getContext("2d");
      if (!context) return;
      context.fillStyle = getComputedStyle(document.querySelector(".card")).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      var c = context.getImageData(0, 0, 1, 1).data;
      var light = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 128;
      document.documentElement.style.colorScheme = light ? "light" : "dark";
    }
    window.addEventListener("load", matchColorScheme);
    dob.addEventListener("focus", matchColorScheme);
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in card

I built a card with a "Sign in" heading, a danger banner, email, password (with Show/Hide) and date-of-birth fields, and a full-width primary button. I haven't rendered or tested it in a browser.

## Not built as asked
- **Date picker:** Prism3 has no date picker component (it is listed as planned), and `text-field` doesn't allow `type="date"`. I used the browser's native date input, styled with Prism3 tokens, under a `field-label`. The input has no `data-component`.
- **Picker appearance:** the calendar popup and calendar icon are drawn by the browser, so they don't use the tokens and vary between browsers. A script sets light or dark to match the card, but it can't apply your high-contrast colors to them.

## Choices to check
- **Date of birth at sign-in:** it adds a step for every returning user, and the banner only mentions email and password. If it is used to verify identity, check it against WCAG 3.3.8 (Accessible Authentication) and decide what the error should say when the date is wrong.
- **Required fields:** all three are marked required and use the browser's built-in validation messages. Per-field validation on blur is not built.
- **Submitting:** no sign-in service is connected, so submitting only hides the password again. The banner is always shown, as a page-load state without `role="alert"`. If you insert it after a failed attempt, announce it through a live region.
- **Banner style:** I used the tinted style.
=== END FILE ===