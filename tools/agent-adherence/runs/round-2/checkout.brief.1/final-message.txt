I built the payment step as a single page. I had no browser, so **none of it has been run or checked visually**. I also had no Prism3 token or component list, so most token names, component ids and props are guesses; check those first.

=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Error: Payment, checkout</title>
<style>
  /* Fallbacks in var() are system colors and plain sizes. They apply only if a token name is missing. */
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  * { box-sizing: border-box; }
  body, [data-theme] {
    color: var(--pds3-color-text-primary, CanvasText);
    background: var(--pds3-color-background-primary, Canvas);
  }
  body { margin: 0; font: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif); }
  main { max-width: 30rem; margin: 0 auto; padding: var(--pds3-space-300, 1.5rem) var(--pds3-space-200, 1rem); }
  h1 { margin: 0 0 1.5rem; font: var(--pds3-type-title-md-max, 700 1.75rem/1.25 "DM Sans", system-ui, sans-serif); }

  .summary {
    margin-bottom: 1.5rem; padding: 1rem;
    border: 1px solid var(--pds3-color-border-danger, Mark);
    border-left-width: 4px;
    border-radius: var(--pds3-radius-md, 8px);
  }
  .summary h2 { margin: 0 0 .5rem; font: var(--pds3-type-title-sm-max, 700 1.125rem/1.4 "DM Sans", system-ui, sans-serif); }
  .summary ul { margin: 0; padding-left: 1.25rem; }
  .summary a { color: var(--pds3-color-text-link, LinkText); display: inline-block; padding: .125rem 0; }

  .field { display: flex; flex-direction: column; gap: .375rem; margin-bottom: 1rem; min-width: 0; }
  .row { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); column-gap: 1rem; }
  label { font: var(--pds3-type-label-md-emphasis, 500 .875rem/1.4 Inter, system-ui, sans-serif); }
  .hint { color: var(--pds3-color-text-secondary, CanvasText); font: var(--pds3-type-caption-md-default, 400 .8125rem/1.4 Inter, system-ui, sans-serif); }
  input {
    width: 100%; min-height: 44px; padding: 0 .75rem;
    font: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif);
    color: var(--pds3-color-text-primary, FieldText);
    background: var(--pds3-color-background-secondary, Field);
    border: 1px solid var(--pds3-color-border-tertiary, GrayText);
    border-radius: var(--pds3-radius-md, 8px);
  }
  input[aria-invalid="true"] {
    border-color: var(--pds3-color-border-danger, Mark);
    box-shadow: inset 0 0 0 1px var(--pds3-color-border-danger, Mark);
  }
  .error {
    display: flex; gap: .375rem; align-items: flex-start; margin: 0;
    color: var(--pds3-color-text-danger, CanvasText);
    font: var(--pds3-type-caption-md-default, 400 .8125rem/1.4 Inter, system-ui, sans-serif);
  }
  .error svg { flex: none; width: 1rem; height: 1rem; margin-top: .1em; }
  [hidden] { display: none !important; }

  .total {
    display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
    margin: 1.5rem 0 1rem; padding-top: 1rem;
    border-top: 1px solid var(--pds3-color-border-primary, GrayText);
    font: var(--pds3-type-body-lg-strong, 600 1.125rem/1.5 Inter, system-ui, sans-serif);
  }
  button {
    width: 100%; min-height: 44px; padding: .5rem 1rem; cursor: pointer;
    font: var(--pds3-type-label-lg-emphasis, 500 1rem/1.4 Inter, system-ui, sans-serif);
    color: var(--pds3-color-text-on-action, Canvas);
    background: var(--pds3-color-action-primary, LinkText);
    border: 1px solid transparent;
    border-radius: var(--pds3-radius-md, 8px);
  }
  button:hover { background: var(--pds3-color-action-primary-hover, var(--pds3-color-action-primary, LinkText)); text-decoration: underline; }
  :is(input, button, a, .summary):focus-visible, .summary:focus {
    outline: 2px solid var(--pds3-color-border-focus, Highlight); outline-offset: 2px;
  }
  .status { margin: .75rem 0 0; min-height: 1.5em; }
