I built the form, but I couldn't check it against Prism3 or run it in a browser. Apart from `color.text.primary`, the token names, component ids and props are my guesses.

=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Request a table</title>
<style>
  /* Lets native controls and system-colour fallbacks follow the theme */
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  [data-theme] {
    color: var(--pds3-color-text-primary, CanvasText);
    background-color: var(--pds3-color-background-primary, Canvas);
  }
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    padding: var(--pds3-space-400, 1rem);
    font: var(--pds3-typography-body-medium, 400 1rem/1.5 system-ui, sans-serif);
  }
  main { max-width: 30rem; margin: 0 auto; }
  h1 { font: var(--pds3-typography-heading-large, 700 1.75rem/1.25 system-ui, sans-serif); }
  form { display: grid; gap: var(--pds3-space-600, 1.5rem); }
  .field { display: grid; gap: var(--pds3-space-200, .5rem); margin: 0; padding: 0; border: 0; min-width: 0; }
  label, legend { font: var(--pds3-typography-label-medium, 600 1rem/1.5 system-ui, sans-serif); padding: 0; }
  legend { margin-bottom: var(--pds3-space-200, .5rem); }
  .hint { color: var(--pds3-color-text-secondary, CanvasText); }

  input, textarea, button { font: inherit; color: inherit; }
  input:not([type="radio"]), textarea, .step, .chip span {
    min-height: 2.75rem;
    border: 1px solid var(--pds3-color-border-primary, GrayText);
    border-radius: var(--pds3-radius-medium, .5rem);
    background-color: var(--pds3-color-background-primary, Canvas);
  }
  input:not([type="radio"]), textarea { width: 100%; padding: var(--pds3-space-200, .5rem) var(--pds3-space-300, .75rem); }
  textarea { resize: vertical; }

  .stepper { display: flex; gap: var(--pds3-space-200, .5rem); }
  .stepper input { width: 5rem; text-align: center; }
  .step { width: 2.75rem; cursor: pointer; }
  .step[aria-disabled="true"] { border-style: dashed; color: var(--pds3-color-text-disabled, GrayText); cursor: not-allowed; }

  .chips { display: flex; flex-wrap: wrap; gap: var(--pds3-space-200, .5rem); }
  .chip { position: relative; }
  .chip input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
  .chip span { display: flex; align-items: center; padding: 0 var(--pds3-space-300, .75rem); pointer-events: none; }
  .chip input:checked + span { border: 2px solid currentColor; font-weight: 700; }
  .chip input:checked + span::before { content: "✓" / ""; margin-right: .35em; }
  .chip input:disabled + span { border-style: dashed; color: var(--pds3-color-text-disabled, GrayText); }

  :focus-visible, .chip input:focus-visible + span {
    outline: 2px solid var(--pds3-color-border-focus, Highlight);
    outline-offset: 2px;
  }
  [aria-invalid="true"], [aria-invalid="true"] .chip span { border-color: var(--pds3-color-border-danger, currentColor) !important; }
  .error { margin: 0; color: var(--pds3-color-text-danger, CanvasText); font-weight: 600; }
  .error:empty { display: none; }
  .error::before { content: "⚠ " / ""; }

  .submit {
    min-height: 3rem;
    border: 2px solid transparent;
    border-radius: var(--pds3-radius-medium, .5rem);
    background-color: var(--pds3-color-action-primary-background, LinkText);
    color: var(--pds3-color-action-primary-text, Canvas);
    font: var(--pds3-typography-label-medium, 600 1rem/1.5 system-ui, sans-serif);
    cursor: pointer;
  }
  #status:not(:empty) {
    margin-top: var(--pds3-space-600, 1.5rem);
    padding: var(--pds3-space-400, 1rem);
    border: 1px solid var(--pds3-color-border-primary, GrayText);
    border-radius: var(--pds3-radius-medium, .5rem);
  }
</style>
</head>
<body>
<main>
  <h1>Request a table</h1>
  <form id="booking" novalidate>

    <div class="field" data-component="number-field" data-prop-label="Party size" data-prop-defaultValue="2" data-prop-minValue="1" data-prop-maxValue="12" data-prop-isRequired="true">
      <label for="party">Party size</label>
      <div class="stepper">
        <button type="button" class="step" id="less" aria-label="Fewer guests">−</button>
        <input id="party" name="party" type="number" min="1" max="12" step="1" value="2" inputmode="numeric" required aria-describedby="party-hint party-error">
        <button type="button" class="step" id="more" aria-label="More guests">+</button>
      </div>
      <span class="hint" id="party-hint">1 to 12 guests</span>
      <p class="error" id="party-error"></p>
    </div>

    <div class="field" data-component="date-picker" data-prop-label="Date of visit" data-prop-isRequired="true">
      <label for="date">Date of visit</label>
      <input id="date" name="date" type="date" required aria-describedby="date-error">
      <p class="error" id="date-error"></p>
    </div>

    <fieldset class="field" id="time" role="radiogroup" aria-required="true" aria-describedby="time-error" data-component="radio-group" data-prop-label="Time" data-prop-isRequired="true" data-prop-orientation="horizontal">
      <legend>Time</legend>
      <div class="chips">
        <label class="chip" data-component="radio" data-prop-value="18:00"><input type="radio" name="time" value="18:00"><span>6:00 PM</span></label>
        <label class="chip" data-component="radio" data-prop-value="18:30"><input type="radio" name="time" value="18:30"><span>6:30 PM</span></label>
        <label class="chip" data-component="radio" data-prop-value="19:00"><input type="radio" name="time" value="19:00"><span>7:00 PM</span></label>
        <label class="chip" data-component="radio" data-prop-value="19:30"><input type="radio" name="time" value="19:30"><span>7:30 PM</span></label>
        <label class="chip" data-component="radio" data-prop-value="20:00"><input type="radio" name="time" value="20:00"><span>8:00 PM</span></label>
      </div>
      <p class="error" id="time-error"></p>
    </fieldset>

    <div class="field" data-component="text-area" data-prop-label="Note to the kitchen">
      <label for="note">Note to the kitchen <span class="hint">(optional)</span></label>
      <textarea id="note" name="note" rows="3"></textarea>
    </div>

    <button type="submit" class="submit" data-component="button" data-prop-type="submit" data-prop-variant="primary">Request table</button>
  </form>
  <div id="status" role="status"></div>
