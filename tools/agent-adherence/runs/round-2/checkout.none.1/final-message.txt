=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Error: Payment – Checkout</title>
<style>
  /*
    Only --pds3-color-text-primary is a confirmed token name. The other --pds3-* names
    are assumptions, so each has a fallback. No tokens are defined here.
  */
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  *, *::before, *::after { box-sizing: border-box; }

  body, [data-theme] {
    color: var(--pds3-color-text-primary, CanvasText);
    background: var(--pds3-color-background-primary, Canvas);
  }

  body {
    margin: 0;
    font: var(--pds3-typography-body-medium, 400 1rem/1.5 system-ui, sans-serif);
  }

  main {
    max-width: 30rem;
    margin: 0 auto;
    padding: var(--pds3-space-600, 1.5rem) var(--pds3-space-400, 1rem);
  }

  h1 {
    margin: 0 0 var(--pds3-space-400, 1rem);
    font: var(--pds3-typography-heading-large, 700 1.75rem/1.25 system-ui, sans-serif);
  }

  /* Error summary */
  .alert {
    margin-bottom: var(--pds3-space-600, 1.5rem);
    padding: var(--pds3-space-400, 1rem);
    border: 2px solid var(--pds3-color-border-danger, light-dark(#8c0000, #ffc2bc));
    border-radius: var(--pds3-radius-medium, 0.5rem);
  }
  .alert-title {
    margin: 0 0 var(--pds3-space-200, 0.5rem);
    font: var(--pds3-typography-heading-small, 700 1.125rem/1.35 system-ui, sans-serif);
  }
  .alert ul { margin: 0; padding-left: 1.25rem; }
  .alert a { color: inherit; text-underline-offset: 0.15em; }
  .alert li + li { margin-top: var(--pds3-space-100, 0.25rem); }

  /* Text fields */
  .fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: var(--pds3-space-400, 1rem);
  }
  .field { display: grid; gap: var(--pds3-space-100, 0.25rem); min-width: 0; }
  .wide { grid-column: 1 / -1; }

  label { font: var(--pds3-typography-label-medium, 600 1rem/1.4 system-ui, sans-serif); }

  input {
    width: 100%;
    min-height: 3rem;
    padding: var(--pds3-space-200, 0.5rem) var(--pds3-space-300, 0.75rem);
    font: var(--pds3-typography-body-medium, 400 1rem/1.5 system-ui, sans-serif);
    color: var(--pds3-color-text-primary, CanvasText);
    background: var(--pds3-color-background-primary, Canvas);
    border: 1px solid var(--pds3-color-border-default, GrayText);
    border-radius: var(--pds3-radius-medium, 0.5rem);
  }
  input[aria-invalid="true"] {
    border: 2px solid var(--pds3-color-border-danger, light-dark(#8c0000, #ffc2bc));
  }

  .error {
    display: flex;
    gap: var(--pds3-space-200, 0.5rem);
    margin: 0;
    color: var(--pds3-color-text-danger, light-dark(#8c0000, #ffc2bc));
  }
  .error[hidden], .alert[hidden] { display: none; }
  .error svg { flex: none; width: 1.125rem; height: 1.125rem; margin-top: 0.2em; }

  /* Total and button */
  .total {
    display: flex;
    justify-content: space-between;
    gap: var(--pds3-space-400, 1rem);
    margin: var(--pds3-space-600, 1.5rem) 0 var(--pds3-space-400, 1rem);
    padding-top: var(--pds3-space-400, 1rem);
    border-top: 1px solid var(--pds3-color-border-default, GrayText);
    font: var(--pds3-typography-heading-small, 700 1.125rem/1.35 system-ui, sans-serif);
  }

  button {
    width: 100%;
    min-height: 3rem;
    padding: var(--pds3-space-300, 0.75rem) var(--pds3-space-400, 1rem);
    font: var(--pds3-typography-label-large, 700 1.0625rem/1.4 system-ui, sans-serif);
    color: var(--pds3-color-action-primary-text, Canvas);
    background: var(--pds3-color-action-primary-background, var(--pds3-color-text-primary, CanvasText));
    border: 2px solid transparent;
    border-radius: var(--pds3-radius-medium, 0.5rem);
    cursor: pointer;
  }
  button[aria-disabled="true"] { cursor: progress; }

  input:focus-visible, button:focus-visible, a:focus-visible, .alert:focus {
    outline: 3px solid var(--pds3-color-border-focus, Highlight);
    outline-offset: 2px;
  }
</style>
</head>
<body>
<main>
  <h1>Payment</h1>

  <div class="alert" id="summary" tabindex="-1" data-component="alert" data-prop-tone="danger">
    <div role="alert" id="summary-content">
      <h2 class="alert-title">2 fields need attention</h2>
      <ul>
        <li><a href="#cc-number">Enter all 16 digits of the card number.</a></li>
        <li><a href="#postal-code">Enter a ZIP code.</a></li>
      </ul>
    </div>
  </div>

  <form id="payment" method="post" novalidate>
    <div class="fields">
      <div class="field wide" data-component="text-field" data-prop-label="Name on card"
           data-prop-autoComplete="cc-name" data-prop-isRequired="true">
        <label for="cc-name">Name on card</label>
        <input id="cc-name" name="cc-name" type="text" autocomplete="cc-name" required value="Sam Rivera">
        <p class="error" id="cc-name-error" hidden></p>
      </div>

      <div class="field wide" data-component="text-field" data-prop-label="Card number"
           data-prop-autoComplete="cc-number" data-prop-isRequired="true" data-prop-isInvalid="true"
           data-prop-errorMessage="Enter all 16 digits of the card number.">
        <label for="cc-number">Card number</label>
        <input id="cc-number" name="cc-number" type="text" inputmode="numeric" autocomplete="cc-number"
               required value="4242 4242 4242" aria-invalid="true" aria-describedby="cc-number-error">
        <p class="error" id="cc-number-error">
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0Zm-1 4h2v5H7V4Zm0 6h2v2H7v-2Z"/></svg>
          <span>Enter all 16 digits of the card number.</span>
        </p>
      </div>

      <div class="field" data-component="text-field" data-prop-label="Expiry date"
           data-prop-autoComplete="cc-exp" data-prop-isRequired="true">
        <label for="cc-exp">Expiry date</label>
        <input id="cc-exp" name="cc-exp" type="text" autocomplete="cc-exp" required value="09/28">
        <p class="error" id="cc-exp-error" hidden></p>
      </div>

      <div class="field" data-component="text-field" data-prop-label="Security code"
           data-prop-autoComplete="cc-csc" data-prop-isRequired="true">
        <label for="cc-csc">Security code</label>
        <input id="cc-csc" name="cc-csc" type="text" inputmode="numeric" autocomplete="cc-csc" required value="123">
        <p class="error" id="cc-csc-error" hidden></p>
      </div>

      <div class="field wide" data-component="text-field" data-prop-label="ZIP code"
           data-prop-autoComplete="postal-code" data-prop-isRequired="true" data-prop-isInvalid="true"
           data-prop-errorMessage="Enter a ZIP code.">
        <label for="postal-code">ZIP code</label>
        <input id="postal-code" name="postal-code" type="text" autocomplete="postal-code" required value=""
               aria-invalid="true" aria-describedby="postal-code-error">
        <p class="error" id="postal-code-error">
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0Zm-1 4h2v5H7V4Zm0 6h2v2H7v-2Z"/></svg>
          <span>Enter a ZIP code.</span>
        </p>
      </div>
    </div>

    <p class="total"><span>Order total</span> <span>$84.00</span></p>

    <button type="submit" id="pay" data-component="button" data-prop-type="submit"
            data-prop-variant="primary" data-prop-isPending="false">Pay $84.00</button>
  </form>
</main>

<script>
(function () {
  var form = document.getElementById('payment');
  var summary = document.getElementById('summary');
  var content = document.getElementById('summary-content');
  var button = document.getElementById('pay');
  var icon = document.querySelector('.error svg').cloneNode(true);

  function digits(v) { return v.replace(/[\s-]/g, ''); }

  var checks = {
    'cc-name': function (v) { return v.trim() ? '' : 'Enter the name on the card.'; },
    'cc-number': function (v) {
      var n = digits(v);
      var ok = /^3[47]/.test(n) ? /^\d{15}$/.test(n) : /^\d{16}$/.test(n);
      return ok ? '' : 'Enter all 16 digits of the card number.';
    },
    'cc-exp': function (v) {
      return /^(0[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})$/.test(v.trim()) ? '' : 'Enter the expiry date as MM/YY.';
    },
    'cc-csc': function (v) { return /^\d{3,4}$/.test(v.trim()) ? '' : 'Enter the security code.'; },
    'postal-code': function (v) { return v.trim() ? '' : 'Enter a ZIP code.'; }
  };

  function setError(input, message) {
    var field = input.parentElement;
    var error = document.getElementById(input.id + '-error');
    error.textContent = '';
    error.hidden = !message;
    if (message) {
      var text = document.createElement('span');
      text.textContent = message;
      error.append(icon.cloneNode(true), text);
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
      field.setAttribute('data-prop-isInvalid', 'true');
      field.setAttribute('data-prop-errorMessage', message);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      field.removeAttribute('data-prop-isInvalid');
      field.removeAttribute('data-prop-errorMessage');
    }
  }

  function showSummary(errors) {
    var title = document.createElement('h2');
    title.className = 'alert-title';
    title.textContent = errors.length === 1 ? '1 field needs attention' : errors.length + ' fields need attention';
    var list = document.createElement('ul');
    errors.forEach(function (e) {
      var item = document.createElement('li');
      var link = document.createElement('a');
      link.href = '#' + e.id;
      link.textContent = e.message;
      item.append(link);
      list.append(item);
    });
    summary.hidden = false;
    content.replaceChildren(title, list);
    summary.focus();
  }

  summary.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    event.preventDefault();
    document.getElementById(link.hash.slice(1)).focus();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (button.getAttribute('aria-disabled') === 'true') return;

    var errors = [];
    Object.keys(checks).forEach(function (id) {
      var input = document.getElementById(id);
      var message = checks[id](input.value);
      setError(input, message);
      if (message) errors.push({ id: id, message: message });
    });

    if (errors.length) {
      document.title = 'Error: Payment – Checkout';
      showSummary(errors);
      return;
    }

    summary.hidden = true;
    document.title = 'Payment – Checkout';
    button.setAttribute('aria-disabled', 'true');
    button.setAttribute('data-prop-isPending', 'true');
    button.textContent = 'Processing payment…';
    /* Connect the payment provider here. Nothing is sent by this page. */
    form.dispatchEvent(new CustomEvent('checkout:pay', { bubbles: true }));
  });

  /* The page opens just after a failed attempt, so move to the message. */
  summary.focus();
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
## What I built

The payment step in its state after a failed Pay press:

- **Error message:** "2 fields need attention", with a link to each wrong field. It has `role="alert"` and receives focus when the page loads.
- **Fields:** all five hold what the person typed. Card number and ZIP code show your error text with an icon, and are marked invalid and linked to their messages for screen readers.
- **Autofill:** the inputs use `cc-name`, `cc-number`, `cc-exp`, `cc-csc` and `postal-code`.
- **Total and button:** $84.00, and an enabled "Pay $84.00" button.

Pressing Pay again rechecks the fields. I have not run or viewed the page, and have not tested it with a screen reader or in any of the four themes.

## Check these before using it

I had no Prism3 documentation or stylesheet, so **I can't confirm that this matches Prism3.**

- **Tokens:** only `color.text.primary` is confirmed, from your message. I guessed every other `--pds3-*` name, including colors, typography, spacing and radius. A wrong name silently uses a plain fallback, so the page may look generic instead of on-brand.
- **Components:** the ids `alert`, `text-field` and `button` are guesses.
- **Props:** `isPending` comes from your message. `tone`, `variant`, `type`, `label`, `autoComplete`, `isRequired`, `isInvalid` and `errorMessage` are assumed spellings and values.

Compare these with the Prism3 token list and component specs, and check contrast in all four themes once the names are right.

## Choices I made

- **No payment is sent.** When all fields pass, the button shows "Processing payment…" and the form fires a `checkout:pay` event. It stays in that state until you connect a payment provider and handle success and failure.
- **Added messages:** I wrote error text for an empty name and for a bad expiry date or security code.
- **Validation is basic:** it doesn't check for an expired card or a ZIP code's format. It also accepts 15-digit American Express numbers, though the error text says 16.
=== END FILE ===