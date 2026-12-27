=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Request a table</title>
<style>
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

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
    padding: var(--pds3-space-400) var(--pds3-space-200);
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  h1 { margin: 0 0 var(--pds3-space-300); font: var(--pds3-type-title-md-max); }
  form { display: flex; flex-direction: column; gap: var(--pds3-space-300); }

  .field { display: flex; flex-direction: column; gap: var(--pds3-space-075); min-width: 0; margin: 0; padding: 0; border: 0; }
  .label { font: var(--pds3-type-label-md-emphasis); color: var(--pds3-color-text-primary); padding: 0; }
  legend.label { margin-bottom: var(--pds3-space-075); }
  .required { color: var(--pds3-color-text-danger); }
  .message { display: flex; gap: var(--pds3-space-050); margin: 0; font: var(--pds3-type-caption-md-default); color: var(--pds3-color-text-secondary); }
  .message[data-prop-status="error"] { color: var(--pds3-color-text-danger); }
  .message svg { flex: none; width: var(--pds3-icon-size-2xs); height: var(--pds3-icon-size-2xs); }

  .input {
    width: 100%;
    min-width: 0;
    min-height: var(--pds3-size-md-min-height);
    padding: var(--pds3-space-100) var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    font: var(--pds3-type-body-md-default);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .input:hover { border-color: var(--pds3-color-field-border-hover); }
  .input:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .input[aria-invalid="true"] { border-color: var(--pds3-color-border-danger); }
  .input[aria-invalid="true"]:focus-visible { outline-color: var(--pds3-color-border-danger); }
  textarea.input { resize: vertical; }

  /* Counter */
  .counter {
    display: inline-flex;
    align-self: flex-start;
    align-items: center;
    height: var(--pds3-size-md-height);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
  }
  .counter:hover { border-color: var(--pds3-color-field-border-hover); }
  .counter:has([role="spinbutton"]:focus-visible) {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .step {
    position: relative;
    display: grid;
    place-items: center;
    width: var(--pds3-size-md-min-height);
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: var(--pds3-radius-md);
    background: transparent;
    color: var(--pds3-color-interactive-neutral-icon-rest);
    cursor: pointer;
  }
  .step::before { content: ""; position: absolute; inset-inline: 0; top: 50%; height: var(--pds3-size-md-min-height); transform: translateY(-50%); }
  .step:hover { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); color: var(--pds3-color-interactive-neutral-icon-hover); }
  .step:active { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); color: var(--pds3-color-interactive-neutral-icon-pressed); }
  .step[aria-disabled="true"] { background: transparent; color: var(--pds3-color-disabled-icon); cursor: default; }
  .step svg { width: var(--pds3-icon-size-sm); height: var(--pds3-icon-size-sm); }
  .value { min-width: var(--pds3-size-md-min-height); text-align: center; outline: none; font: var(--pds3-type-body-md-default); font-variant-numeric: tabular-nums; }

  /* Radio group */
  .radio-row {
    display: flex;
    align-items: center;
    gap: var(--pds3-space-100);
    min-height: var(--pds3-size-md-min-height);
    cursor: pointer;
  }
  .radio-row input {
    appearance: none;
    flex: none;
    display: grid;
    place-content: center;
    width: var(--pds3-control-size-md-height);
    height: var(--pds3-control-size-md-height);
    margin: 0;
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-thick) solid var(--pds3-color-interactive-neutral-border-rest);
    border-radius: var(--pds3-radius-round);
    cursor: pointer;
  }
  .radio-row:hover input { box-shadow: 0 0 0 var(--pds3-space-075) var(--pds3-color-interactive-neutral-indicator-halo-hover); }
  .radio-row input::before {
    content: "";
    width: var(--pds3-control-size-md-dot);
    height: var(--pds3-control-size-md-dot);
    border-radius: var(--pds3-radius-round);
  }
  .radio-row input:checked { border-color: var(--pds3-color-interactive-primary-indicator-rest); }
  .radio-row input:checked::before { background: var(--pds3-color-interactive-primary-indicator-rest); }
  .radio-row input:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  [aria-invalid="true"] .radio-row input:not(:checked) { border-color: var(--pds3-color-border-danger); }

  .button {
    width: 100%;
    min-height: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    position: relative;
    transition: background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
                transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button::before { content: ""; position: absolute; inset-inline: 0; top: 50%; height: max(100%, var(--pds3-size-md-min-height)); transform: translateY(-50%); }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active { background: var(--pds3-color-interactive-primary-fill-pressed); transform: scale(0.98); }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .banner {
    margin-top: var(--pds3-space-300);
    padding: var(--pds3-space-200);
    background: var(--pds3-color-foreground-info-subtle);
    color: var(--pds3-color-text-primary);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-info);
    border-radius: var(--pds3-radius-md);
  }

  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  @media (prefers-reduced-motion: reduce) {
    .input { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button { transition: background-color var(--pds3-motion-preset-state-duration-reduced) var(--pds3-motion-preset-state-easing); }
    .button:active { transform: none; }
  }
  @media (forced-colors: active) {
    .value:focus-visible { outline: 2px solid; }
    .step[aria-disabled="true"] { color: GrayText; }
    .radio-row input:checked::before { background: CanvasText; }
  }
</style>
</head>
<body>
<main>
  <h1>Request a table</h1>

  <form id="booking" novalidate>

    <!-- Party size -->
    <div class="field" data-component="counter"
         data-prop-label="Party size" data-prop-hideLabel="false" data-prop-defaultValue="2"
         data-prop-min="1" data-prop-max="12" data-prop-name="partySize"
         data-prop-appearance="outline" data-prop-size="medium"
         data-prop-helpText="From 1 to 12 guests." data-prop-showMessage="true">
      <span class="label" id="party-label" data-component="field-label">Party size</span>
      <div class="counter">
        <button type="button" class="step" id="minus" tabindex="-1" aria-label="Decrease party size" aria-controls="party" data-component="flush-icon-button-neutral">
          <svg data-component="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
        </button>
        <div class="value" id="party" role="spinbutton" tabindex="0"
             aria-labelledby="party-label" aria-describedby="party-help"
             aria-valuemin="1" aria-valuemax="12" aria-valuenow="2" aria-valuetext="2 guests">2</div>
        <button type="button" class="step" id="plus" tabindex="-1" aria-label="Increase party size" aria-controls="party" data-component="flush-icon-button-neutral">
          <svg data-component="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
        </button>
      </div>
      <input type="hidden" name="partySize" id="party-input" value="2">
      <p class="message" id="party-help" data-component="field-message" data-prop-status="default">From 1 to 12 guests.</p>
      <span class="sr-only" id="party-live" aria-live="polite"></span>
    </div>

    <!-- Date: Prism3 has no date picker, so this is the platform's -->
    <div class="field">
      <label class="label" for="date" data-component="field-label">Date <span class="required" aria-hidden="true">*</span></label>
      <input class="input" type="date" id="date" name="date" required aria-describedby="date-error">
      <p class="message" id="date-error" data-component="field-message" data-prop-status="error" hidden>
        <svg data-component="icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.5v4M8 11v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <span></span>
      </p>
    </div>

    <!-- Time -->
    <fieldset class="field" id="time" role="radiogroup" aria-required="true" aria-describedby="time-error"
              data-component="radio-group" data-prop-label="Time" data-prop-name="time"
              data-prop-required="true" data-prop-validation="default">
      <legend class="label" data-component="field-label">Time <span class="required" aria-hidden="true">*</span></legend>
      <label class="radio-row" data-component="radio-row" data-prop-label="6:00 PM" data-prop-value="18:00">
        <input type="radio" name="time" value="18:00" required data-component="radio-control">6:00 PM
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-label="6:30 PM" data-prop-value="18:30">
        <input type="radio" name="time" value="18:30" data-component="radio-control">6:30 PM
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-label="7:00 PM" data-prop-value="19:00">
        <input type="radio" name="time" value="19:00" data-component="radio-control">7:00 PM
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-label="7:30 PM" data-prop-value="19:30">
        <input type="radio" name="time" value="19:30" data-component="radio-control">7:30 PM
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-label="8:00 PM" data-prop-value="20:00">
        <input type="radio" name="time" value="20:00" data-component="radio-control">8:00 PM
      </label>
      <p class="message" id="time-error" data-component="field-message" data-prop-status="error" hidden>
        <svg data-component="icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.5v4M8 11v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <span></span>
      </p>
    </fieldset>

    <!-- Note -->
    <div class="field" data-component="textarea"
         data-prop-label="Note to the kitchen" data-prop-name="note" data-prop-rows="3"
         data-prop-resize="vertical" data-prop-size="medium"
         data-prop-helpText="Optional. For example, allergies." data-prop-showMessage="true">
      <label class="label" for="note" data-component="field-label">Note to the kitchen</label>
      <textarea class="input" id="note" name="note" rows="3" dir="auto" aria-describedby="note-help"></textarea>
      <p class="message" id="note-help" data-component="field-message" data-prop-status="default">Optional. For example, allergies.</p>
    </div>

    <button class="button" type="submit" data-component="button"
            data-prop-label="Request table" data-prop-type="submit" data-prop-appearance="filled"
            data-prop-size="medium" data-prop-fullWidth="true">Request table</button>
  </form>

  <div role="status">
    <div class="banner" id="result" data-component="banner" hidden></div>
  </div>
</main>

<script>
(function () {
  var form = document.getElementById('booking');
  var party = document.getElementById('party');
  var partyInput = document.getElementById('party-input');
  var minus = document.getElementById('minus');
  var plus = document.getElementById('plus');
  var live = document.getElementById('party-live');
  var date = document.getElementById('date');
  var time = document.getElementById('time');
  var result = document.getElementById('result');
  var MIN = 1, MAX = 12, count = 2;

  function guests(n) { return n + (n === 1 ? ' guest' : ' guests'); }

  function setCount(n, announce) {
    var next = Math.min(MAX, Math.max(MIN, n));
    if (next === count) return;
    count = next;
    party.textContent = count;
    party.setAttribute('aria-valuenow', count);
    party.setAttribute('aria-valuetext', guests(count));
    partyInput.value = count;
    minus.setAttribute('aria-disabled', String(count === MIN));
    plus.setAttribute('aria-disabled', String(count === MAX));
    if (announce) live.textContent = guests(count);
    result.hidden = true;
  }

  [[minus, -1], [plus, 1]].forEach(function (pair) {
    pair[0].addEventListener('mousedown', function (e) { e.preventDefault(); });
    pair[0].addEventListener('click', function () { setCount(count + pair[1], true); });
  });

  party.addEventListener('keydown', function (e) {
    var target = {
      ArrowUp: count + 1, ArrowDown: count - 1,
      PageUp: count + 10, PageDown: count - 10,
      Home: MIN, End: MAX
    }[e.key];
    if (target === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    setCount(target, false);
  });

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  date.min = today();

  function show(id, control, text) {
    var box = document.getElementById(id);
    box.querySelector('span').textContent = text;
    box.hidden = !text;
    control.setAttribute('aria-invalid', String(!!text));
  }

  function checkDate() {
    var text = '';
    if (date.validity.badInput) text = 'Enter a full date, with day, month and year.';
    else if (!date.value) text = 'Choose the day of your visit.';
    else if (date.value < today()) text = 'That day has passed. Choose today or a later day.';
    show('date-error', date, text);
    return !text;
  }

  function checkTime() {
    var picked = form.querySelector('input[name="time"]:checked');
    var text = '';
    if (!picked) text = 'Choose a time.';
    else if (date.value === today()) {
      var parts = picked.value.split(':');
      var at = new Date();
      at.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
      if (at <= new Date()) text = 'That time has passed today. Choose a later time or another day.';
    }
    show('time-error', time, text);
    time.setAttribute('data-prop-validation', text ? 'error' : 'default');
    if (text) time.setAttribute('data-prop-validationMessage', text);
    else time.removeAttribute('data-prop-validationMessage');
    return !text;
  }

  date.addEventListener('blur', function () {
    if (date.value || date.validity.badInput) checkDate();
  });
  date.addEventListener('input', function () {
    if (date.hasAttribute('aria-invalid')) checkDate();
    if (time.hasAttribute('aria-invalid')) {
      if (form.querySelector('input[name="time"]:checked')) checkTime();
    }
  });
  time.addEventListener('change', checkTime);
  form.addEventListener('input', function () { result.hidden = true; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    result.hidden = true;
    var dateOk = checkDate();
    var timeOk = checkTime();
    if (!dateOk) { date.focus(); return; }
    if (!timeOk) {
      (form.querySelector('input[name="time"]:checked') || form.querySelector('input[name="time"]')).focus();
      return;
    }
    var request = Object.fromEntries(new FormData(form));
    // Connect the booking service here.
    form.dispatchEvent(new CustomEvent('booking-request', { bubbles: true, detail: request }));

    var parts = request.date.split('-').map(Number);
    var day = new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    var label = form.querySelector('input[name="time"]:checked').parentElement.getAttribute('data-prop-label');
    result.textContent = 'Your request was not sent, because online booking is not connected yet. You chose ' +
      guests(count) + ' on ' + day + ' at ' + label + '.';
    result.hidden = false;
  });
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Booking form

I haven't run or viewed this page, so layout, the four themes and the behavior are all untested.

## What's in it
| Field | Built as |
|---|---|
| Party size | `counter`, 1 to 12, starting at 2, with arrow, Page Up/Down, Home and End keys |
| Date | The browser's date input, with `field-label` and `field-message` |
| Time | `radio-group` with five options and none preselected. Prism3's `select` guidance prefers radios for 7 or fewer options. |
| Note to the kitchen | `textarea`, optional |
| Request table | `button`, filled, full width |

Date and time are required. The form also rejects past dates, and times that have already passed today, using the visitor's clock rather than the restaurant's.

## What I couldn't do as asked
- **Date picker:** Prism3 doesn't have one yet, and `text-field` has no date type. I styled the native input like a text field and didn't mark it as a Prism3 component. The calendar popup is the browser's and won't follow the brand.
- **Sending the request:** no booking service was given, so **nothing is sent**. The page says so after a valid submit. To connect one, listen for the `booking-request` event and replace that message with the real success or failure result.

## To check against Prism3
- I only had full entries for `text-field`, `select`, `counter`, `textarea` and `button`. The props on `radio-group`, `radio-row` and `field-message` are inferred. `field-label`, `radio-control`, `icon`, `banner` and the counter's two buttons are marked without props.
- Some token choices are assumptions from their names, including the radio's ring and dot sizes, the icon sizes, corner radius and spacing.
- I assumed the restaurant has no closed days or limit on how far ahead people can book.
=== END FILE ===