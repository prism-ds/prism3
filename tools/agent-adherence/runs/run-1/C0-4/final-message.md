I built the sign-in card with the Prism3 tokens and components. The main gap is the date of birth, because the component set I was given has no date picker. I haven't rendered or tested the page, since the token values are only supplied at render time.

=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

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
    max-width: 400px;
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-400);
    padding: var(--pds3-space-600);
    background: var(--pds3-color-background-primary);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary);
    border-radius: var(--pds3-radius-lg);
    box-shadow: var(--pds3-shadow-md);
  }
  h1 { margin: 0; font: var(--pds3-type-title-md-max); }
  form { display: flex; flex-direction: column; gap: var(--pds3-space-400); }

  /* Banner: danger, contained, tinted */
  .banner {
    display: flex;
    gap: var(--pds3-space-200);
    padding: var(--pds3-space-300);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-md);
  }
  .banner svg { flex: none; width: var(--pds3-icon-size-md); height: var(--pds3-icon-size-md); color: var(--pds3-color-icon-danger); }
  .banner h2 { margin: 0; font: var(--pds3-type-body-md-strong); }
  .banner p { margin: var(--pds3-space-050) 0 0; font: var(--pds3-type-body-sm-default); }

  /* Fields */
  .field { display: flex; flex-direction: column; gap: var(--pds3-space-100); }
  .label-row { display: flex; justify-content: space-between; align-items: center; gap: var(--pds3-space-200); }
  .label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }
  .marker { color: var(--pds3-color-text-danger); }

  .input {
    width: 100%;
    min-width: 0;
    min-height: max(44px, var(--pds3-size-md-height));
    padding: var(--pds3-space-200) var(--pds3-space-300);
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .input::placeholder { color: var(--pds3-color-field-placeholder); }
  .input:hover { border-color: var(--pds3-color-field-border-hover); }
  .input:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .input[aria-invalid="true"] { border-color: var(--pds3-color-border-danger); }
  .input[aria-invalid="true"]:focus-visible { outline-color: var(--pds3-color-border-danger); }

  .message {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-100);
    font: var(--pds3-type-body-xs-default);
    color: var(--pds3-color-text-danger);
  }
  .message svg { flex: none; width: var(--pds3-icon-size-xs); height: var(--pds3-icon-size-xs); color: var(--pds3-color-icon-danger); }

  /* Buttons */
  .button {
    position: relative;
    border: 0;
    cursor: pointer;
    border-radius: var(--pds3-radius-md);
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  .button-primary {
    width: 100%;
    min-height: max(44px, var(--pds3-size-md-height));
    padding: var(--pds3-space-200) var(--pds3-space-400);
    font: var(--pds3-type-label-md-emphasis);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
  }
  .button-primary:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button-primary:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  .button-reveal {
    padding: 0;
    background: none;
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
    color: var(--pds3-color-interactive-primary-text-rest);
  }
  .button-reveal:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-reveal:active { color: var(--pds3-color-interactive-primary-text-pressed); }
  /* 44px hit area that adds no height to the label row */
  .button-reveal::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100%, 44px);
    height: 44px;
    transform: translate(-50%, -50%);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button { transition-property: background-color, color; transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button-primary:active { transform: none; transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
  }
</style>
</head>
<body>
<main class="card">
  <h1>Sign in</h1>

  <form id="signin" novalidate>
    <section class="banner" aria-labelledby="banner-title"
             data-component="banner" data-prop-tone="danger" data-prop-edge="contained"
             data-prop-title="Sign-in failed" data-prop-headingLevel="2">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
        <path d="M6.7 2.2h6.6l4.5 4.5v6.6l-4.5 4.5H6.7l-4.5-4.5V6.7z"/>
        <path d="M10 6v5M10 13.5v.5" stroke-linecap="round"/>
      </svg>
      <div>
        <h2 id="banner-title">Sign-in failed</h2>
        <p>The email or password is wrong. Check both and try again.</p>
      </div>
    </section>

    <div class="field" data-component="text-field" data-prop-label="Email" data-prop-type="email"
         data-prop-autoComplete="username" data-prop-inputMode="email" data-prop-required="true"
         data-prop-size="medium" data-prop-id="email" data-prop-name="email">
      <label class="label" for="email" data-component="field-label" data-prop-label="Email"
             data-prop-htmlFor="email" data-prop-required="true" data-prop-size="medium">Email <span class="marker" aria-hidden="true">*</span></label>
      <input class="input" id="email" name="email" type="email" autocomplete="username"
             inputmode="email" dir="auto" autocapitalize="none" spellcheck="false" required>
    </div>

    <div class="field" data-component="password-field" data-prop-label="Password"
         data-prop-autoComplete="current-password" data-prop-required="true"
         data-prop-size="medium" data-prop-id="password" data-prop-name="password">
      <div class="label-row">
        <label class="label" for="password" data-component="field-label" data-prop-label="Password"
               data-prop-htmlFor="password" data-prop-required="true" data-prop-size="medium">Password <span class="marker" aria-hidden="true">*</span></label>
        <button class="button button-reveal" id="reveal" type="button" aria-controls="password"
                data-component="button" data-prop-label="Show" data-prop-appearance="text"
                data-prop-size="small" data-prop-inset="flush"><span id="reveal-text">Show</span><span class="sr-only"> password</span></button>
      </div>
      <input class="input" id="password" name="password" type="password"
             autocomplete="current-password" dir="auto" required>
    </div>

    <!-- Date of birth: the system has no date picker, so this is a native date input
         with the shared field label and field message. -->
    <div class="field">
      <label class="label" for="dob" data-component="field-label" data-prop-label="Date of birth"
             data-prop-htmlFor="dob" data-prop-required="true" data-prop-size="medium">Date of birth <span class="marker" aria-hidden="true">*</span></label>
      <input class="input" id="dob" name="dob" type="date" autocomplete="bday" min="1900-01-01" required>
    </div>

    <button class="button button-primary" id="submit" type="submit"
            data-component="button" data-prop-label="Sign in" data-prop-appearance="filled"
            data-prop-size="medium" data-prop-fullWidth="true" data-prop-type="submit">Sign in</button>
  </form>

  <div class="sr-only" id="live" aria-live="polite"></div>
</main>

<script>
(function () {
  var form = document.getElementById('signin');
  var password = document.getElementById('password');
  var reveal = document.getElementById('reveal');
  var revealText = document.getElementById('reveal-text');
  var live = document.getElementById('live');
  var dob = document.getElementById('dob');
  var inputs = Array.prototype.slice.call(form.querySelectorAll('input'));

  var now = new Date();
  dob.max = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function setShown(shown) {
    password.type = shown ? 'text' : 'password';
    revealText.textContent = shown ? 'Hide' : 'Show';
    reveal.setAttribute('data-prop-label', revealText.textContent);
  }
  reveal.addEventListener('mousedown', function (e) { e.preventDefault(); });
  reveal.addEventListener('click', function () {
    var shown = password.type === 'password';
    setShown(shown);
    live.textContent = shown ? 'Your password is shown' : 'Your password is hidden';
  });

  function errorFor(input) {
    var v = input.validity;
    if (input.id === 'email') {
      if (v.valueMissing) return 'Enter your email.';
      if (v.typeMismatch) return 'Enter an email like name@example.com.';
    }
    if (input.id === 'password' && v.valueMissing) return 'Enter your password.';
    if (input.id === 'dob') {
      if (v.badInput) return 'Enter a full date of birth.';
      if (v.valueMissing) return 'Enter your date of birth.';
      if (v.rangeOverflow) return 'Enter a date of birth that is not in the future.';
      if (v.rangeUnderflow) return 'Enter a date of birth in 1900 or later.';
    }
    return '';
  }

  function validate(input) {
    var text = errorFor(input);
    var field = input.closest('.field');
    var id = input.id + '-message';
    var message = document.getElementById(id);
    var isComponent = field.hasAttribute('data-component');

    if (!text) {
      if (message) message.remove();
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      ['validation', 'validationMessage', 'showMessage'].forEach(function (p) {
        field.removeAttribute('data-prop-' + p);
      });
      return true;
    }
    if (!message) {
      message = document.createElement('div');
      message.id = id;
      message.className = 'message';
      message.setAttribute('data-component', 'field-message');
      message.setAttribute('data-prop-status', 'error');
      message.innerHTML =
        '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
        '<circle cx="8" cy="8" r="6.5"/><path d="M8 4.5v4M8 11v.5" stroke-linecap="round"/></svg>' +
        '<span><span class="sr-only">Error: </span><span data-text></span></span>';
      field.appendChild(message);
    }
    message.querySelector('[data-text]').textContent = text;
    message.setAttribute('data-prop-message', text);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', id);
    if (isComponent) {
      field.setAttribute('data-prop-validation', 'error');
      field.setAttribute('data-prop-validationMessage', text);
      field.setAttribute('data-prop-showMessage', 'true');
    }
    return false;
  }

  // Skip blur validation while Sign in is being pressed, so it doesn't move under the pointer.
  var pressingSubmit = false;
  document.getElementById('submit').addEventListener('pointerdown', function () { pressingSubmit = true; });
  ['pointerup', 'pointercancel'].forEach(function (type) {
    document.addEventListener(type, function () {
      setTimeout(function () { pressingSubmit = false; }, 0);
    });
  });

  inputs.forEach(function (input) {
    input.addEventListener('blur', function () { if (!pressingSubmit) validate(input); });
    input.addEventListener('input', function () {
      if (input.hasAttribute('aria-invalid')) validate(input);
    });
  });

  // No sign-in service is connected: check the fields and stop here.
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    setShown(false);
    var invalid = inputs.filter(function (input) { return !validate(input); });
    if (invalid.length) invalid[0].focus();
  });

  // Match the browser's own date picker to the rendered mode.
  function matchScheme() {
    var ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = getComputedStyle(document.querySelector('.card')).backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    var p = ctx.getImageData(0, 0, 1, 1).data;
    var dark = 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2] < 128;
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }
  window.addEventListener('load', matchScheme);
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', matchScheme);
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in card

**Built:** a card with a danger banner, an email field, a password field with Show/Hide, a date-of-birth field and a full-width primary "Sign in" button. Field errors appear on blur and on submit, and submit moves focus to the first invalid field.

**Not built as asked**
- **Date picker:** the component entries have no date picker, and TextField says not to use it for dates. I used the browser's native date input with FieldLabel and FieldMessage. The input itself has no `data-component`, and its calendar popup is styled by the browser, not by Prism3 tokens.
- **Signing in:** no service is connected. The banner is always shown, to present the wrong-credentials state.

**Choices to check**
- All three fields are marked required.
- The banner uses the tinted style. The brand's Banner style setting wasn't given.
- The Show/Hide button uses the primary text color. Button.Neutral may suit it better, but its entry wasn't included.
- Inputs and "Sign in" are at least 44px tall, written as a literal alongside the size token. The card's 400px maximum width is also a literal.
- The banner mentions only email and password, as requested. If date of birth is also checked at sign-in, the message should say so.

**Not verified:** I haven't rendered or tested the page, so layout and contrast in the four modes are unchecked.
=== END FILE ===