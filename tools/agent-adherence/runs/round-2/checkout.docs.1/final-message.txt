I've written the page and a short report. I couldn't run anything here, so neither has been checked in a browser or with a screen reader.

=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Error: Payment – Checkout</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }
  [data-theme] { color: var(--pds3-color-text-primary); }
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  body {
    margin: 0;
    min-height: 100vh;
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }
  main {
    max-width: 30rem;
    margin: 0 auto;
    padding: var(--pds3-space-600) var(--pds3-space-200);
  }
  h1 { margin: 0 0 var(--pds3-space-300); font: var(--pds3-type-title-lg-max); }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .icon {
    flex: none;
    width: var(--pds3-icon-size-xs);
    height: var(--pds3-icon-size-xs);
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* Banner */
  .banner {
    display: flex;
    gap: var(--pds3-space-150);
    margin-bottom: var(--pds3-space-300);
    padding: var(--pds3-space-200);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-lg);
    overflow-wrap: anywhere;
  }
  .banner > .icon { color: var(--pds3-color-icon-danger); margin-top: var(--pds3-space-025); }
  .banner h2 { margin: 0 0 var(--pds3-space-050); font: var(--pds3-type-body-md-strong); }
  .banner p { margin: 0; font: var(--pds3-type-body-sm-default); }

  /* Fields */
  form { display: grid; gap: var(--pds3-space-200); }
  .required-note { margin: 0; font: var(--pds3-type-body-xs-default); color: var(--pds3-color-text-secondary); }
  .row { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: var(--pds3-space-200); align-items: start; }
  .field { display: flex; flex-direction: column; gap: var(--pds3-space-075); min-width: 0; }
  .label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }
  .marker { color: var(--pds3-color-text-danger); }

  .box {
    display: flex;
    align-items: center;
    gap: var(--pds3-space-100);
    height: var(--pds3-size-md-height);
    padding-inline: var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .box:hover { border-color: var(--pds3-color-field-border-hover); }
  .box input {
    flex: 1;
    min-width: 0;
    width: 100%;
    height: max(var(--pds3-size-md-height), var(--pds3-size-md-min-height));
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    font: var(--pds3-type-body-md-default);
  }
  .box input::placeholder { color: var(--pds3-color-field-placeholder); }
  .box:focus-within {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .field[data-prop-validation="error"] .box { border-color: var(--pds3-color-border-danger); }
  .field[data-prop-validation="error"] .box:focus-within { outline-color: var(--pds3-color-border-danger); }

  #cc-number { text-align: -webkit-match-parent; text-align: match-parent; }

  .card-tile {
    flex: none;
    display: grid;
    place-items: center;
    width: 2rem;
    height: var(--pds3-icon-size-md);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-secondary);
    border-radius: var(--pds3-radius-sm);
    color: var(--pds3-color-icon-secondary);
  }

  .message {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-075);
    margin: 0;
    font: var(--pds3-type-body-xs-default);
    color: var(--pds3-color-text-danger);
  }
  .message .icon { color: var(--pds3-color-icon-danger); }

  /* Total and button */
  .divider { width: 100%; margin: var(--pds3-space-100) 0 0; border: 0; border-top: var(--pds3-border-width-hairline) solid var(--pds3-color-border-secondary); }
  .total { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--pds3-space-100); margin: 0; font: var(--pds3-type-body-lg-strong); }

  .button {
    position: relative;
    width: 100%;
    min-height: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button::before {
    content: "";
    position: absolute;
    inset-inline: 0;
    top: 50%;
    height: max(100%, var(--pds3-size-md-min-height));
    transform: translateY(-50%);
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active { background: var(--pds3-color-interactive-primary-fill-pressed); transform: scale(0.98); }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .box { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button { transition: background-color var(--pds3-motion-preset-state-duration-reduced); }
    .button:active { transform: none; }
  }
  @media (forced-colors: active) {
    .box:focus-within { outline-color: Highlight; }
    .field[data-prop-validation="error"] .box { border-width: var(--pds3-border-width-thick); }
    .button { border-color: ButtonText; }
  }
</style>
</head>
<body>
<main>
  <h1>Payment</h1>

  <!-- Announces the error summary. It exists, empty, before anything is written to it. -->
  <div id="announcer" class="sr-only" role="alert"></div>

  <section id="summary" class="banner" aria-labelledby="summary-title"
    data-component="banner" data-prop-tone="danger" data-prop-title="Two fields need attention"
    data-prop-children="Check the card number and ZIP code. You have not been charged."
    data-prop-headingLevel="2">
    <svg class="icon" data-component="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M12 8v5M12 16.5v.01"/>
    </svg>
    <div>
      <h2 id="summary-title">Two fields need attention</h2>
      <p id="summary-body">Check the card number and ZIP code. You have not been charged.</p>
    </div>
  </section>

  <form id="payment" method="post" novalidate>
    <p class="required-note">Fields marked * are required.</p>

    <div class="field" data-component="text-field" data-prop-label="Name on card" data-prop-id="cc-name"
      data-prop-name="ccname" data-prop-defaultValue="Sam Rivera" data-prop-autoComplete="cc-name"
      data-prop-required="true">
      <label class="label" for="cc-name" data-component="field-label" data-prop-label="Name on card"
        data-prop-htmlFor="cc-name" data-prop-size="medium" data-prop-required="true">Name on card <span class="marker" aria-hidden="true">*</span></label>
      <div class="box">
        <input id="cc-name" name="ccname" type="text" value="Sam Rivera" autocomplete="cc-name" dir="auto" required>
      </div>
    </div>

    <div class="field" data-component="card-number-field" data-prop-label="Card number" data-prop-id="cc-number"
      data-prop-name="cardnumber" data-prop-defaultValue="424242424242" data-prop-required="true"
      data-prop-brand="visa" data-prop-brandName="Visa" data-prop-validation="error"
      data-prop-validationMessage="Enter all 16 digits of the card number." data-prop-showMessage="true">
      <label class="label" for="cc-number" data-component="field-label" data-prop-label="Card number"
        data-prop-htmlFor="cc-number" data-prop-size="medium" data-prop-required="true">Card number <span class="marker" aria-hidden="true">*</span></label>
      <div class="box">
        <input id="cc-number" name="cardnumber" type="text" inputmode="numeric" dir="ltr" value="4242 4242 4242"
          autocomplete="cc-number" required aria-invalid="true" aria-describedby="cc-brand cc-number-message">
        <span class="card-tile" aria-hidden="true">
          <svg class="icon" viewBox="0 0 24 24" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></svg>
        </span>
      </div>
      <span id="cc-brand" class="sr-only">Visa</span>
      <p class="message" id="cc-number-message" data-component="field-message" data-prop-status="error"
        data-prop-message="Enter all 16 digits of the card number.">
        <svg class="icon" data-component="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>
        <span><span class="sr-only">Error: </span><span class="message-text">Enter all 16 digits of the card number.</span></span>
      </p>
    </div>

    <div class="row">
      <div class="field" data-component="text-field" data-prop-label="Expiry date" data-prop-id="cc-exp"
        data-prop-name="cc-exp" data-prop-defaultValue="09/28" data-prop-autoComplete="cc-exp"
        data-prop-inputMode="numeric" data-prop-placeholder="MM/YY" data-prop-required="true">
        <label class="label" for="cc-exp" data-component="field-label" data-prop-label="Expiry date"
          data-prop-htmlFor="cc-exp" data-prop-size="medium" data-prop-required="true">Expiry date <span class="marker" aria-hidden="true">*</span></label>
        <div class="box">
          <input id="cc-exp" name="cc-exp" type="text" inputmode="numeric" value="09/28" placeholder="MM/YY"
            autocomplete="cc-exp" required>
        </div>
      </div>

      <div class="field" data-component="text-field" data-prop-label="Security code" data-prop-id="cc-csc"
        data-prop-name="cvc" data-prop-defaultValue="123" data-prop-autoComplete="cc-csc"
        data-prop-inputMode="numeric" data-prop-required="true">
        <label class="label" for="cc-csc" data-component="field-label" data-prop-label="Security code"
          data-prop-htmlFor="cc-csc" data-prop-size="medium" data-prop-required="true">Security code <span class="marker" aria-hidden="true">*</span></label>
        <div class="box">
          <input id="cc-csc" name="cvc" type="text" inputmode="numeric" value="123" autocomplete="cc-csc" required>
        </div>
      </div>
    </div>

    <div class="field" data-component="text-field" data-prop-label="ZIP code" data-prop-id="postal-code"
      data-prop-name="postal-code" data-prop-autoComplete="billing postal-code" data-prop-inputMode="numeric"
      data-prop-required="true" data-prop-validation="error" data-prop-validationMessage="Enter a ZIP code."
      data-prop-showMessage="true">
      <label class="label" for="postal-code" data-component="field-label" data-prop-label="ZIP code"
        data-prop-htmlFor="postal-code" data-prop-size="medium" data-prop-required="true">ZIP code <span class="marker" aria-hidden="true">*</span></label>
      <div class="box">
        <input id="postal-code" name="postal-code" type="text" inputmode="numeric" value=""
          autocomplete="billing postal-code" required aria-invalid="true" aria-describedby="postal-code-message">
      </div>
      <p class="message" id="postal-code-message" data-component="field-message" data-prop-status="error"
        data-prop-message="Enter a ZIP code.">
        <svg class="icon" data-component="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>
        <span><span class="sr-only">Error: </span><span class="message-text">Enter a ZIP code.</span></span>
      </p>
    </div>

    <hr class="divider" data-component="divider">
    <p class="total"><span>Order total</span> <span>$84.00</span></p>

    <button class="button" type="submit" data-component="button" data-prop-label="Pay $84.00"
      data-prop-type="submit" data-prop-fullWidth="true">Pay $84.00</button>
  </form>
</main>

<script>
(function () {
  var form = document.getElementById('payment');
  var summary = document.getElementById('summary');
  var summaryTitle = document.getElementById('summary-title');
  var summaryBody = document.getElementById('summary-body');
  var announcer = document.getElementById('announcer');
  var card = document.getElementById('cc-number');
  var brandText = document.getElementById('cc-brand');
  var pageTitle = 'Payment – Checkout';
  var words = ['', 'One', 'Two', 'Three', 'Four', 'Five'];
  var timer;

  function digits(value) { return value.replace(/\D/g, ''); }
  function isAmex(number) { return /^3[47]/.test(number); }

  var rules = {
    'cc-name': function (v) { return v.trim() ? '' : 'Enter the name on the card.'; },
    'cc-number': function (v) {
      var n = digits(v), length = isAmex(n) ? 15 : 16;
      if (!n) return 'Enter the card number.';
      return n.length === length ? '' : 'Enter all ' + length + ' digits of the card number.';
    },
    'cc-exp': function (v) {
      var m = v.trim().match(/^(\d{1,2})\s*\/?\s*(\d{2}|\d{4})$/);
      if (!m || +m[1] < 1 || +m[1] > 12) return 'Enter the expiry date as MM/YY.';
      var year = m[2].length === 2 ? 2000 + +m[2] : +m[2];
      return new Date(year, +m[1], 1) > new Date() ? '' : 'This card has expired. Use another card.';
    },
    'cc-csc': function (v) {
      var length = isAmex(digits(card.value)) ? 4 : 3;
      return new RegExp('^\\d{' + length + '}$').test(v.trim()) ? '' : 'Enter the ' + length + '-digit security code.';
    },
    'postal-code': function (v) {
      if (!v.trim()) return 'Enter a ZIP code.';
      return /^\d{5}(-?\d{4})?$/.test(v.trim()) ? '' : 'Enter a 5-digit ZIP code.';
    }
  };

  function createMessage(input) {
    var message = document.getElementById('postal-code-message').cloneNode(true);
    message.id = input.id + '-message';
    input.closest('.field').appendChild(message);
    return message;
  }

  function validate(input) {
    var error = rules[input.id](input.value);
    var field = input.closest('.field');
    var message = document.getElementById(input.id + '-message');
    var described = [];
    if (input === card && brandText.textContent) described.push(brandText.id);

    if (error) {
      message = message || createMessage(input);
      message.hidden = false;
      message.setAttribute('data-prop-message', error);
      message.querySelector('.message-text').textContent = error;
      described.push(message.id);
      input.setAttribute('aria-invalid', 'true');
      field.setAttribute('data-prop-validation', 'error');
      field.setAttribute('data-prop-validationMessage', error);
      field.setAttribute('data-prop-showMessage', 'true');
    } else {
      if (message) message.hidden = true;
      input.removeAttribute('aria-invalid');
      field.removeAttribute('data-prop-validation');
      field.removeAttribute('data-prop-validationMessage');
      field.removeAttribute('data-prop-showMessage');
    }

    if (described.length) input.setAttribute('aria-describedby', described.join(' '));
    else input.removeAttribute('aria-describedby');
    return !error;
  }

  function announce() {
    clearTimeout(timer);
    announcer.textContent = '';
    timer = setTimeout(function () {
      announcer.textContent = summaryTitle.textContent + '. ' + summaryBody.textContent;
    }, 300);
  }

  function showSummary(invalid) {
    var names = invalid.map(function (input) {
      var name = input.closest('.field').getAttribute('data-prop-label');
      return name === 'ZIP code' ? name : name.toLowerCase();
    });
    var list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
    var title = words[invalid.length] + (invalid.length === 1 ? ' field needs attention' : ' fields need attention');
    var body = 'Check the ' + list + '. You have not been charged.';
    summaryTitle.textContent = title;
    summaryBody.textContent = body;
    summary.setAttribute('data-prop-title', title);
    summary.setAttribute('data-prop-children', body);
    summary.hidden = false;
  }

  function detectBrand() {
    var n = digits(card.value);
    var found = /^4/.test(n) ? ['visa', 'Visa']
      : /^(5[1-5]|2(22[1-9]|2[3-9]|[3-6]|7[01]|720))/.test(n) ? ['mastercard', 'Mastercard']
      : isAmex(n) ? ['amex', 'American Express']
      : /^(6011|65|64[4-9])/.test(n) ? ['discover', 'Discover']
      : ['generic', ''];
    var field = card.closest('.field');
    field.setAttribute('data-prop-brand', found[0]);
    if (found[1]) field.setAttribute('data-prop-brandName', found[1]);
    else field.removeAttribute('data-prop-brandName');
    brandText.textContent = found[1];
  }

  function formatCard() {
    var caret = card.selectionStart;
    var before = digits(card.value.slice(0, caret)).length;
    var n = digits(card.value).slice(0, 19);
    var text = isAmex(n)
      ? [n.slice(0, 4), n.slice(4, 10), n.slice(10)].filter(Boolean).join(' ')
      : n.replace(/(.{4})(?=.)/g, '$1 ');
    if (text === card.value) return;
    card.value = text;
    if (document.activeElement !== card) return;
    var position = 0, seen = 0;
    while (position < text.length && seen < before) {
      if (/\d/.test(text[position])) seen++;
      position++;
    }
    card.setSelectionRange(position, position);
  }

  Object.keys(rules).forEach(function (id) {
    var input = document.getElementById(id);
    var edited = false;
    input.addEventListener('input', function () {
      edited = true;
      if (input === card) { formatCard(); detectBrand(); }
      if (input.closest('.field').querySelector('.message')) validate(input);
    });
    input.addEventListener('blur', function () {
      if (edited) validate(input);
    });
  });

  form.addEventListener('submit', function (event) {
    // No payment service is connected. Card data is never sent from this page.
    event.preventDefault();
    var invalid = Object.keys(rules)
      .map(function (id) { return document.getElementById(id); })
      .filter(function (input) { return !validate(input); });

    if (invalid.length) {
      showSummary(invalid);
      document.title = 'Error: ' + pageTitle;
      invalid[0].focus();
      announce();
    } else {
      clearTimeout(timer);
      announcer.textContent = '';
      summary.hidden = true;
      document.title = pageTitle;
      form.dispatchEvent(new CustomEvent('checkout:pay', { bubbles: true }));
    }
  });

  // The page opens in the state right after Pay was pressed.
  card.focus({ preventScroll: true });
  announce();
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Payment step

**Built:** the state right after Pay was pressed:
- A danger banner saying two fields need attention.
- Five fields with your values, with errors on card number and ZIP code.
- The $84.00 total and a "Pay $84.00" button that can be pressed again.

**Behaviour**
- On load, focus goes to the card number, the first wrong field. The banner text is then written to a hidden `role="alert"` region so a screen reader hears it.
- Pressing Pay checks all fields again, updates the banner and announces it again.
- Autofill uses `cc-name`, `cc-number`, `cc-exp`, `cc-csc` and `billing postal-code`.

**Not done, or different from what you might expect**
- **Not tested:** I couldn't run or view the page. Check the four themes and the announcement with a real screen reader. The focus change and the alert happen close together, and screen readers differ in how they handle that.
- **Visa logo:** I didn't have the official artwork, so the card field shows a plain card glyph. The field is marked `brand="visa"` and says "Visa" to screen readers. Swap in the real `provider-logo` asset before release.
- **No payment connection:** when every field is valid, the page only fires a `checkout:pay` event. Nothing is sent or charged, and there is no pending or success state.
- **Card data scope:** these are native inputs, as there is no payment provider to host them. For production, use the provider's hosted card inputs to stay in the lightest PCI scope, and check that autofill still works with them.
- **Validation is basic:** it expects 16 digits (15 for American Express), so valid cards of other lengths are rejected. There is no checksum warning.
- **Added by me:** required markers and their note, "You have not been charged" in the banner, and messages for the other fields if they are later left wrong.
- **Wording:** I kept your "Expiry date", although Prism3's card field guidance says "Expiration date".
=== END FILE ===