</style>
</head>
<body>
<main>
  <h1>Payment</h1>

  <div class="summary" id="summary" tabindex="-1" autofocus aria-labelledby="summary-title"
       data-component="inline-message" data-prop-tone="danger">
    <div role="alert">
      <h2 id="summary-title">Two fields need attention</h2>
      <ul id="summary-list">
        <li><a href="#cc-number">Enter all 16 digits of the card number.</a></li>
        <li><a href="#postal-code">Enter a ZIP code.</a></li>
      </ul>
    </div>
  </div>

  <form id="payment" method="post" action="" novalidate>
    <div class="field" data-component="text-field" data-prop-label="Name on card" data-prop-isRequired="true">
      <label for="cc-name">Name on card</label>
      <input id="cc-name" name="cc-name" type="text" autocomplete="cc-name" value="Sam Rivera" required>
      <p class="error" id="cc-name-error" hidden></p>
    </div>

    <div class="field" data-component="text-field" data-prop-label="Card number" data-prop-isRequired="true"
         data-prop-isInvalid="true" data-prop-errorMessage="Enter all 16 digits of the card number.">
      <label for="cc-number">Card number</label>
      <input id="cc-number" name="cc-number" type="text" inputmode="numeric" autocomplete="cc-number"
             value="4242 4242 4242" required aria-invalid="true" aria-describedby="cc-number-error">
      <p class="error" id="cc-number-error"><svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6.5"/><path d="M8 4.5v4M8 10.5v1"/></svg><span>Enter all 16 digits of the card number.</span></p>
    </div>

    <div class="row">
      <div class="field" data-component="text-field" data-prop-label="Expiry date" data-prop-description="MM/YY" data-prop-isRequired="true">
        <label for="cc-exp">Expiry date</label>
        <span class="hint" id="cc-exp-hint">MM/YY</span>
        <input id="cc-exp" name="cc-exp" type="text" inputmode="numeric" autocomplete="cc-exp"
               value="09/28" required aria-describedby="cc-exp-hint">
        <p class="error" id="cc-exp-error" hidden></p>
      </div>
      <div class="field" data-component="text-field" data-prop-label="Security code" data-prop-description="3 or 4 digits" data-prop-isRequired="true">
        <label for="cc-csc">Security code</label>
        <span class="hint" id="cc-csc-hint">3 or 4 digits</span>
        <input id="cc-csc" name="cc-csc" type="text" inputmode="numeric" autocomplete="cc-csc"
               value="123" required aria-describedby="cc-csc-hint">
        <p class="error" id="cc-csc-error" hidden></p>
      </div>
    </div>

    <div class="field" data-component="text-field" data-prop-label="ZIP code" data-prop-isRequired="true"
         data-prop-isInvalid="true" data-prop-errorMessage="Enter a ZIP code.">
      <label for="postal-code">ZIP code</label>
      <input id="postal-code" name="postal-code" type="text" inputmode="numeric" autocomplete="billing postal-code"
             value="" required aria-invalid="true" aria-describedby="postal-code-error">
      <p class="error" id="postal-code-error"><svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6.5"/><path d="M8 4.5v4M8 10.5v1"/></svg><span>Enter a ZIP code.</span></p>
    </div>

    <div class="total"><span>Order total</span><span>$84.00</span></div>
    <button type="submit" data-component="button" data-prop-variant="primary" data-prop-size="md">Pay $84.00</button>
    <p class="status" id="status" role="status"></p>
  </form>
</main>