</main>

<script>
(function () {
  var form = document.getElementById('booking');
  var party = document.getElementById('party');
  var less = document.getElementById('less');
  var more = document.getElementById('more');
  var date = document.getElementById('date');
  var timeGroup = document.getElementById('time');
  var radios = Array.from(form.querySelectorAll('input[name="time"]'));
  var status = document.getElementById('status');

  function pad(n) { return String(n).padStart(2, '0'); }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function syncStepper() {
    var n = Number(party.value);
    less.setAttribute('aria-disabled', String(n <= 1));
    more.setAttribute('aria-disabled', String(n >= 12));
  }
  function step(by) {
    var n = Math.round(Number(party.value)) || 2;
    party.value = Math.min(12, Math.max(1, n + by));
    syncStepper();
    setError(party, 'party-error', '');
    status.textContent = '';
  }
  // Times that have already passed cannot be requested for today
  function syncTimes() {
    var now = new Date();
    var clock = pad(now.getHours()) + ':' + pad(now.getMinutes());
    radios.forEach(function (r) {
      r.disabled = date.value === today() && r.value <= clock;
      if (r.disabled) r.checked = false;
    });
  }
  function setError(control, id, message) {
    document.getElementById(id).textContent = message;
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  }

  less.addEventListener('click', function () { step(-1); });
  more.addEventListener('click', function () { step(1); });
  date.min = today();
  date.addEventListener('change', syncTimes);
  form.addEventListener('input', function (e) {
    status.textContent = '';
    if (e.target === party) { syncStepper(); setError(party, 'party-error', ''); }
    if (e.target === date) setError(date, 'date-error', '');
    if (e.target.name === 'time') setError(timeGroup, 'time-error', '');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    date.min = today();
    syncTimes();

    var n = Number(party.value);
    var chosen = radios.find(function (r) { return r.checked; });
    var allPast = radios.every(function (r) { return r.disabled; });

    setError(party, 'party-error',
      Number.isInteger(n) && n >= 1 && n <= 12 ? '' : 'Enter a whole number from 1 to 12.');
    setError(date, 'date-error',
      !date.value ? 'Choose the day of your visit.' :
      date.value < today() ? 'Choose today or a later day.' : '');
    setError(timeGroup, 'time-error',
      chosen ? '' : allPast ? 'No times are left today. Choose another day.' : 'Choose a time.');

    var bad = form.querySelector('[aria-invalid="true"]');
    if (bad) {
      (bad === timeGroup ? radios.find(function (r) { return !r.disabled; }) || date : bad).focus();
      return;
    }

    var day = new Date(date.value + 'T12:00:00').toLocaleDateString('en-US',
      { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    status.textContent = 'Your details are complete: ' + n + (n === 1 ? ' guest' : ' guests') +
      ' on ' + day + ' at ' + chosen.parentElement.textContent.trim() +
      '. This page is not connected to a booking system yet, so no request was sent.';
  });

  syncStepper();
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Booking form

## What I built
- **Party size:** a number field with − and + buttons, from 1 to 12, starting at 2.
- **Date:** the browser's native date picker. Past days are rejected.
- **Time:** five options from 6:00 to 8:00 PM, with none preselected. Times already passed today are disabled.
- **Note to the kitchen:** optional.
- **Request table:** checks the fields and shows an error beside any that need fixing.

## Limits
- **Nothing is sent.** There is no booking system to connect to, and the confirmation message says so. There is also no pending or send-failure state.
- **Token names are guesses**, except `color.text.primary`. This covers background, border, focus, danger, disabled, action, spacing, radius and typography tokens. A wrong name falls back to a system colour, size or font, so that part won't look like Prism3.
- **Check the button's contrast in all four themes.** If only one of its two colour tokens resolves, the text and background could clash.
- **Component ids and props are guesses:** `number-field`, `date-picker`, `radio-group`, `radio`, `text-area` and `button`, with their `data-prop-*` names and values. Compare them with the Prism3 documentation.
- **The date picker's appearance varies by browser** and is not a styled Prism3 calendar.
- **Dates and times use the visitor's clock**, not the restaurant's time zone. A real booking system should check them again, along with opening days and availability.

## Not tested
I had no browser or Prism3 files for this task, so the layout, script, themes and accessibility are all unverified.
=== END FILE ===