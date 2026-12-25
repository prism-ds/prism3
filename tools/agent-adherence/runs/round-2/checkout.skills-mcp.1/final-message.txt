=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Error: Payment</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }

  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }

  body,
  body [data-theme] {
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body {
    margin: 0;
    font: var(--pds3-type-body-md-default);
  }

  /* 30rem has no Prism3 role: a form column width (see the report). */
  main {
    max-inline-size: 30rem;
    margin-inline: auto;
    padding: var(--pds3-space-300) var(--pds3-space-200);
  }

  h1 {
    margin: 0 0 var(--pds3-space-250);
    font: var(--pds3-type-title-md-max);
    letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-snug) * 1em);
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
    gap: var(--pds3-space-150);
    margin-block-end: var(--pds3-space-250);
    padding: var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-danger);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-foreground-danger-subtle);
    color: var(--pds3-color-text-primary);
    animation: fade-in var(--pds3-motion-preset-fade-duration) var(--pds3-motion-preset-fade-easing);
  }
  .banner > [data-component="icon"] {
    flex: none;
    inline-size: var(--pds3-icon-size-md);
    block-size: var(--pds3-icon-size-md);
    color: var(--pds3-color-icon-danger);
  }
  .banner-text {
    display: grid;
    gap: var(--pds3-space-050);
    min-inline-size: 0;
  }
  .banner h2 { margin: 0; font: var(--pds3-type-body-md-strong); }
  .banner p { margin: 0; font: var(--pds3-type-body-md-default); }
  @keyframes fade-in { from { opacity: 0; } }

  /* Fields */
  form { display: grid; gap: var(--pds3-space-250); }

  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 120px), 1fr));
    gap: var(--pds3-space-200);
    align-items: start;
  }

  .field {
    display: grid;
    gap: var(--pds3-space-100);
    align-content: start;
    min-inline-size: 0;
  }
  .field label {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
  }
  .field input {
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: var(--pds3-size-md-height);
    margin: 0;
    padding: var(--pds3-space-075) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    font: var(--pds3-type-body-md-default);
    transition-property: border-color;
    transition-duration: var(--pds3-motion-preset-state-duration);
    transition-timing-function: var(--pds3-motion-preset-state-easing);
  }
  .field input:hover { border-color: var(--pds3-color-field-border-hover); }
  .field input[aria-invalid="true"] { border-color: var(--pds3-color-border-danger); }
  .field input:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .field input[aria-invalid="true"]:focus-visible { outline-color: var(--pds3-color-border-danger); }

  #cc-number {
    text-align: -webkit-match-parent;
    text-align: match-parent;
  }

  /* Field message */
  .message {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-075);
    min-block-size: var(--pds3-icon-size-2xs);
    font: var(--pds3-type-caption-md-default);
    color: var(--pds3-color-text-danger);
    animation: fade-in var(--pds3-motion-preset-fade-duration) var(--pds3-motion-preset-fade-easing);
  }
  .message [data-component="icon"] {
    flex: none;
    inline-size: var(--pds3-icon-size-2xs);
    block-size: var(--pds3-icon-size-2xs);
    color: var(--pds3-color-icon-danger);
  }
  .message-text { min-inline-size: 0; }

  /* Total */
  .total {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--pds3-space-100);
    margin: var(--pds3-space-100) 0 0;
    font: var(--pds3-type-body-md-strong);
  }
  .total dt, .total dd { margin: 0; }

  /* Button */
  .button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 100%;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition-property: background-color, transform;
    transition-duration: var(--pds3-motion-preset-state-duration);
    transition-timing-function: var(--pds3-motion-preset-state-easing);
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .banner, .message { animation-duration: var(--pds3-motion-preset-fade-duration-reduced); }
    .field input, .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button { transition-property: background-color; }
    .button:active {
      transform: none;
      transition-duration: var(--pds3-motion-preset-press-duration-reduced);
    }
  }
</style>
</head>
<body>

<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">
  <symbol id="glyph-status-danger" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>
    <path d="M12 7.5v5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    <circle cx="12" cy="16.5" r="1.25" fill="currentColor"/>
  </symbol>
