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
    background: var(--pds3-color-foreground-raised);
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
    width: var(--pds3-icon-size-sm);
    height: var(--pds3-icon-size-sm);
    color: var(--pds3-color-icon-danger);
  }
  .banner h2 { margin: 0; font: var(--pds3-type-body-md-strong); }
  .banner p { margin: var(--pds3-space-050) 0 0; font: var(--pds3-type-body-sm-default); }

  form { display: flex; flex-direction: column; gap: var(--pds3-space-400); margin: 0; }

  .field { display: flex; flex-direction: column; gap: var(--pds3-space-100); min-width: 0; }

  .label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--pds3-space-200);
  }

  label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }
  .required { color: var(--pds3-color-text-danger); margin-inline-start: var(--pds3-space-050); }

  input {
    display: block;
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
  input::placeholder { color: var(--pds3-color-field-placeholder); }
  input:hover { border-color: var(--pds3-color-field-border-hover); }
  input:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
    border-color: var(--pds3-color-border-focus);
  }
  input[type="date"] { -webkit-appearance: none; appearance: none; text-align: start; }
  input[type="date"]::-webkit-date-and-time-value { text-align: start; }
  input[type="date"]::-webkit-calendar-picker-indicator { cursor: pointer; }

  button { cursor: pointer; }
  button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Show/Hide: small text button, flush, one label line tall */
  .reveal {
    position: relative;
    flex: none;
    padding: 0;
    border: 0;
    background: none;
    border-radius: var(--pds3-radius-sm);
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
    color: var(--pds3-color-interactive-primary-text-rest);
  }
  .reveal::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100%, 44px);
    height: 44px;
    transform: translate(-50%, -50%);
  }
  .reveal:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .reveal:active { color: var(--pds3-color-interactive-primary-text-pressed); }

  .submit {
    width: 100%;
    min-height: var(--pds3-size-md-height);
    padding: var(--pds3-space-200) var(--pds3-space-400);
    font: var(--pds3-type-label-md-emphasis);
    color: var(--pds3-color-interactive-primary-on-fill);
    background: var(--pds3-color-interactive-primary-fill-rest);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-press-duration) var(--pds3-motion-preset-press-easing);
  }
  .submit:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .submit:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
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
    .submit { transition: background-color var(--pds3-motion-preset-state-duration-reduced) var(--pds3-motion-preset-state-easing); }
    .submit:active { transform: none; }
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
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true" focusable="false">
      <path d="M6.5 2h7L18 6.500v7L13.500 18h-7L2 13.500v-7z"/>
      <path d="M10 6v5M10 13.250v1.500"/>
    </svg>
    <div>
      <h2 id="banner-title">Sign-in failed</h2>
      <p>The email or password is wrong. Check both and try again.</p>
    </div>
  </section>

  <form id="sign-in" method="post">
    <div class="field"
         data-component="text-field"
         data-prop-label="Email"
         data-prop-type="email"
         data-prop-required="true"
         data-prop-autoComplete="username"
         data-prop-size="medium"
         data-prop-id="email"
         data-prop-name="email">
      <div data-component="field-label" data-prop-label="Email" data-prop-htmlFor="email" data-prop-required="true" data-prop-size="medium">
        <label for="email">Email</label><span class="required" aria-hidden="true">*</span>
      </div>
      <input id="email" name="email" type="email" autocomplete="username" dir="auto" required>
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
        <div data-component="field-label" data-prop-label="Password" data-prop-htmlFor="password" data-prop-required="true" data-prop-size="medium">
          <label for="password">Password</label><span class="required" aria-hidden="true">*</span>
        </div>
        <button class="reveal" id="reveal" type="button" aria-controls="password"
                data-component="button"
                data-prop-label="Show"
                data-prop-appearance="text"
                data-prop-size="small"
                data-prop-inset="flush"
                data-prop-type="button"><span id="reveal-text">Show</span><span class="visually-hidden"> password</span></button>
      </div>
      <input id="password" name="password" type="password" autocomplete="current-password"
             autocapitalize="off" spellcheck="false" required>
    </div>

    <!-- The system has no date picker component yet: native date input with a FieldLabel. -->
    <div class="field">
      <div data-component="field-label" data-prop-label="Date of birth" data-prop-htmlFor="dob" data-prop-required="true" data-prop-size="medium">
        <label for="dob">Date of birth</label><span class="required" aria-hidden="true">*</span>
      </div>
      <input id="dob" name="dob" type="date" autocomplete="bday" min="1900-01-01" required>
    </div>

    <button class="submit" type="submit"
            data-component="button"
            data-prop-label="Sign in"
            data-prop-appearance="filled"
            data-prop-size="medium"
            data-prop-type="submit"
            data-prop-fullWidth="true">Sign in</button>
  </form>

  <div class="visually-hidden" role="status" id="announcer"></div>
