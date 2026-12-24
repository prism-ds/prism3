=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Request a table</title>
<style>
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }
  main {
    max-inline-size: 30rem;
    margin-inline: auto;
    padding: var(--pds3-space-600) var(--pds3-space-200);
  }
  h1 {
    margin: 0 0 var(--pds3-space-300);
    font: var(--pds3-type-title-lg-max);
    overflow-wrap: break-word;
  }
  form {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--pds3-space-300);
  }
  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-100);
    min-inline-size: 0;
  }
  .field-label {
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
  }

  /* Counter */
  .counter-control {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    min-block-size: var(--pds3-size-md-height);
    padding: 0 var(--pds3-space-150);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
  }
  .counter-control:has([role="spinbutton"]:focus-visible) {
    border-color: var(--pds3-color-border-transparent);
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .counter-value {
    min-inline-size: 32px;
    padding: 0 var(--pds3-space-050);
    text-align: center;
    font: var(--pds3-type-body-md-default);
    font-variant-numeric: tabular-nums;
    outline: none;
  }
  .step {
    position: relative;
    display: inline-flex;
    flex: none;
    inline-size: var(--pds3-icon-size-sm);
    block-size: var(--pds3-icon-size-sm);
    padding: 0;
    border: 0;
    background: none;
    color: var(--pds3-color-interactive-neutral-icon-rest);
    cursor: pointer;
    touch-action: manipulation;
    transition: color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .step::before {
    content: "";
    position: absolute;
    inset: calc((100% - var(--pds3-size-md-min-height)) / 2);
  }
  .step svg { inline-size: 100%; block-size: 100%; }
  .step:hover { color: var(--pds3-color-interactive-neutral-icon-hover); }
  .step:active { color: var(--pds3-color-interactive-neutral-icon-pressed); }
  .step[aria-disabled="true"] { color: var(--pds3-color-disabled-icon); cursor: default; }

  /* Radio group */
  .radio-group { display: flex; flex-direction: column; min-inline-size: 0; }
  .radio-row {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-150);
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) 0;
    cursor: pointer;
  }
  .control-cell {
    display: flex;
    align-items: center;
    min-block-size: var(--pds3-type-body-sm-line-box);
  }
  .radio {
    appearance: none;
    -webkit-appearance: none;
    display: grid;
    place-content: center;
    flex: none;
    inline-size: var(--pds3-control-size-md-height);
    block-size: var(--pds3-control-size-md-height);
    margin: 0;
    border: var(--pds3-border-width-thick) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-round);
    background: transparent;
    cursor: pointer;
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .radio::before {
    content: "";
    inline-size: var(--pds3-control-size-md-dot);
    block-size: var(--pds3-control-size-md-dot);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-interactive-primary-fill-selected);
    opacity: 0;
    transform: scale(0.8);
    transition:
      opacity var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default),
      transform var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .radio:checked::before { opacity: 1; transform: none; }
  .radio-row:hover .radio { border-color: var(--pds3-color-field-border-hover); }
  .radio:checked { border-color: var(--pds3-color-interactive-primary-indicator-rest); }
  .radio-row:hover .radio:checked { border-color: var(--pds3-color-interactive-primary-indicator-hover); }
  .radio-row:active .radio:checked { border-color: var(--pds3-color-interactive-primary-indicator-pressed); }
  .radio-group[aria-invalid="true"] .radio,
  .radio-group[aria-invalid="true"] .radio-row:hover .radio { border-color: var(--pds3-color-border-danger); }
  .radio:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  .radio-label {
    padding-block-start: var(--pds3-control-size-md-label-inset);
    font: var(--pds3-type-body-sm-default);
  }

  /* Field message */
  .message {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-075);
    min-block-size: var(--pds3-icon-size-2xs);
    margin: 0;
    font: var(--pds3-type-caption-md-default);
    color: var(--pds3-color-text-secondary);
  }
  .message[hidden] { display: none; }
  .message[data-prop-status="error"] {
    color: var(--pds3-color-text-danger);
    animation: fade-in var(--pds3-motion-preset-fade-duration) var(--pds3-motion-preset-fade-easing);
  }
  .message svg {
    flex: none;
    inline-size: var(--pds3-icon-size-2xs);
    block-size: var(--pds3-icon-size-2xs);
    color: var(--pds3-color-icon-danger);
  }
  @keyframes fade-in { from { opacity: 0; } }

  /* Textarea */
  textarea {
    inline-size: 100%;
    min-inline-size: 0;
    resize: vertical;
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    font: var(--pds3-type-body-md-default);
    transition: border-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  textarea:hover { border-color: var(--pds3-color-field-border-hover); }
  textarea:focus-visible {
    border-color: var(--pds3-color-border-transparent);
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  /* Button */
  .button {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: 80px;
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    touch-action: manipulation;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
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
    .radio::before { transform: none; }
    .button:active { transform: none; }
  }
  @media (forced-colors: active) {
    .radio::before { background: CanvasText; }
    .step[aria-disabled="true"] { color: GrayText; }
  }
</style>
</head>
<body>
<main>
  <h1>Request a table</h1>

  <form id="booking" novalidate>

    <div class="field" data-component="counter" data-prop-label="Party size" data-prop-hideLabel="false"
         data-prop-min="1" data-prop-max="12" data-prop-defaultValue="2" data-prop-name="partySize">
      <span class="field-label" id="party-label" data-component="field-label" data-prop-label="Party size" data-prop-size="medium">Party size</span>
      <div class="counter-control">
        <button type="button" class="step" id="party-minus" tabindex="-1" aria-controls="party-value" aria-label="Decrease party size"
                data-component="flush-icon-button-neutral" data-prop-aria-label="Decrease party size">
          <svg data-component="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10h12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
        </button>
        <div class="counter-value" id="party-value" role="spinbutton" tabindex="0" aria-labelledby="party-label"
             aria-valuemin="1" aria-valuemax="12" aria-valuenow="2">2</div>
        <button type="button" class="step" id="party-plus" tabindex="-1" aria-controls="party-value" aria-label="Increase party size"
                data-component="flush-icon-button-neutral" data-prop-aria-label="Increase party size">
          <svg data-component="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10h12M10 4v12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
        </button>
      </div>
      <input type="hidden" name="partySize" id="party-input" value="2">
      <span class="visually-hidden" id="party-live" aria-live="polite"></span>
    </div>

    <div class="radio-group" id="time-group" role="radiogroup" aria-labelledby="time-label" aria-required="true"
         data-component="radio-group" data-prop-label="Time" data-prop-name="time" data-prop-required="true">
      <span class="field-label" id="time-label" data-component="field-label" data-prop-label="Time" data-prop-size="medium" data-prop-required="true">Time <span aria-hidden="true">*</span></span>

      <label class="radio-row" data-component="radio-row" data-prop-value="18:00" data-prop-label="6:00 PM">
        <span class="control-cell"><input class="radio" type="radio" name="time" value="18:00" required data-component="radio-control"></span>
        <span class="radio-label">6:00 PM</span>
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-value="18:30" data-prop-label="6:30 PM">
        <span class="control-cell"><input class="radio" type="radio" name="time" value="18:30" data-component="radio-control"></span>
        <span class="radio-label">6:30 PM</span>
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-value="19:00" data-prop-label="7:00 PM">
        <span class="control-cell"><input class="radio" type="radio" name="time" value="19:00" data-component="radio-control"></span>
        <span class="radio-label">7:00 PM</span>
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-value="19:30" data-prop-label="7:30 PM">
        <span class="control-cell"><input class="radio" type="radio" name="time" value="19:30" data-component="radio-control"></span>
        <span class="radio-label">7:30 PM</span>
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-value="20:00" data-prop-label="8:00 PM">
        <span class="control-cell"><input class="radio" type="radio" name="time" value="20:00" data-component="radio-control"></span>
        <span class="radio-label">8:00 PM</span>
      </label>

      <p class="message" id="time-error" data-component="field-message" data-prop-status="error" data-prop-message="Select a time." hidden>
        <svg data-component="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <path d="M8 4.75v4M8 11.25v.01" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
        </svg>
        <span><span class="visually-hidden">Error: </span>Select a time.</span>
      </p>
    </div>

    <div class="field" data-component="textarea" data-prop-label="Note to the kitchen" data-prop-name="note"
         data-prop-rows="3" data-prop-helpText="Optional" data-prop-showMessage="true">
      <label class="field-label" for="note" data-component="field-label" data-prop-label="Note to the kitchen" data-prop-size="medium">Note to the kitchen</label>
      <textarea id="note" name="note" rows="3" dir="auto" aria-describedby="note-help"></textarea>
      <p class="message" id="note-help" data-component="field-message" data-prop-message="Optional">Optional</p>
    </div>

    <button type="submit" class="button" data-component="button" data-prop-label="Request table" data-prop-type="submit">Request table</button>
  </form>
</main>

<script>
(function () {
  var MIN = 1, MAX = 12;
  var form = document.getElementById('booking');
  var value = document.getElementById('party-value');
  var input = document.getElementById('party-input');
  var minus = document.getElementById('party-minus');
  var plus = document.getElementById('party-plus');
  var live = document.getElementById('party-live');
  var group = document.getElementById('time-group');
  var error = document.getElementById('time-error');
  var radios = Array.prototype.slice.call(group.querySelectorAll('input[type="radio"]'));
  var size = 2;

  function setLimit(button, atLimit) {
    button.setAttribute('aria-disabled', String(atLimit));
    button.setAttribute('data-prop-isInactive', String(atLimit));
  }

  function setSize(next, announce) {
    next = Math.min(MAX, Math.max(MIN, next));
    var changed = next !== size;
    size = next;
    value.textContent = size;
    value.setAttribute('aria-valuenow', size);
    input.value = size;
    setLimit(minus, size === MIN);
    setLimit(plus, size === MAX);
    if (announce && changed) live.textContent = 'Party size ' + size;
  }

  minus.addEventListener('click', function () { setSize(size - 1, true); });
  plus.addEventListener('click', function () { setSize(size + 1, true); });

  value.addEventListener('keydown', function (event) {
    var targets = {
      ArrowUp: size + 1, ArrowDown: size - 1,
      PageUp: size + 10, PageDown: size - 10,
      Home: MIN, End: MAX
    };
    if (!(event.key in targets) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    live.textContent = '';
    setSize(targets[event.key], false);
  });

  function setError(on) {
    error.hidden = !on;
    if (on) {
      group.setAttribute('aria-invalid', 'true');
      group.setAttribute('aria-describedby', 'time-error');
      group.setAttribute('data-prop-validation', 'error');
    } else {
      group.removeAttribute('aria-invalid');
      group.removeAttribute('aria-describedby');
      group.removeAttribute('data-prop-validation');
    }
    radios.forEach(function (radio) {
      if (on) radio.setAttribute('aria-describedby', 'time-error');
      else radio.removeAttribute('aria-describedby');
    });
  }

  group.addEventListener('change', function () { setError(false); });

  group.addEventListener('keydown', function (event) {
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    var radio = radios[event.key === 'Home' ? 0 : radios.length - 1];
    radio.focus();
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var chosen = radios.filter(function (radio) { return radio.checked; })[0];
    if (!chosen) {
      setError(true);
      radios[0].focus();
      return;
    }
    /* Connect the booking service here. Nothing is sent yet, and there is no visit date. */
    form.dispatchEvent(new CustomEvent('booking-request', {
      bubbles: true,
      detail: { partySize: size, time: chosen.value, note: form.elements.note.value.trim() }
    }));
  });

  /* Sync with whatever the browser restored after back navigation. */
  setSize(Number(input.value) || 2, false);
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Booking form

## Not built: the date picker
**The form does not collect the day of the visit, so it isn't ready to take real bookings.** Prism3 has no date picker yet. Its guidance also rules out standing in a text field or the browser's own date input, so I left the date out. To close the gap, either wait for the Prism3 component or decide to allow a native date input as a known exception.

## What's built
- **Party size:** `counter`, 1 to 12, starting at 2.
- **Time:** `radio-group` with the five times. Nothing is preselected and a choice is required. Pressing the button without one shows "Select a time." and moves focus to the first option.
- **Note to the kitchen:** `textarea`, marked "Optional".
- **Request table:** `button`.

## Also not done
- **Sending:** you didn't name a booking service, so nothing is sent. With a time selected, the button shows nothing on screen. It raises a `booking-request` event with the party size, time and note for you to connect. Add a success and failure message when you do.

## Checks
- The token check found no invented names or raw primitives.
- The first contrast run reported four failures against `color.field.fill`. That fill is transparent, so I re-checked against the page color, and those pairs passed in all four themes.
- I did not render the page.

## Ledger
**Used:**
- Components: `counter`, `flush-icon-button-neutral`, `field-label`, `radio-group`, `radio-row`, `radio-control`, `field-message`, `textarea`, `button`, `icon`. Focus rings are drawn in CSS to the `focus-ring` spec.
- Tokens: the `color`, `type`, `space`, `size`, `radius`, `border-width`, `focus`, `icon.size`, `control.size` and `motion` roles in the stylesheet.

**Composed:** a single column with a heading and the fields, `space.300` apart, on `background.primary`.

**Invented:**
- The "Request a table" heading.
- A 30rem column width.
- The minus, plus and error icons, drawn inline because no icon artwork was supplied.
- The radio dot's 0.8 starting scale.
- The counter value's 32px minimum width and the button's 80px minimum width, which are fixed sizes with no token.

**Unsure:**
- **Time control:** `segmented-control` also allows five options. I chose `radio-group` because it suits a choice submitted with a form and stacks on narrow phones.
- **Required marker:** I used an asterisk, as the component description doesn't name the character.
- **Button minimum width:** 80px is my calculation from the brand's settings. The label is wider than that anyway.
- **Not seen:** light, dark and both high-contrast themes at 390px and 1280px.
- **Not tested:** 320px reflow, 200% text, text spacing, the keyboard path, reduced motion and hover states.
=== END FILE ===