</svg>

<main>
  <h1>Payment</h1>

  <!-- The live region exists before the banner is put in it, so the banner is announced. -->
  <div id="announcer" role="alert"></div>

  <template id="banner-template">
    <section class="banner" aria-labelledby="banner-title"
             data-component="banner" data-prop-tone="danger" data-prop-title="Two fields need attention">
      <svg data-component="icon" data-prop-name="status-danger" data-prop-size="medium" data-prop-tone="danger"
           aria-hidden="true" focusable="false"><use href="#glyph-status-danger"/></svg>
      <div class="banner-text">
        <h2 id="banner-title">Two fields need attention</h2>
        <p id="banner-body">Check the card number and ZIP code, then pay again.</p>
      </div>
    </section>
  </template>

  <form id="payment" method="post" novalidate>
    <div class="field" data-component="text-field"
         data-prop-label="Name on card" data-prop-defaultValue="Sam Rivera"
         data-prop-autoComplete="cc-name" data-prop-id="cc-name" data-prop-name="cc-name">
      <label for="cc-name" data-component="field-label" data-prop-label="Name on card"
             data-prop-htmlFor="cc-name" data-prop-size="medium">Name on card</label>
      <input id="cc-name" name="cc-name" type="text" autocomplete="cc-name" dir="auto"
             spellcheck="false" value="Sam Rivera">
    </div>

    <div class="field" data-component="card-number-field"
         data-prop-label="Card number" data-prop-defaultValue="424242424242"
         data-prop-brand="visa" data-prop-brandName="Visa" data-prop-showCardMark="false"
         data-prop-validation="error" data-prop-showMessage="true"
         data-prop-validationMessage="Enter all 16 digits of the card number."
         data-prop-id="cc-number" data-prop-name="cc-number">
      <label for="cc-number" data-component="field-label" data-prop-label="Card number"
             data-prop-htmlFor="cc-number" data-prop-size="medium">Card number</label>
      <input id="cc-number" name="cc-number" type="text" autocomplete="cc-number" inputmode="numeric"
             dir="ltr" spellcheck="false" value="4242 4242 4242"
             aria-invalid="true" aria-describedby="cc-number-message cc-brand">
      <div class="message" id="cc-number-message" data-component="field-message"
           data-prop-status="error" data-prop-message="Enter all 16 digits of the card number.">
        <svg data-component="icon" data-prop-name="status-danger" data-prop-size="2x-small" data-prop-tone="danger"
             aria-hidden="true" focusable="false"><use href="#glyph-status-danger"/></svg>
        <span class="message-text"><span class="visually-hidden">Error: </span><span data-message>Enter all 16 digits of the card number.</span></span>
      </div>
      <span class="visually-hidden" id="cc-brand">Visa</span>
    </div>

    <div class="pair">
      <div class="field" data-component="text-field"
           data-prop-label="Expiry date" data-prop-defaultValue="09/28"
           data-prop-autoComplete="cc-exp" data-prop-inputMode="numeric"
           data-prop-id="cc-exp" data-prop-name="cc-exp">
        <label for="cc-exp" data-component="field-label" data-prop-label="Expiry date"
               data-prop-htmlFor="cc-exp" data-prop-size="medium">Expiry date</label>
        <input id="cc-exp" name="cc-exp" type="text" autocomplete="cc-exp" inputmode="numeric"
               dir="ltr" value="09/28">
      </div>

      <div class="field" data-component="text-field"
           data-prop-label="Security code" data-prop-defaultValue="123"
           data-prop-autoComplete="cc-csc" data-prop-inputMode="numeric"
           data-prop-id="cc-csc" data-prop-name="cc-csc">
        <label for="cc-csc" data-component="field-label" data-prop-label="Security code"
               data-prop-htmlFor="cc-csc" data-prop-size="medium">Security code</label>
        <input id="cc-csc" name="cc-csc" type="text" autocomplete="cc-csc" inputmode="numeric"
               dir="ltr" maxlength="4" value="123">
      </div>
    </div>

    <div class="field" data-component="text-field"
         data-prop-label="ZIP code"
         data-prop-autoComplete="billing postal-code" data-prop-inputMode="numeric"
         data-prop-validation="error" data-prop-showMessage="true"
         data-prop-validationMessage="Enter a ZIP code."
         data-prop-id="postal-code" data-prop-name="postal-code">
      <label for="postal-code" data-component="field-label" data-prop-label="ZIP code"
             data-prop-htmlFor="postal-code" data-prop-size="medium">ZIP code</label>
      <input id="postal-code" name="postal-code" type="text" autocomplete="billing postal-code"
             inputmode="numeric" dir="ltr" value=""
             aria-invalid="true" aria-describedby="postal-code-message">
      <div class="message" id="postal-code-message" data-component="field-message"
           data-prop-status="error" data-prop-message="Enter a ZIP code.">
        <svg data-component="icon" data-prop-name="status-danger" data-prop-size="2x-small" data-prop-tone="danger"
             aria-hidden="true" focusable="false"><use href="#glyph-status-danger"/></svg>
        <span class="message-text"><span class="visually-hidden">Error: </span><span data-message>Enter a ZIP code.</span></span>
      </div>
    </div>

    <dl class="total">
      <dt>Order total</dt>
      <dd>$84.00</dd>
    </dl>

    <button class="button" type="submit" data-component="button"
            data-prop-label="Pay $84.00" data-prop-type="submit" data-prop-fullWidth="true">Pay $84.00</button>
  </form>