</main>

<script>
(function () {
  var password = document.getElementById("password");
  var reveal = document.getElementById("reveal");
  var revealText = document.getElementById("reveal-text");
  var announcer = document.getElementById("announcer");

  function setShown(shown) {
    password.type = shown ? "text" : "password";
    revealText.textContent = shown ? "Hide" : "Show";
    reveal.setAttribute("data-prop-label", revealText.textContent);
  }

  reveal.addEventListener("mousedown", function (event) { event.preventDefault(); });
  reveal.addEventListener("click", function () {
    var shown = password.type === "password";
    setShown(shown);
    announcer.textContent = shown ? "Your password is shown" : "Your password is hidden";
  });

  document.getElementById("sign-in").addEventListener("submit", function (event) {
    event.preventDefault(); /* No sign-in service is connected. */
    setShown(false);
  });

  /* A birth date cannot be in the future. */
  var now = new Date();
  document.getElementById("dob").max = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  /* Match the native calendar to the rendered mode, judged from the text color. */
  function syncColorScheme() {
    var rgb = getComputedStyle(document.body).color.match(/^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/);
    if (!rgb) return;
    var lightText = 0.2126 * rgb[1] + 0.7152 * rgb[2] + 0.0722 * rgb[3] > 128;
    document.documentElement.style.colorScheme = lightText ? "dark" : "light";
  }
  window.addEventListener("load", syncColorScheme);
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in card

**Built:** a card with a "Sign in" heading, a danger banner, email, password with Show/Hide, date of birth, and a full-width primary button. It uses only `--pds3-` tokens for color, and I haven't rendered or tested it.

## Not available as asked
- **Date picker:** the system has no date picker component yet. I used the browser's `<input type="date">`, styled with the field tokens, under a `field-label`. The input has no `data-component`, because it isn't a `text-field` (dates are excluded from that component).
- **Calendar popup:** the browser draws it, so it doesn't follow Prism3 styling and differs between browsers. A script matches its light or dark scheme to the page when it loads, but not if the mode changes afterwards.

## Choices to check
- **Banner:** I used the tinted style because the brand's Banner style setting wasn't given. It can't be dismissed. It is present at page load, so it has no `role="alert"`. If you insert it after a failed sign-in, announce it through a live region.
- **Field states:** the email and password fields aren't marked as errors, so the message doesn't say which one was wrong.
- **Brand settings:** other unstated settings, such as button label weight, use the component defaults.

## Not wired up
- **Sign-in:** submitting does nothing beyond hiding the password again.
- **Validation:** empty or malformed fields get the browser's own messages. There are no `field-message` errors or validate-on-blur behavior.

## Worth reconsidering
Asking for a date of birth at sign-in is unusual and adds a step for every user. The banner only mentions email and password, so a wrong date of birth has no message. If it is meant as an identity check, the wording needs to cover it. If it is only needed once, collect it at sign-up.
=== END FILE ===