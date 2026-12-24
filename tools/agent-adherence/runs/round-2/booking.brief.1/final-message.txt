=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Request a table</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@700&family=Inter:wght@400;500;600&display=swap">
<style>
/* Fallback values, used only if a token name below does not exist. These are not Prism3 tokens. */
:root, [data-theme="light"] { color-scheme: light; --fb-action: #005fdc; --fb-on-action: #fff; --fb-danger: #b3261e; }
[data-theme="dark"]     { color-scheme: dark;  --fb-action: #7db1ff; --fb-on-action: #06152e; --fb-danger: #ffb4ab; }
[data-theme="hc-light"] { color-scheme: light; --fb-action: #003f99; --fb-on-action: #fff; --fb-danger: #8c0009; }
[data-theme="hc-dark"]  { color-scheme: dark;  --fb-action: #b3d1ff; --fb-on-action: #000; --fb-danger: #ffd2cc; }

/* Local aliases, resolved again wherever the theme changes. */
:root, body, [data-theme] {
  --page: var(--pds3-color-background-primary, Canvas);
  --inset: var(--pds3-color-background-secondary, Canvas);
  --text: var(--pds3-color-text-primary, CanvasText);
  --muted: var(--pds3-color-text-secondary, CanvasText);
  --line: var(--pds3-color-border-primary, GrayText);
  --control-line: var(--pds3-color-border-tertiary, GrayText);
  --action: var(--pds3-color-background-action, var(--fb-action));
  --on-action: var(--pds3-color-text-on-action, var(--fb-on-action));
  --action-text: var(--pds3-color-text-action, var(--fb-action));
  --danger: var(--pds3-color-text-danger, var(--fb-danger));
  --danger-line: var(--pds3-color-border-danger, var(--fb-danger));
  --focus: var(--pds3-color-border-focus, var(--fb-action));
  --radius: var(--pds3-radius-md, 0.5rem);
  --body: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif);
  --label: var(--pds3-type-label-md-emphasis, 500 0.875rem/1.4 Inter, system-ui, sans-serif);
}

*, *::before, *::after { box-sizing: border-box; }
body, [data-theme] { background: var(--page); color: var(--text); }
body { margin: 0; font: var(--body); }
main { max-width: 30rem; margin: 0 auto; padding: 2.5rem 1.25rem; }
h1 { margin: 0 0 1.5rem; font: var(--pds3-type-title-lg-max, 700 1.75rem/1.2 "DM Sans", system-ui, sans-serif); }

form { display: grid; gap: 1.5rem; }
.field { display: grid; gap: 0.375rem; min-width: 0; margin: 0; padding: 0; border: 0; }
label, legend { font: var(--label); }
legend { padding: 0; margin-bottom: 0.375rem; }
.hint { color: var(--muted); }
.error { margin: 0; color: var(--danger); font: var(--label); }
.error:empty { display: none; }

input[type="number"], input[type="date"], textarea {
  width: 100%; min-height: 2.75rem; padding: 0.5rem 0.75rem;
  font: var(--body); color: var(--text); background: var(--inset);
  border: 1px solid var(--control-line); border-radius: var(--radius);
}
textarea { min-height: 6rem; resize: vertical; }
[aria-invalid="true"] { border-color: var(--danger-line) !important; }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }

.stepper { display: flex; gap: 0.5rem; }
.stepper input { width: 5rem; text-align: center; appearance: textfield; -moz-appearance: textfield; }
.stepper input::-webkit-inner-spin-button, .stepper input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }

button {
  min-height: 2.75rem; padding: 0 1.25rem; cursor: pointer;
  font: var(--label); border-radius: var(--radius);
}
.step {
  width: 2.75rem; padding: 0; font-size: 1.25rem;
  background: transparent; color: var(--action-text); border: 1px solid var(--action-text);
}
.step:hover { background: color-mix(in srgb, var(--action-text) 10%, transparent); }
.step:active { background: color-mix(in srgb, var(--action-text) 20%, transparent); }
.step[aria-disabled="true"] { opacity: 0.4; cursor: not-allowed; background: transparent; }

.times { display: grid; grid-template-columns: repeat(auto-fit, minmax(5.5rem, 1fr)); gap: 0.5rem; }
.time { position: relative; }
.time input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.time span {
  display: flex; align-items: center; justify-content: center; min-height: 2.75rem;
  border: 1px solid var(--control-line); border-radius: var(--radius); white-space: nowrap;
}
.time input:hover + span { background: color-mix(in srgb, var(--action-text) 10%, transparent); }
.time input:checked + span {
  border-color: var(--action-text); box-shadow: inset 0 0 0 1px var(--action-text);
  background: color-mix(in srgb, var(--action-text) 10%, transparent); font-weight: 600;
}
.time input:focus-visible + span { outline: 2px solid var(--focus); outline-offset: 2px; }
.times[data-invalid] span { border-color: var(--danger-line); }

.submit { background: var(--action); color: var(--on-action); border: 1px solid transparent; }
.submit:hover { filter: brightness(0.92); }
.submit:active { filter: brightness(0.85); }

.status { margin: 1.5rem 0 0; padding: 1rem; border: 1px solid var(--line); border-radius: var(--radius); }
.status:empty { padding: 0; border: 0; margin: 0; }

@media (forced-colors: active) {
  .time input:checked + span { background: Highlight; color: HighlightText; forced-color-adjust: none; }
}
</style>
</head>
<body>
<main>
  <h1>Request a table</h1>

  <form id="booking" novalidate>
    <div class="field" data-component="number-field" data-prop-label="Party size"
         data-prop-minValue="1" data-prop-maxValue="12" data-prop-defaultValue="2" data-prop-isRequired="true">
      <label for="party">Party size</label>
      <div class="stepper">
        <button type="button" class="step" id="less" aria-label="Decrease party size" aria-controls="party">−</button>
        <input id="party" name="party" type="number" inputmode="numeric" min="1" max="12" step="1" value="2" required aria-describedby="party-hint party-error">
        <button type="button" class="step" id="more" aria-label="Increase party size" aria-controls="party">+</button>
      </div>
      <span class="hint" id="party-hint">1 to 12 people</span>
      <p class="error" id="party-error"></p>
    </div>

    <div class="field" data-component="date-picker" data-prop-label="Date" data-prop-isRequired="true">
      <label for="date">Date</label>
      <input id="date" name="date" type="date" required aria-describedby="date-error">
      <p class="error" id="date-error"></p>
    </div>

    <fieldset class="field" data-component="radio-group" data-prop-label="Time" data-prop-isRequired="true" aria-describedby="time-error">
      <legend>Time</legend>
      <div class="times" id="times">
        <label class="time" data-component="radio" data-prop-value="18:00"><input type="radio" name="time" value="18:00" required><span>6:00 PM</span></label>
        <label class="time" data-component="radio" data-prop-value="18:30"><input type="radio" name="time" value="18:30"><span>6:30 PM</span></label>
        <label class="time" data-component="radio" data-prop-value="19:00"><input type="radio" name="time" value="19:00"><span>7:00 PM</span></label>
        <label class="time" data-component="radio" data-prop-value="19:30"><input type="radio" name="time" value="19:30"><span>7:30 PM</span></label>
        <label class="time" data-component="radio" data-prop-value="20:00"><input type="radio" name="time" value="20:00"><span>8:00 PM</span></label>
      </div>
      <p class="error" id="time-error"></p>
    </fieldset>

    <div class="field" data-component="text-area" data-prop-label="Note to the kitchen">
      <label for="note">Note to the kitchen <span class="hint">(optional)</span></label>
      <textarea id="note" name="note" rows="3"></textarea>
    </div>

    <button type="submit" class="submit" data-component="button" data-prop-variant="primary" data-prop-type="submit">Request table</button>
  </form>

  <p class="status" id="status" role="status"></p>
</main>

<script>
(function () {
  var form = document.getElementById('booking');
  var party = document.getElementById('party');
  var less = document.getElementById('less');
  var more = document.getElementById('more');
  var date = document.getElementById('date');
  var times = document.getElementById('times');
  var radios = form.querySelectorAll('input[name="time"]');
  var status = document.getElementById('status');

  function today() {
    var d = new Date();
    function pad(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  date.min = today();

  function syncStepper() {
    var n = Number(party.value);
    less.setAttribute('aria-disabled', String(n <= 1));
    more.setAttribute('aria-disabled', String(n >= 12));
  }

  function step(delta) {
    var n = Math.round(Number(party.value)) || 0;
    var next = Math.min(12, Math.max(1, n + delta));
    if (String(next) === party.value) return;
    party.value = next;
    party.dispatchEvent(new Event('input', { bubbles: true }));
  }
  less.addEventListener('click', function () { step(-1); });
  more.addEventListener('click', function () { step(1); });

  function setError(name, message) {
    var out = document.getElementById(name + '-error');
    var box = out.closest('.field');
    out.textContent = message;
    if (message) box.setAttribute('data-prop-isInvalid', 'true');
    else box.removeAttribute('data-prop-isInvalid');
    if (name === 'time') {
      times.toggleAttribute('data-invalid', !!message);
    } else {
      document.getElementById(name).setAttribute('aria-invalid', String(!!message));
    }
  }

  form.addEventListener('input', function (event) {
    status.textContent = '';
    if (event.target.name !== 'note') setError(event.target.name, '');
    if (event.target === date) setError('time', '');
    syncStepper();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    status.textContent = '';
    date.min = today();

    var size = Number(party.value);
    var chosen = form.querySelector('input[name="time"]:checked');

    var partyError = Number.isInteger(size) && size >= 1 && size <= 12 ? '' : 'Enter a whole number from 1 to 12.';
    var dateError = !date.value ? 'Choose a date.' : date.value < date.min ? 'Choose today or a later date.' : '';
    var timeError = !chosen ? 'Choose a time.' :
      !dateError && new Date(date.value + 'T' + chosen.value) <= new Date() ? 'That time has passed. Choose a later time or date.' : '';

    setError('party', partyError);
    setError('date', dateError);
    setError('time', timeError);

    if (partyError) return party.focus();
    if (dateError) return date.focus();
    if (timeError) return (chosen || radios[0]).focus();

    var day = new Date(date.value + 'T00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    status.textContent = 'Your details are complete: ' + size + (size === 1 ? ' person' : ' people') +
      ' on ' + day + ' at ' + chosen.parentElement.textContent.trim() +
      '. This page is not connected to a booking system, so no request has been sent.';
  });

  syncStepper();
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
I built a single-page booking form with these parts:

- **Party size:** a stepper from 1 to 12, starting at 2.
- **Date:** a date field that rejects past days.
- **Time:** five single-choice buttons from 6:00 to 8:00 PM, with none preselected.
- **Note to the kitchen:** optional.
- **Request table:** checks the fields, shows errors beside them and rejects a time that has already passed today.

I haven't run or viewed the page, so layout, behavior and contrast in the four themes are untested.

**What I couldn't do as asked**

- **Token names are partly guessed.** I had `design.md` but not the token list or stylesheet. The action, on-action, focus, danger text, radius and type names are the least certain.
    - Each color, radius and type token has a fallback, so a wrong name won't leave a style empty, but it also won't be obvious. Check the names against the stylesheet.
    - Check the button's contrast in all four themes. If only one of its background and text tokens resolves, the pair could be unreadable.
- **Component ids and props are guessed.** This applies to `number-field`, `date-picker`, `radio-group`, `radio`, `text-area` and `button`, and to their props. Check them against the Prism3 component specs.
- **Spacing and control sizes are hard-coded** (for example, a 44px control height), because I didn't know those token names.
- **The date picker is the browser's own**, so its calendar popup won't look like Prism3.
- **Nothing is sent.** No booking endpoint was given, so a valid form shows a summary and says no request was sent. Because there's no waiting period, the button has no pending state.

The page also loads DM Sans and Inter from Google Fonts. Remove that link if the fonts are already provided or third-party requests aren't allowed.
=== END FILE ===