<script>
(function () {
  var form = document.getElementById('payment');
  var summary = document.getElementById('summary');
  var title = document.getElementById('summary-title');
  var list = document.getElementById('summary-list');
  var status = document.getElementById('status');
  var icon = document.querySelector('.error svg').outerHTML;
  var words = ['', 'One field needs', 'Two fields need', 'Three fields need', 'Four fields need', 'Five fields need'];

  function digits(v) { return v.replace(/[\s-]/g, ''); }
  var rules = {
    'cc-name': function (v) { return v.trim() ? '' : 'Enter the name on the card.'; },
    'cc-number': function (v) { return /^\d{16}$/.test(digits(v)) ? '' : 'Enter all 16 digits of the card number.'; },
    'cc-exp': function (v) { return /^\s*(0?[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})\s*$/.test(v) ? '' : 'Enter the expiry date as MM/YY.'; },
    'cc-csc': function (v) { return /^\d{3,4}$/.test(v.trim()) ? '' : 'Enter the security code.'; },
    'postal-code': function (v) { return /^\d{5}(-?\d{4})?$/.test(v.trim()) ? '' : 'Enter a ZIP code.'; }
  };

  function setError(input, message) {
    var field = input.closest('.field');
    var error = document.getElementById(input.id + '-error');
    var hint = document.getElementById(input.id + '-hint');
    var ids = hint ? [hint.id] : [];
    if (message) {
      ids.push(error.id);
      error.innerHTML = icon + '<span></span>';
      error.lastChild.textContent = message;
      input.setAttribute('aria-invalid', 'true');
      field.setAttribute('data-prop-isInvalid', 'true');
      field.setAttribute('data-prop-errorMessage', message);
    } else {
      input.removeAttribute('aria-invalid');
      field.removeAttribute('data-prop-isInvalid');
      field.removeAttribute('data-prop-errorMessage');
    }
    error.hidden = !message;
    if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
    else input.removeAttribute('aria-describedby');
  }

  list.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    event.preventDefault();
    document.getElementById(link.hash.slice(1)).focus();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault(); /* No payment service is connected. */
    status.textContent = '';
    var found = [];
    Object.keys(rules).forEach(function (id) {
      var input = document.getElementById(id);
      var message = rules[id](input.value);
      setError(input, message);
      if (message) found.push({ id: id, message: message });
    });

    list.textContent = '';
    found.forEach(function (item) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + item.id;
      a.textContent = item.message;
      li.appendChild(a);
      list.appendChild(li);
    });

    summary.hidden = !found.length;
    document.title = (found.length ? 'Error: ' : '') + 'Payment, checkout';
    if (found.length) {
      title.textContent = words[found.length] + ' attention';
      summary.focus();
    } else {
      status.textContent = 'Card details look complete. No payment was taken: this page is not connected to a payment service.';
    }
  });

  summary.focus();
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Payment step

## What I built
- The five fields with the values you gave, the two errors, the $84.00 total and a "Pay $84.00" button.
- A message, "Two fields need attention", with a link to each wrong field. It takes focus on load and after a failed press, and contains a `role="alert"` region, so a screen reader should announce it. Some screen readers may read it twice.
- Errors are tied to their fields with `aria-invalid` and `aria-describedby`, and marked with an icon and text as well as color.
- Autofill tokens: `cc-name`, `cc-number`, `cc-exp`, `cc-csc` and `billing postal-code`.
- Pressing Pay checks the fields again. No payment is sent.

## Not verified
- **Nothing was run.** I haven't checked the layout, the four themes, contrast, screen reader output or autofill. Browsers usually also require HTTPS before they offer to fill a card.
- **Token names are mostly guesses.** `color.text.primary` comes from your message, and a few others follow names in design.md. The action, spacing, radius, focus, link and most type names are assumed. A wrong name falls back to a system color or plain size, so the page can look usable while being off-brand. Check every `--pds3-` name against the stylesheet.
- **Component ids and props are guesses:** `text-field`, `button`, `inline-message`, and props such as `tone`, `variant` and `size`. Check them against Prism3's component definitions.

## Choices to check
- The 16-digit rule follows your error message. It rejects valid 15-digit American Express cards, so change the rule and message if you accept them.
- I wrote the error messages for an empty name, a bad expiry date and a bad security code. They only appear if someone edits those fields.
- The expiry check covers the format only, not whether the date has passed.
=== END FILE ===