</main>

<script>
(function () {
  var form = document.getElementById('payment');
  var announcer = document.getElementById('announcer');
  var template = document.getElementById('banner-template');
  var fields = ['cc-name', 'cc-number', 'cc-exp', 'cc-csc', 'postal-code'].map(function (id) {
    return document.getElementById(id);
  });
  var card = document.getElementById('cc-number');
  var expiry = document.getElementById('cc-exp');
  var bannerTimer;

  function digitsOf(value) { return value.replace(/\D/g, ''); }

  function network(d) {
    if (/^4/.test(d)) return ['visa', 'Visa'];
    if (/^(5[1-5]|2[2-7])/.test(d)) return ['mastercard', 'Mastercard'];
    if (/^3[47]/.test(d)) return ['amex', 'American Express'];
    if (/^3(0[0-5]|[68])/.test(d)) return ['diners-club', 'Diners Club'];
    if (/^6(011|5)/.test(d)) return ['discover', 'Discover'];
    return ['generic', ''];
  }

  var checks = {
    'cc-name': function (v) {
      return v.trim() ? '' : 'Enter the name on the card.';
    },
    'cc-number': function (v) {
      var d = digitsOf(v);
      var type = network(d)[0];
      var length = type === 'amex' ? 15 : type === 'diners-club' ? 14 : 16;
      return d.length === length ? '' : 'Enter all ' + length + ' digits of the card number.';
    },
    'cc-exp': function (v) {
      var m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(v);
      if (!m) return 'Enter the expiry date as MM/YY.';
      var firstAfterExpiry = new Date(2000 + Number(m[2]), Number(m[1]), 1);
      return firstAfterExpiry > new Date() ? '' : 'This card has expired. Use another card.';
    },
    'cc-csc': function (v) {
      var length = network(digitsOf(card.value))[0] === 'amex' ? 4 : 3;
      return new RegExp('^\\d{' + length + '}$').test(v)
        ? '' : 'Enter the ' + length + '-digit security code.';
    },
    'postal-code': function (v) {
      v = v.trim();
      if (!v) return 'Enter a ZIP code.';
      return /^\d{5}(-?\d{4})?$/.test(v) ? '' : 'Enter a 5-digit ZIP code.';
    }
  };

  function setError(input, text) {
    var field = input.closest('.field');
    var id = input.id + '-message';
    var message = document.getElementById(id);

    if (text) {
      if (!message) {
        message = document.createElement('div');
        message.className = 'message';
        message.id = id;
        message.setAttribute('data-component', 'field-message');
        message.setAttribute('data-prop-status', 'error');
        message.innerHTML =
          '<svg data-component="icon" data-prop-name="status-danger" data-prop-size="2x-small" data-prop-tone="danger" aria-hidden="true" focusable="false"><use href="#glyph-status-danger"/></svg>' +
          '<span class="message-text"><span class="visually-hidden">Error: </span><span data-message></span></span>';
        input.insertAdjacentElement('afterend', message);
      }
      message.querySelector('[data-message]').textContent = text;
      message.setAttribute('data-prop-message', text);
      input.setAttribute('aria-invalid', 'true');
      field.setAttribute('data-prop-validation', 'error');
      field.setAttribute('data-prop-showMessage', 'true');
      field.setAttribute('data-prop-validationMessage', text);
    } else {
      if (message) message.remove();
      input.removeAttribute('aria-invalid');
      field.removeAttribute('data-prop-validation');
      field.removeAttribute('data-prop-showMessage');
      field.removeAttribute('data-prop-validationMessage');
    }

    var described = [];
    if (text) described.push(id);
    if (input === card) described.push('cc-brand');
    if (described.length) input.setAttribute('aria-describedby', described.join(' '));
    else input.removeAttribute('aria-describedby');
  }

  function formatCard() {
    var atEnd = card.selectionStart === card.value.length;
    var before = digitsOf(card.value.slice(0, card.selectionStart)).length;
    var d = digitsOf(card.value).slice(0, 19);
    var found = network(d);
    var breaks = found[0] === 'amex' ? [4, 10] : found[0] === 'diners-club' ? [4, 10] : [4, 8, 12, 16];
    var out = '';
    var caret = 0;
    for (var i = 0; i < d.length; i++) {
      if (breaks.indexOf(i) > -1) out += ' ';
      out += d[i];
      if (i + 1 === before) caret = out.length;
    }
    card.value = out;
    if (document.activeElement === card) {
      var position = atEnd ? out.length : caret;
      card.setSelectionRange(position, position);
    }
    var field = card.closest('.field');
    field.setAttribute('data-prop-brand', found[0]);
    if (found[1]) field.setAttribute('data-prop-brandName', found[1]);
    else field.removeAttribute('data-prop-brandName');
    document.getElementById('cc-brand').textContent = found[1];
  }

  function formatExpiry(event) {
    if (event.inputType && event.inputType.indexOf('delete') === 0) return;
    var v = expiry.value;
    var whole = /^\s*(\d{1,2})\s*\/\s*(\d{2}|\d{4})\s*$/.exec(v);
    if (whole && (whole[2].length === 4 || whole[1].length === 1)) {
      expiry.value = ('0' + whole[1]).slice(-2) + '/' + whole[2].slice(-2);
      return;
    }
    if (whole || expiry.selectionStart !== v.length) return;
    var d = digitsOf(v);
    if (d.length === 6) d = d.slice(0, 2) + d.slice(4);
    if (d.length > 2) expiry.value = d.slice(0, 2) + '/' + d.slice(2, 6);
  }

  fields.forEach(function (input) {
    var changed = false;
    input.addEventListener('input', function (event) {
      changed = true;
      if (input === card) formatCard();
      if (input === expiry) formatExpiry(event);
      if (input.getAttribute('aria-invalid') === 'true') setError(input, checks[input.id](input.value));
    });
    input.addEventListener('blur', function () {
      if (changed) setError(input, checks[input.id](input.value));
    });
  });

  var names = {
    'cc-name': 'name on card',
    'cc-number': 'card number',
    'cc-exp': 'expiry date',
    'cc-csc': 'security code',
    'postal-code': 'ZIP code'
  };
  var counts = ['', 'One', 'Two', 'Three', 'Four', 'Five'];

  function showBanner(invalid) {
    clearTimeout(bannerTimer);
    announcer.textContent = '';
    if (!invalid.length) return;
    bannerTimer = setTimeout(function () {
      var banner = template.content.firstElementChild.cloneNode(true);
      var title = counts[invalid.length] + (invalid.length === 1 ? ' field needs attention' : ' fields need attention');
      var list = invalid.map(function (input) { return names[input.id]; });
      var joined = list.length === 1 ? list[0] : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
      banner.setAttribute('data-prop-title', title);
      banner.querySelector('h2').textContent = title;
      banner.querySelector('p').textContent = 'Check the ' + joined + ', then pay again.';
      announcer.appendChild(banner);
      document.title = 'Error: Payment';
    }, 150);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var invalid = fields.filter(function (input) {
      var text = checks[input.id](input.value);
      setError(input, text);
      return text;
    });
    if (invalid.length) invalid[0].focus();
    else document.title = 'Payment';
    showBanner(invalid);
    /* When nothing is invalid, hand the card details to the payment provider here. */
  });

  /* The state right after Pay: focus on the first wrong field, then the summary is announced. */
  card.focus({ preventScroll: true });
  showBanner([card, document.getElementById('postal-code')]);
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Payment step

## What I built
A single-column payment form in the state right after Pay:
- A danger banner, "Two fields need attention".
- Five fields with your values, with errors on card number and ZIP code.
- The order total, $84.00, and a "Pay $84.00" button that stays enabled.

**Screen reader:** on load, focus goes to the card number. About 150 ms later the banner is inserted into an existing `role="alert"` region.

**Autofill:** the fields use `cc-name`, `cc-number`, `cc-exp`, `cc-csc` and `billing postal-code`.

**Pressing Pay again:** the form is re-checked, errors and banner update, and focus moves to the first wrong field.

## Not built, or not as asked
- **Visa card tile:** the card number field should show one, but I had no access to the artwork and did not draw a substitute. The tile is off (`showCardMark="false"`), and "Visa" is still given to screen readers.
- **Payment submission:** there is no payment provider or endpoint. A valid form clears the errors and does nothing else. There is no pending or success state.
- **Card data handling:** these are plain native inputs, so card data passes through your page. Your payment provider's hosted fields would reduce your PCI scope.
- **Fonts:** the page doesn't load Inter or DM Sans. It relies on your stylesheet or the system having them.

## Additions you didn't ask for
- A "Payment" heading and an "Error:" page title.
- Messages for other mistakes, such as an expired card or a badly formed ZIP code.
- 15 digits are accepted for American Express and 14 for Diners Club, so the "16 digits" message doesn't reject valid cards.
- No field shows a required marker or sets `required`. Add both if your checkout marks required fields.

## Ledger
**Used**
- Components: `banner`, `icon`, `text-field`, `card-number-field`, `field-label`, `field-message`, `button`. All are plain HTML stand-ins.
- Color roles: `background.primary`, `text.primary`, `text.danger`, `icon.danger`, `foreground.danger-subtle`, `border.danger`, `border.focus`, `border.transparent`, `field.*`, `interactive.primary.fill.*` and `on-fill`.
- Type, space and size: the `type.*`, `space.*`, `radius.md`, `size.md.height`, `icon.size.*`, `border-width.hairline` and `focus.ring.*` roles.
- Motion and letter spacing: `motion.preset.state`, `press` and `fade`, and `core.font.letter-spacing-role.snug`.

**Composed**
- The form column and its spacing.
- The side-by-side expiry and security code row.
- The order total row.

**Invented**
- The column width of `30rem`, because I used no Prism3 role for a form column.
- The `status-danger` glyph is my own simple circle and exclamation mark. Swap in the Prism3 icon.
- The 120px minimum for the paired fields is taken from the field's minimum width, and the 0.98 press scale from the button spec. Neither is a token.

**Unsure**
- **Not rendered or tested.** I had no browser, so I haven't seen any of the four themes, phone or desktop widths, 320px reflow, 200% text or text spacing.
- **Behavior not tested.** The keyboard path, focus rings, hover, reduced motion, autofill and the script are also unchecked.
- **Announcement.** Moving focus and then raising an alert may behave differently across screen readers, and the alert may cut off the field's own readout. Test with VoiceOver and NVDA.
- **Contrast.** The token check passed for the text, icon, border and button pairs I listed, and the two names it didn't recognise on the first pass resolved once I gave it the brand's type settings or corrected the name. It checks token pairs, not the rendered page.
=== END FILE ===