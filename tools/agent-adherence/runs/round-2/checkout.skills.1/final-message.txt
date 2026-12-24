I built both files from the brief and the Prism3 spec. I couldn't run or render anything here, so the layout, the four themes, contrast and screen reader output are untested.

=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Error: Payment, two fields need attention</title>
<style>
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }
  *, *::before, *::after { box-sizing: border-box; }
  body, [data-theme]:not(html) {
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body { margin: 0; font: var(--pds3-type-body-md-default); overflow-wrap: anywhere; }
  main {
    max-inline-size: 30rem;
    margin-inline: auto;
    padding: var(--pds3-space-400) var(--pds3-space-200);
    display: grid;
    gap: var(--pds3-space-300);
  }
  h1, h2, p, dl, dd { margin: 0; }
  h1 { font: var(--pds3-type-title-md-max); }
  form, .field { display: grid; grid-template-columns: minmax(0, 1fr); }
  form { gap: var(--pds3-space-200); }
  .field { gap: var(--pds3-space-075); align-content: start; }
  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
    gap: var(--pds3-space-200);
  }
  .visually-hidden {
    position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0;
  }
  [hidden] { display: none !important; }

  /* Banner */
  .banner {
    display: flex; align-items: flex-start; gap: var(--pds3-space-150);
    padding: var(--pds3-space-200);
    background: var(--pds3-color-foreground-danger-subtle);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-md);
    color: var(--pds3-color-text-primary);
  }
  .banner h2 { font: var(--pds3-type-body-md-strong); }
  .banner p { font: var(--pds3-type-body-sm-default); }
  .banner svg {
    flex: none;
    inline-size: var(--pds3-icon-size-sm); block-size: var(--pds3-icon-size-sm);
    color: var(--pds3-color-icon-danger);
  }

  /* Fields */
  label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }
  .marker { color: var(--pds3-color-text-secondary); }
  input {
    inline-size: 100%; min-inline-size: 0;
    min-block-size: max(var(--pds3-size-md-height), var(--pds3-size-md-min-height));
    margin: 0;
    padding: var(--pds3-space-100) var(--pds3-space-150);
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  input:hover { border-color: var(--pds3-color-field-border-hover); }
  input[aria-invalid="true"] { border-color: var(--pds3-color-border-danger); }
  input:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  input[aria-invalid="true"]:focus-visible { outline-color: var(--pds3-color-border-danger); }
  .ltr { text-align: match-parent; text-align: -webkit-match-parent; }

  .message {
    display: flex; align-items: flex-start; gap: var(--pds3-space-050);
    font: var(--pds3-type-caption-md-default);
    color: var(--pds3-color-text-secondary);
  }
  .message[data-prop-status="error"] { color: var(--pds3-color-text-danger); }
  .message svg {
    flex: none;
    inline-size: var(--pds3-icon-size-2xs); block-size: var(--pds3-icon-size-2xs);
    color: var(--pds3-color-icon-danger);
  }

  /* Total */
  hr {
    inline-size: 100%; margin: 0; border: 0;
    border-block-start: var(--pds3-border-width-hairline) solid var(--pds3-color-border-secondary);
  }
  .total {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline;
    gap: var(--pds3-space-100);
    font: var(--pds3-type-title-xs-max);
  }

  /* Button */
  .button {
    inline-size: 100%;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    font: var(--pds3-type-label-md-emphasis);
    color: var(--pds3-color-interactive-primary-on-fill);
    background: var(--pds3-color-interactive-primary-fill-rest);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default),
      transform var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active { background: var(--pds3-color-interactive-primary-fill-pressed); transform: scale(0.98); }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  @media (prefers-reduced-motion: reduce) {
    .button { transition-property: background-color; }
    .button:active { transform: none; }
  }
</style>
</head>
<body>
<main>
  <h1>Payment</h1>

  <!-- Empty at load; the script writes into it so screen readers announce the summary. -->
  <div id="announcer" class="visually-hidden" role="alert"></div>

  <section id="summary" class="banner" aria-labelledby="summary-title"
           data-component="banner" data-prop-tone="danger" data-prop-headingLevel="2"
           data-prop-title="Two fields need attention">
    <svg data-component="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true" focusable="false">
      <path d="M6.6 2h6.8L18 6.6v6.8L13.4 18H6.6L2 13.4V6.6z"/>
      <path d="M10 6v5M10 13.5v.5" stroke-linecap="round"/>
    </svg>
    <div>
      <h2 id="summary-title">Two fields need attention</h2>
      <p id="summary-body">Fix the card number and ZIP code, then pay again.</p>
    </div>
  </section>

  <form id="payment" method="post" autocomplete="on" novalidate>
    <div class="field" data-component="text-field" data-prop-label="Name on card" data-prop-defaultValue="Sam Rivera"
         data-prop-autoComplete="cc-name" data-prop-name="cc-name" data-prop-id="cc-name"
         data-prop-required="true" data-prop-size="medium">
      <label for="cc-name" data-component="field-label" data-prop-label="Name on card" data-prop-htmlFor="cc-name"
             data-prop-size="medium" data-prop-required="true">Name on card <span class="marker" aria-hidden="true">*</span></label>
      <input id="cc-name" name="cc-name" type="text" autocomplete="cc-name" value="Sam Rivera" dir="auto" required>
    </div>

    <div class="field" data-component="card-number-field" data-prop-label="Card number" data-prop-defaultValue="424242424242"
         data-prop-brand="visa" data-prop-brandName="Visa" data-prop-showCardMark="false"
         data-prop-validation="error" data-prop-validationMessage="Enter all 16 digits of the card number."
         data-prop-showMessage="true" data-prop-name="cc-number" data-prop-id="cc-number"
         data-prop-required="true" data-prop-size="medium">
      <label for="cc-number" data-component="field-label" data-prop-label="Card number" data-prop-htmlFor="cc-number"
             data-prop-size="medium" data-prop-required="true">Card number <span class="marker" aria-hidden="true">*</span></label>
      <input id="cc-number" class="ltr" name="cc-number" type="text" inputmode="numeric" autocomplete="cc-number"
             value="4242 4242 4242" dir="ltr" maxlength="23" required
             aria-invalid="true" aria-describedby="cc-number-brand cc-number-message">
      <span id="cc-number-brand" class="visually-hidden">Visa</span>
      <div id="cc-number-message" class="message" data-component="field-message" data-prop-status="error"
           data-prop-message="Enter all 16 digits of the card number.">
        <svg data-component="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="6.5"/><path d="M8 4.5v4M8 11v.5" stroke-linecap="round"/>
        </svg>
        <span><span class="visually-hidden">Error: </span>Enter all 16 digits of the card number.</span>
      </div>
    </div>

    <div class="pair">
      <div class="field" data-component="text-field" data-prop-label="Expiry date" data-prop-defaultValue="09/28"
           data-prop-autoComplete="cc-exp" data-prop-inputMode="numeric" data-prop-helpText="MM/YY"
           data-prop-showMessage="true" data-prop-name="cc-exp" data-prop-id="cc-exp"
           data-prop-required="true" data-prop-size="medium">
        <label for="cc-exp" data-component="field-label" data-prop-label="Expiry date" data-prop-htmlFor="cc-exp"
               data-prop-size="medium" data-prop-required="true">Expiry date <span class="marker" aria-hidden="true">*</span></label>
        <input id="cc-exp" class="ltr" name="cc-exp" type="text" inputmode="numeric" autocomplete="cc-exp"
               value="09/28" dir="ltr" maxlength="7" required aria-describedby="cc-exp-message">
        <div id="cc-exp-message" class="message" data-component="field-message" data-prop-status="default"
             data-prop-message="MM/YY"><span>MM/YY</span></div>
      </div>

      <div class="field" data-component="text-field" data-prop-label="Security code" data-prop-defaultValue="123"
           data-prop-autoComplete="cc-csc" data-prop-inputMode="numeric" data-prop-name="cc-csc" data-prop-id="cc-csc"
           data-prop-required="true" data-prop-size="medium">
        <label for="cc-csc" data-component="field-label" data-prop-label="Security code" data-prop-htmlFor="cc-csc"
               data-prop-size="medium" data-prop-required="true">Security code <span class="marker" aria-hidden="true">*</span></label>
        <input id="cc-csc" class="ltr" name="cc-csc" type="text" inputmode="numeric" autocomplete="cc-csc"
               value="123" dir="ltr" maxlength="4" required>
      </div>
    </div>

    <div class="field" data-component="text-field" data-prop-label="ZIP code" data-prop-defaultValue=""
         data-prop-autoComplete="billing postal-code" data-prop-inputMode="numeric"
         data-prop-validation="error" data-prop-validationMessage="Enter a ZIP code." data-prop-showMessage="true"
         data-prop-name="postal-code" data-prop-id="postal-code" data-prop-required="true" data-prop-size="medium">
      <label for="postal-code" data-component="field-label" data-prop-label="ZIP code" data-prop-htmlFor="postal-code"
             data-prop-size="medium" data-prop-required="true">ZIP code <span class="marker" aria-hidden="true">*</span></label>
      <input id="postal-code" name="postal-code" type="text" inputmode="numeric" autocomplete="billing postal-code"
             value="" maxlength="10" required aria-invalid="true" aria-describedby="postal-code-message">
      <div id="postal-code-message" class="message" data-component="field-message" data-prop-status="error"
           data-prop-message="Enter a ZIP code.">
        <svg data-component="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="6.5"/><path d="M8 4.5v4M8 11v.5" stroke-linecap="round"/>
        </svg>
        <span><span class="visually-hidden">Error: </span>Enter a ZIP code.</span>
      </div>
    </div>

    <hr data-component="divider">
    <dl class="total"><dt>Order total</dt><dd>$84.00</dd></dl>

    <button class="button" type="submit" data-component="button" data-prop-type="submit" data-prop-label="Pay $84.00"
            data-prop-appearance="filled" data-prop-size="medium" data-prop-fullWidth="true">Pay $84.00</button>
  </form>
</main>

<script>
(function () {
  var form = document.getElementById('payment');
  var summary = document.getElementById('summary');
  var announcer = document.getElementById('announcer');
  var card = document.getElementById('cc-number');
  var errorIcon = document.querySelector('#cc-number-message svg').cloneNode(true);
  var timers = [];

  function digits(v) { return v.replace(/\D/g, ''); }
  function isAmex(d) { return /^3[47]/.test(d); }

  var rules = [
    { id: 'cc-name', name: 'name on card', check: function (v) {
      return v.trim() ? '' : 'Enter the name on the card.'; } },
    { id: 'cc-number', name: 'card number', check: function (v) {
      var d = digits(v), length = isAmex(d) ? 15 : 16;
      return d.length === length ? '' : 'Enter all ' + length + ' digits of the card number.'; } },
    { id: 'cc-exp', name: 'expiry date', check: function (v) {
      var m = v.trim().match(/^(0[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})$/);
      if (!m) return 'Enter the expiry date as MM/YY.';
      var year = Number(m[2].length === 2 ? '20' + m[2] : m[2]);
      return new Date(year, Number(m[1]), 1) > new Date() ? '' : 'Enter an expiry date that has not passed.'; } },
    { id: 'cc-csc', name: 'security code', check: function (v) {
      return /^\d{3,4}$/.test(v.trim()) ? '' : 'Enter the 3 or 4 digit security code.'; } },
    { id: 'postal-code', name: 'ZIP code', check: function (v) {
      return v.trim() ? '' : 'Enter a ZIP code.'; } }
  ];

  function show(rule, error) {
    var input = document.getElementById(rule.id);
    var field = input.closest('.field');
    var help = field.getAttribute('data-prop-helpText');
    var id = rule.id + '-message';
    var message = document.getElementById(id);
    var text = error || help;
    var described = (input.getAttribute('aria-describedby') || '').split(' ')
      .filter(function (t) { return t && t !== id; });

    if (error) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    field.setAttribute('data-prop-validation', error ? 'error' : 'default');
    field.setAttribute('data-prop-showMessage', text ? 'true' : 'false');
    if (error) field.setAttribute('data-prop-validationMessage', error);
    else field.removeAttribute('data-prop-validationMessage');

    if (!text) {
      if (message) message.remove();
    } else {
      if (!message) {
        message = document.createElement('div');
        message.id = id;
        message.className = 'message';
        message.setAttribute('data-component', 'field-message');
        field.appendChild(message);
      }
      message.setAttribute('data-prop-status', error ? 'error' : 'default');
      message.setAttribute('data-prop-message', text);
      var span = document.createElement('span');
      if (error) {
        var prefix = document.createElement('span');
        prefix.className = 'visually-hidden';
        prefix.textContent = 'Error: ';
        span.appendChild(prefix);
      }
      span.appendChild(document.createTextNode(text));
      message.replaceChildren();
      if (error) message.appendChild(errorIcon.cloneNode(true));
      message.appendChild(span);
      described.push(id);
    }
    if (described.length) input.setAttribute('aria-describedby', described.join(' '));
    else input.removeAttribute('aria-describedby');
  }

  function announce(delay) {
    timers.forEach(clearTimeout);
    announcer.textContent = '';
    timers = [
      setTimeout(function () {
        announcer.textContent = document.getElementById('summary-title').textContent + '. ' +
          document.getElementById('summary-body').textContent;
      }, delay),
      /* Cleared later so the message is not read twice when browsing the page. */
      setTimeout(function () { announcer.textContent = ''; }, delay + 8000)
    ];
  }

  function summarize(failed) {
    summary.hidden = !failed.length;
    document.title = failed.length ? 'Error: Payment' : 'Payment';
    if (!failed.length) { timers.forEach(clearTimeout); announcer.textContent = ''; return; }
    var words = ['One', 'Two', 'Three', 'Four', 'Five'];
    var title = words[failed.length - 1] + (failed.length === 1 ? ' field needs attention' : ' fields need attention');
    var names = failed.map(function (r) { return r.name; });
    var list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
    document.getElementById('summary-title').textContent = title;
    document.getElementById('summary-body').textContent = 'Fix the ' + list + ', then pay again.';
    summary.setAttribute('data-prop-title', title);
    announce(400);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault(); /* No payment service is connected. */
    var failed = rules.filter(function (rule) {
      var error = rule.check(document.getElementById(rule.id).value);
      show(rule, error);
      return error;
    });
    if (failed.length) document.getElementById(failed[0].id).focus();
    summarize(failed);
  });

  /* Group the digits and detect the network, keeping the caret in place. */
  card.addEventListener('input', function () {
    var before = digits(card.value.slice(0, card.selectionStart)).length;
    var d = digits(card.value).slice(0, 19);
    var groups = isAmex(d)
      ? [d.slice(0, 4), d.slice(4, 10), d.slice(10)]
      : (d.match(/.{1,4}/g) || []);
    card.value = groups.filter(Boolean).join(' ');
    var pos = 0, seen = 0;
    while (pos < card.value.length && seen < before) {
      if (/\d/.test(card.value[pos])) seen++;
      pos++;
    }
    card.setSelectionRange(pos, pos);

    var network =
      /^4/.test(d) ? ['visa', 'Visa'] :
      /^(5[1-5]|2[2-7])/.test(d) ? ['mastercard', 'Mastercard'] :
      isAmex(d) ? ['amex', 'American Express'] :
      /^3[068]/.test(d) ? ['diners-club', 'Diners Club'] :
      /^6(011|5)/.test(d) ? ['discover', 'Discover'] : ['generic', ''];
    var field = card.closest('.field');
    field.setAttribute('data-prop-brand', network[0]);
    field.setAttribute('data-prop-brandName', network[1]);
    document.getElementById('cc-number-brand').textContent = network[1];
  });

  /* After a field has failed, check it again as the person types. */
  var touched = { 'cc-number': true, 'postal-code': true };
  form.addEventListener('submit', function () {
    rules.forEach(function (r) {
      if (document.getElementById(r.id).getAttribute('aria-invalid')) touched[r.id] = true;
    });
  });
  rules.forEach(function (rule) {
    var input = document.getElementById(rule.id);
    input.addEventListener('input', function (event) {
      if (touched[rule.id] && !event.isComposing) show(rule, rule.check(input.value));
    });
  });

  /* The state right after Pay: focus on the first wrong field, then the summary is announced. */
  card.focus({ preventScroll: true });
  announce(1000);
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Payment step, after a failed Pay

## What it does
- Shows the five fields with the typed values, errors on the card number and ZIP code, a summary banner, the $84.00 total and the Pay button.
- On load, focus goes to the card number, the first wrong field. About a second later the summary is written into a `role="alert"` region so a screen reader hears it.
- Pressing Pay checks all fields again, updates the errors and the summary, and focuses the first wrong one.
- The inputs carry `cc-name`, `cc-number`, `cc-exp`, `cc-csc` and `billing postal-code` for autofill.

## Not built
- **Visa tile on the card number field.** I had no Visa artwork and didn't draw a stand-in. The tile is off (`showCardMark="false"`), and the network is given to screen readers as text. Add the official tile before shipping.
- **Payment submission.** No payment service was given, so a valid form clears the errors and does nothing else.
- **Hosted card input.** These are native inputs, which takes the page out of the lightest card-data compliance scope. For production, use your payment provider's hosted fields. Check that they still autofill.

## Worth knowing
- American Express cards have 15 digits. For those, the error asks for 15 instead of 16.
- I added an "MM/YY" hint and required markers (`*`).
- The summary stays until the next press of Pay, even if the fields have been fixed.

## Ledger
**Used:** `banner`, `text-field`, `card-number-field`, `field-label`, `field-message`, `button`, `divider`, `icon`. Token roles are bound by name in the CSS.

**Composed:** the page column, the expiry and security code row, and the order total row.

**Invented:**
- A 30rem column width and 9rem minimum for the paired fields.
- The icon drawings, the `*` marker and a 0.98 press scale.

**Unsure:**
- Nothing was rendered or run. Still to check: all four themes, 320px, 390px and 1280px widths, 200% text, text spacing, keyboard, hover, reduced motion and autofill.
- Contrast was not measured, and the token-check tool was not run.
- The announcement needs a real screen reader test, because moving focus and announcing close together can cut one off.
- Radius, padding and icon sizes are my reading of the spec, as the resolved component contracts weren't provided.
=== END FILE ===