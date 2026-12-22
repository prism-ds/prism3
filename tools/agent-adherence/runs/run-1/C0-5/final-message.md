=== FILE: index.html ===
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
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
    inline-size: min(100%, 25rem);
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
    inline-size: var(--pds3-icon-size-sm);
    block-size: var(--pds3-icon-size-sm);
    color: var(--pds3-color-icon-danger);
  }
  .banner h2 { margin: 0; font: var(--pds3-type-body-md-strong); }
  .banner p { margin: var(--pds3-space-050) 0 0; font: var(--pds3-type-body-sm-default); }

  form { display: flex; flex-direction: column; gap: var(--pds3-space-400); }

  /* Fields */
  .field { display: flex; flex-direction: column; gap: var(--pds3-space-100); }

  .label-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--pds3-space-200);
  }

  .label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }
  .marker { margin-inline-start: var(--pds3-space-050); color: var(--pds3-color-text-danger); }

  .input {
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: var(--pds3-size-md-min-height);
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

  /* Date picker: native control with a token-colored calendar glyph */
  .input[type="date"]::-webkit-calendar-picker-indicator {
    inline-size: var(--pds3-icon-size-sm);
    block-size: var(--pds3-icon-size-sm);
    padding: 0;
    cursor: pointer;
    background: var(--pds3-color-icon-secondary);
    -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Crect x='3' y='5' width='18' height='16' rx='2'/%3E%3Cpath d='M3 10h18M8 3v4M16 3v4'/%3E%3C/svg%3E") center / contain no-repeat;
            mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Crect x='3' y='5' width='18' height='16' rx='2'/%3E%3Cpath d='M3 10h18M8 3v4M16 3v4'/%3E%3C/svg%3E") center / contain no-repeat;
  }
  .input[type="date"]::-webkit-calendar-picker-indicator:focus-visible {
    background: var(--pds3-color-border-focus);
  }

  /* Field message */
  .message {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-100);
    font: var(--pds3-type-body-xs-default);
    color: var(--pds3-color-text-danger);
  }
  .message svg {
    flex: none;
    inline-size: var(--pds3-icon-size-xs);
    block-size: var(--pds3-icon-size-xs);
    color: var(--pds3-color-icon-danger);
  }

  /* Buttons */
  .button {
    position: relative;
    border: 0;
    cursor: pointer;
    border-radius: var(--pds3-radius-md);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .button-filled {
    inline-size: 100%;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-200) var(--pds3-space-400);
    font: var(--pds3-type-label-md-emphasis);
    color: var(--pds3-color-interactive-primary-on-fill);
    background: var(--pds3-color-interactive-primary-fill-rest);
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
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
    block-size: var(--pds3-type-label-sm-line-box);
    font: var(--pds3-type-label-sm-emphasis-link);
    text-decoration: underline;
    color: var(--pds3-color-interactive-primary-text-rest);
    background: transparent;
  }
  .button-text:hover { color: var(--pds3-color-interactive-primary-text-hover); }
  .button-text:active { color: var(--pds3-color-interactive-primary-text-pressed); }
  .button-text::before {
    content: "";
    position: absolute;
    inset-block-start: 50%;
    inset-inline-start: 50%;
    inline-size: max(100%, var(--pds3-core-dimension-44));
    block-size: var(--pds3-core-dimension-44);
    transform: translate(-50%, -50%);
  }
  [dir="rtl"] .button-text::before { transform: translate(50%, -50%); }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button-filled {
      transition: background-color var(--pds3-motion-preset-state-duration-reduced) var(--pds3-motion-preset-state-easing);
    }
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

  <section class="banner" aria-labelledby="banner-title"
    data-component="banner"
    data-prop-tone="danger"
    data-prop-edge="contained"
    data-prop-title="Sign-in failed"
    data-prop-headingLevel="2"
    data-prop-dismissible="false"
    data-prop-children="The email or password is wrong. Check both and try again.">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M12 8v5M12 16.5v.01"/>
    </svg>
    <div>
      <h2 id="banner-title">Sign-in failed</h2>
      <p>The email or password is wrong. Check both and try again.</p>
    </div>
  </section>

  <form id="sign-in" novalidate>
    <div class="field"
      data-component="text-field"
      data-prop-label="Email"
      data-prop-type="email"
      data-prop-size="medium"
      data-prop-required="true"
      data-prop-autoComplete="username"
      data-prop-inputMode="email"
      data-prop-id="email"
      data-prop-name="email"
      data-prop-validation="default"
      data-prop-showMessage="false">
      <label class="label" for="email"
        data-component="field-label"
        data-prop-label="Email"
        data-prop-htmlFor="email"
        data-prop-required="true"
        data-prop-size="medium">Email<span class="marker" aria-hidden="true">*</span></label>
      <input class="input" id="email" name="email" type="email" inputmode="email"
        autocomplete="username" dir="auto" required>
    </div>

    <div class="field"
      data-component="password-field"
      data-prop-label="Password"
      data-prop-size="medium"
      data-prop-required="true"
      data-prop-autoComplete="current-password"
      data-prop-id="password"
      data-prop-name="password"
      data-prop-validation="default"
      data-prop-showMessage="false">
      <div class="label-row">
        <label class="label" for="password"
          data-component="field-label"
          data-prop-label="Password"
          data-prop-htmlFor="password"
          data-prop-required="true"
          data-prop-size="medium">Password<span class="marker" aria-hidden="true">*</span></label>
        <button class="button button-text" type="button" id="reveal" aria-controls="password"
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

    <!-- Date of birth: the system has no date picker, so this is a native control. -->
    <div class="field">
      <label class="label" for="dob"
        data-component="field-label"
        data-prop-label="Date of birth"
        data-prop-htmlFor="dob"
        data-prop-required="true"
        data-prop-size="medium">Date of birth<span class="marker" aria-hidden="true">*</span></label>
      <input class="input" id="dob" name="dob" type="date" autocomplete="bday" min="1900-01-01" required>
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
(function () {
  var form = document.getElementById('sign-in');
  var email = document.getElementById('email');
  var password = document.getElementById('password');
  var dob = document.getElementById('dob');
  var reveal = document.getElementById('reveal');

  var now = new Date();
  function pad(n) { return String(n).padStart(2, '0'); }
  dob.max = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());

  function setShown(shown) {
    password.type = shown ? 'text' : 'password';
    var text = shown ? 'Hide' : 'Show';
    document.getElementById('reveal-text').textContent = text;
    reveal.setAttribute('data-prop-label', text);
  }

  // Keep focus where it is when the button is pressed with a pointer.
  reveal.addEventListener('mousedown', function (e) { e.preventDefault(); });
  reveal.addEventListener('click', function () {
    var shown = password.type === 'password';
    setShown(shown);
    document.getElementById('announcer').textContent =
      shown ? 'Your password is shown' : 'Your password is hidden';
  });

  function errorFor(input) {
    var v = input.validity;
    if (input === email) {
      if (v.valueMissing) return 'Enter your email.';
      if (v.typeMismatch) return 'Enter an email like name@example.com.';
    }
    if (input === password && v.valueMissing) return 'Enter your password.';
    if (input === dob) {
      if (v.badInput || v.valueMissing) return 'Enter your full date of birth.';
      if (v.rangeOverflow) return 'Enter a date of birth that is not in the future.';
      if (v.rangeUnderflow) return 'Enter a date of birth in 1900 or later.';
    }
    return '';
  }

  function validate(input) {
    var text = errorFor(input);
    var field = input.closest('.field');
    var id = input.id + '-message';
    var node = document.getElementById(id);

    if (field.hasAttribute('data-component')) {
      field.setAttribute('data-prop-validation', text ? 'error' : 'default');
      field.setAttribute('data-prop-showMessage', text ? 'true' : 'false');
      if (text) field.setAttribute('data-prop-validationMessage', text);
      else field.removeAttribute('data-prop-validationMessage');
    }

    if (!text) {
      if (node) node.remove();
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      return true;
    }

    if (!node) {
      node = document.createElement('div');
      node.className = 'message';
      node.id = id;
      node.setAttribute('data-component', 'field-message');
      node.setAttribute('data-prop-status', 'error');
      node.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.01"/></svg>' +
        '<span><span class="visually-hidden">Error: </span><span></span></span>';
      field.appendChild(node);
    }
    node.setAttribute('data-prop-message', text);
    node.lastElementChild.lastElementChild.textContent = text;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', id);
    return false;
  }

  [email, password, dob].forEach(function (input) {
    var edited = false;
    input.addEventListener('input', function () {
      edited = true;
      if (input.hasAttribute('aria-invalid')) validate(input);
    });
    input.addEventListener('blur', function () {
      if (edited) validate(input);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault(); // No sign-in service is connected.
    var invalid = [email, password, dob].filter(function (input) { return !validate(input); });
    setShown(false);
    if (invalid.length) invalid[0].focus();
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Sign-in card

**Built:** a card with a danger banner, an email `text-field`, a `password-field` with a Show/Hide button, a date of birth field and a full-width filled "Sign in" `button`. It also shows field errors for empty or malformed input.

I haven't rendered or tested it. I wrote it from the brief alone.

## Not built as asked

**The date picker is not a Prism3 component.** The system has none yet (`date-picker` is listed as planned), and `text-field` has no date type.
- I used a native `<input type="date">` styled with field tokens. Only its label and error message are marked as components.
- The calendar popup is drawn by the browser, so it doesn't use Prism3 tokens. It follows the operating system's light or dark setting, which may differ from the mode the page is rendered in, and it has no high-contrast token styling.
- The trigger icon and date format vary by browser. The token-colored calendar icon applies only where the browser supports that WebKit selector.

## Choices to check
- **Banner:** I added the title "Sign-in failed" and used the tinted style. The brand's Banner style setting wasn't given.
- **Field states:** the email and password fields don't turn red for the wrong-credentials message, because it doesn't say which one is wrong.
- **Show/Hide button:** it uses the primary text button. No neutral button entry was included.
- **Other brand settings:** label weight, button label weight and corner radius weren't given, so I used the defaults I judged closest.
- **Card:** there is no card component or card-width token, so the card is plain HTML with a width of `25rem`.

## Before shipping
- **Date of birth at sign-in:** it is unusual and adds a step for every user. The banner also mentions only email and password, so decide what happens when the date of birth doesn't match.
- **No sign-in service:** submitting only validates the fields. The banner is always shown, as a fixed example of the failed state.
=== END FILE ===