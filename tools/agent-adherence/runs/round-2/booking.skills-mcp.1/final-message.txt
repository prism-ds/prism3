=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Request a table</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }

  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  body, [data-theme]:not(html) {
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body {
    margin: 0;
    padding: var(--pds3-space-400) var(--pds3-space-200);
    font: var(--pds3-type-body-md-default);
  }

  main {
    max-inline-size: calc(var(--pds3-container-min) * 1.5);
    margin-inline: auto;
  }
  h1 {
    margin: 0 0 var(--pds3-space-300);
    font: var(--pds3-type-title-md-max);
    letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-snug) * 1em);
  }
  form {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-300);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-100);
    min-inline-size: 0;
  }
  .label {
    display: flex;
    gap: var(--pds3-space-050);
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-primary);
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
  svg { display: block; flex: none; }

  /* Counter */
  .counter-control {
    display: flex;
    align-items: center;
    align-self: flex-start;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-0) var(--pds3-space-150);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
  }
  .counter-control:has(.counter-value:focus-visible) {
    border-color: var(--pds3-color-border-focus);
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .counter-value {
    min-inline-size: 32px;
    padding: var(--pds3-space-0) var(--pds3-space-050);
    box-sizing: content-box;
    text-align: center;
    font: var(--pds3-type-body-md-default);
    font-variant-numeric: tabular-nums;
    outline: none;
  }
  .flush {
    position: relative;
    display: grid;
    place-items: center;
    inline-size: var(--pds3-icon-size-sm);
    block-size: var(--pds3-icon-size-sm);
    padding: 0;
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent);
    border-radius: var(--pds3-radius-none);
    background: none;
    color: var(--pds3-color-interactive-neutral-icon-rest);
    cursor: pointer;
    touch-action: manipulation;
    transition: color var(--pds3-motion-duration-fast) cubic-bezier(0.2, 0, 0, 1);
    transition-timing-function: var(--pds3-motion-easing-role-default);
  }
  .flush::before {
    content: "";
    position: absolute;
    inset: min(0px, (100% - var(--pds3-size-md-min-height)) / 2);
  }
  .flush:hover { color: var(--pds3-color-interactive-neutral-icon-hover); }
  .flush:active { color: var(--pds3-color-interactive-neutral-icon-pressed); }
  .flush[aria-disabled="true"] { color: var(--pds3-color-disabled-on-fill); cursor: default; }

  /* Radio group */
  .row {
    display: flex;
    align-items: flex-start;
    gap: var(--pds3-space-150);
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-0);
    cursor: pointer;
  }
  .control-cell {
    display: flex;
    align-items: center;
    min-block-size: var(--pds3-control-size-md-line-box);
  }
  .radio {
    appearance: none;
    display: grid;
    place-items: center;
    inline-size: var(--pds3-control-size-md-height);
    block-size: var(--pds3-control-size-md-height);
    margin: 0;
    border: var(--pds3-border-width-thick) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-round);
    background: transparent;
    cursor: pointer;
    transition: border-color var(--pds3-motion-duration-fast);
    transition-timing-function: var(--pds3-motion-easing-role-default);
  }
  .radio::after {
    content: "";
    inline-size: var(--pds3-control-size-md-dot);
    block-size: var(--pds3-control-size-md-dot);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-interactive-primary-fill-selected);
    opacity: 0;
    transform: scale(0.8);
    transition: opacity var(--pds3-motion-duration-fast), transform var(--pds3-motion-duration-fast);
    transition-timing-function: var(--pds3-motion-easing-role-default);
  }
  .radio:checked::after { opacity: 1; transform: none; }
  .row:hover .radio { border-color: var(--pds3-color-field-border-hover); }
  .radio:checked { border-color: var(--pds3-color-interactive-primary-indicator-rest); }
  .row:hover .radio:checked { border-color: var(--pds3-color-interactive-primary-indicator-hover); }
  .row:active .radio:checked { border-color: var(--pds3-color-interactive-primary-indicator-pressed); }
  .row:active .radio:not(:checked) { border-color: var(--pds3-color-field-border-rest); }
  [data-prop-validation="error"] .radio { border-color: var(--pds3-color-border-danger); }
  .radio:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  .row-label {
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
    animation: fade var(--pds3-motion-preset-fade-duration) var(--pds3-motion-preset-fade-easing);
  }
  .message svg { color: var(--pds3-color-icon-danger); }
  @keyframes fade { from { opacity: 0; } }

  /* Textarea */
  textarea {
    inline-size: 100%;
    min-inline-size: 120px;
    margin: 0;
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
    resize: vertical;
    transition: border-color var(--pds3-motion-duration-fast);
    transition-timing-function: var(--pds3-motion-easing-role-default);
  }
  textarea:hover { border-color: var(--pds3-color-field-border-hover); }
  textarea:focus-visible {
    border-color: var(--pds3-color-border-focus);
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  /* Button */
  .button {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--pds3-space-100);
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: 80px;
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-transparent);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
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
  .button:focus-visible, .flush:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .flush, textarea { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .radio { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .radio::after {
      transform: none;
      transition: opacity var(--pds3-motion-duration-reduced-fast);
    }
    .button { transition: background-color var(--pds3-motion-preset-state-duration-reduced) var(--pds3-motion-preset-state-easing); }
    .button:active { transform: none; transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
    .message[data-prop-status="error"] { animation-duration: var(--pds3-motion-preset-fade-duration-reduced); }
  }

  @media (forced-colors: active) {
    .radio::after { background: CanvasText; }
  }
</style>
</head>
<body>
<main>
  <h1>Request a table</h1>

  <form id="booking" novalidate>

    <div class="field" data-component="counter" data-prop-label="Party size" data-prop-hideLabel="false"
         data-prop-min="1" data-prop-max="12" data-prop-defaultValue="2" data-prop-name="partySize">
      <span class="label" id="party-label" data-component="field-label" data-prop-label="Party size" data-prop-size="medium">Party size</span>
      <div class="counter-control">
        <button type="button" class="flush" id="party-minus" tabindex="-1" aria-label="Decrease party size" aria-controls="party-value"
                data-component="flush-icon-button-neutral" data-prop-aria-label="Decrease party size">
          <svg data-component="icon" data-prop-name="minus" data-prop-size="small" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M4 10h12"/></svg>
        </button>
        <span class="counter-value" id="party-value" role="spinbutton" tabindex="0" aria-labelledby="party-label"
              aria-valuemin="1" aria-valuemax="12" aria-valuenow="2">2</span>
        <button type="button" class="flush" id="party-plus" tabindex="-1" aria-label="Increase party size" aria-controls="party-value"
                data-component="flush-icon-button-neutral" data-prop-aria-label="Increase party size">
          <svg data-component="icon" data-prop-name="plus" data-prop-size="small" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M4 10h12M10 4v12"/></svg>
        </button>
      </div>
      <input type="hidden" name="partySize" id="party-input" value="2">
      <span class="visually-hidden" id="party-status" aria-live="polite"></span>
    </div>

    <div class="field" id="time-group" role="radiogroup" aria-labelledby="time-label" aria-required="true"
         data-component="radio-group" data-prop-label="Time" data-prop-name="time" data-prop-required="true">
      <div>
        <span class="label" id="time-label" data-component="field-label" data-prop-label="Time" data-prop-size="medium" data-prop-required="true">Time <span aria-hidden="true">*</span></span>
        <div>
          <label class="row" data-component="radio-row" data-prop-value="18:00" data-prop-label="6:00 PM">
            <span class="control-cell"><input class="radio" type="radio" name="time" value="18:00" required data-component="radio-control"></span>
            <span class="row-label">6:00 PM</span>
          </label>
          <label class="row" data-component="radio-row" data-prop-value="18:30" data-prop-label="6:30 PM">
            <span class="control-cell"><input class="radio" type="radio" name="time" value="18:30" data-component="radio-control"></span>
            <span class="row-label">6:30 PM</span>
          </label>
          <label class="row" data-component="radio-row" data-prop-value="19:00" data-prop-label="7:00 PM">
            <span class="control-cell"><input class="radio" type="radio" name="time" value="19:00" data-component="radio-control"></span>
            <span class="row-label">7:00 PM</span>
          </label>
          <label class="row" data-component="radio-row" data-prop-value="19:30" data-prop-label="7:30 PM">
            <span class="control-cell"><input class="radio" type="radio" name="time" value="19:30" data-component="radio-control"></span>
            <span class="row-label">7:30 PM</span>
          </label>
          <label class="row" data-component="radio-row" data-prop-value="20:00" data-prop-label="8:00 PM">
            <span class="control-cell"><input class="radio" type="radio" name="time" value="20:00" data-component="radio-control"></span>
            <span class="row-label">8:00 PM</span>
          </label>
        </div>
      </div>
      <p class="message" id="time-error" hidden data-component="field-message" data-prop-status="error" data-prop-message="Select a time for your visit">
        <svg data-component="icon" data-prop-name="status-danger" data-prop-size="2x-small" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"/><path d="M8 4.75v3.75M8 11.25v.01"/></svg>
        <span><span class="visually-hidden">Error: </span>Select a time for your visit</span>
      </p>
    </div>

    <div class="field" data-component="textarea" data-prop-label="Note to the kitchen" data-prop-name="note"
         data-prop-helpText="Optional" data-prop-showMessage="true">
      <label class="label" for="note" data-component="field-label" data-prop-label="Note to the kitchen" data-prop-htmlFor="note" data-prop-size="medium">Note to the kitchen</label>
      <textarea id="note" name="note" rows="3" aria-describedby="note-help"></textarea>
      <p class="message" id="note-help" data-component="field-message" data-prop-message="Optional"><span>Optional</span></p>
    </div>

    <button class="button" type="submit" data-component="button" data-prop-label="Request table" data-prop-type="submit">Request table</button>
  </form>
</main>

<script>
(function () {
  var MIN = 1, MAX = 12;
  var size = 2;
  var form = document.getElementById('booking');
  var value = document.getElementById('party-value');
  var input = document.getElementById('party-input');
  var minus = document.getElementById('party-minus');
  var plus = document.getElementById('party-plus');
  var status = document.getElementById('party-status');

  function setSize(next, announce) {
    next = Math.min(MAX, Math.max(MIN, next));
    if (next === size) return;
    size = next;
    value.textContent = size;
    value.setAttribute('aria-valuenow', size);
    input.value = size;
    minus.setAttribute('aria-disabled', String(size === MIN));
    plus.setAttribute('aria-disabled', String(size === MAX));
    if (announce) status.textContent = 'Party size ' + size;
  }
  minus.addEventListener('click', function () { setSize(size - 1, true); });
  plus.addEventListener('click', function () { setSize(size + 1, true); });
  value.addEventListener('keydown', function (e) {
    var moves = { ArrowUp: size + 1, ArrowDown: size - 1, PageUp: size + 10, PageDown: size - 10, Home: MIN, End: MAX };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setSize(moves[e.key], false);
  });
  document.getElementById('party-label').addEventListener('click', function () { value.focus(); });

  var group = document.getElementById('time-group');
  var error = document.getElementById('time-error');
  var radios = Array.prototype.slice.call(group.querySelectorAll('input[type="radio"]'));

  function setError(on) {
    var parts = [group].concat(Array.prototype.slice.call(group.querySelectorAll('[data-component="radio-row"], [data-component="radio-control"]')));
    parts.forEach(function (el) {
      if (on) el.setAttribute('data-prop-validation', 'error');
      else el.removeAttribute('data-prop-validation');
    });
    if (on) {
      group.setAttribute('aria-invalid', 'true');
      group.setAttribute('aria-describedby', 'time-error');
      group.setAttribute('data-prop-validationMessage', 'Select a time for your visit');
    } else {
      group.removeAttribute('aria-invalid');
      group.removeAttribute('aria-describedby');
      group.removeAttribute('data-prop-validationMessage');
    }
    error.hidden = !on;
  }
  function syncChecked() {
    radios.forEach(function (r) {
      if (r.checked) r.setAttribute('data-prop-checked', 'true');
      else r.removeAttribute('data-prop-checked');
    });
  }
  group.addEventListener('change', function () { syncChecked(); setError(false); });
  group.addEventListener('keydown', function (e) {
    if (e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    var target = radios[e.key === 'Home' ? 0 : radios.length - 1];
    target.focus();
    target.click();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var chosen = form.querySelector('input[name="time"]:checked');
    if (!chosen) {
      setError(true);
      radios[0].focus();
      return;
    }
    setError(false);
    /* No booking service is connected. Listen for this event to send the request. */
    form.dispatchEvent(new CustomEvent('booking:request', {
      bubbles: true,
      detail: { partySize: size, time: chosen.value, note: form.elements.note.value.trim() }
    }));
  });

  setSize(Number(input.value) || 2, false);
  minus.setAttribute('aria-disabled', String(size === MIN));
  plus.setAttribute('aria-disabled', String(size === MAX));
  syncChecked();
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Restaurant booking form

## What's on the page
- **Party size:** a counter from 1 to 12, starting at 2.
- **Time:** a required radio group of the five times. None is preselected, so the guest has to choose. Submitting without one shows an error.
- **Note to the kitchen:** an optional textarea.
- **Request table:** the submit button.

## Not built or not finished
- **The date picker is missing.** Prism3 has no date picker component, so I left it out rather than substitute a native date input or a text field. **As it stands, a request has no day of visit, so the form can't be used for real bookings.** The date needs a Prism3 date picker, or your decision to allow a stand-in outside the system.
- **Nothing is sent.** No booking service was given. A valid submit fires a `booking:request` event with the party size, time and note, and the guest sees no confirmation. Connect the service and add a success and a failure message before release.

## Checks
- **Token check:** 66 references, with no invented names and no primitive leaks as scored. All 15 color pairs I listed passed in all four modes.
- **Not rendered:** I had only the Prism3 tools to work with, so I haven't looked at the page. The list under Unsure covers what still needs checking.

## Ledger
**Used:**
- **Components:** `counter`, `flush-icon-button-neutral`, `icon` (`minus`, `plus`, `status-danger`), `field-label`, `radio-group`, `radio-row`, `radio-control`, `field-message`, `textarea`, `button`. Focus rings are drawn from the `focus.ring.*` tokens.
- **Color roles:** `background.primary`, `text.primary`, `text.secondary`, `text.danger`, `icon.danger`, `field.*`, `border.focus`, `border.danger`, `border.transparent`, `interactive.primary.*`, `interactive.neutral.icon.*`, `disabled.on-fill`.
- **Other roles:** `type.*`, `space.*`, `size.md.*`, `control.size.md.*`, `icon.size.*`, `radius.*`, `border-width.*`, `motion.*`, `container.min`.

**Composed:** the page layout, a heading and one column of the components with `space.300` between them.

**Invented:**
- The "Request a table" heading and the error text "Select a time for your visit".
- A column width of 1.5 × `container.min` (480px), because no token names a form width.
- The minus, plus and error icons are my own simple drawings, not the brand's icon art.
- A radio dot that scales in from 0.8, since the spec says only "a little under full size".

**Unsure:**
- **Time control:** I chose `radio-group` over `segmented-control`, which always has one option selected and would be tight with five times on a phone. `select` is the more compact alternative.
- **"Optional":** `field-label` has no optional marker, so it is helper text under the note.
- **Letter spacing:** the heading uses `core.font.letter-spacing-role.snug`, the role its type style names, because the `font` shorthand can't carry it.
- **Visual checks:** light, dark and both high-contrast modes, at 390px, 1280px and 320px, need a browser.
- **Accessibility checks:** 200% text, increased text spacing, the keyboard path, hover states and reduced motion also need a browser.
=== END FILE ===