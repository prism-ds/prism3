I built the form, but **it has no date picker**. Prism3 lists a date picker as planned and not yet built, and the skill rules out a native or hand-made substitute. So the form can't collect the day of the visit, and pressing "Request table" tells the guest that nothing was sent.

=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Book a table</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

  body, body [data-theme] {
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body { margin: 0; font: var(--pds3-type-body-md-default); }

  main {
    max-inline-size: 30rem;
    margin-inline: auto;
    padding: var(--pds3-space-400) var(--pds3-space-200);
  }
  h1 { font: var(--pds3-type-title-md-max); margin: 0 0 var(--pds3-space-300); }
  form { display: flex; flex-direction: column; align-items: stretch; gap: var(--pds3-space-300); }

  .field { display: flex; flex-direction: column; align-items: flex-start; gap: var(--pds3-space-100); margin: 0; }
  .label { font: var(--pds3-type-label-md-default); color: var(--pds3-color-text-primary); }
  .message {
    display: flex; align-items: center; gap: var(--pds3-space-050);
    margin: 0;
    font: var(--pds3-type-caption-md-default);
    color: var(--pds3-color-text-secondary);
  }
  .message.error { color: var(--pds3-color-text-danger); }
  .message.error svg { inline-size: var(--pds3-icon-size-2xs); block-size: var(--pds3-icon-size-2xs); flex: none; }

  .visually-hidden {
    position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap;
  }

  /* Counter, outline */
  .counter {
    display: inline-flex; align-items: center;
    min-block-size: var(--pds3-size-md-height);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-field-fill);
  }
  .counter:has([role="spinbutton"]:focus-visible) {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .step {
    position: relative;
    display: inline-flex; align-items: center; justify-content: center;
    inline-size: var(--pds3-size-md-min-height);
    min-block-size: var(--pds3-size-md-height);
    padding: 0; border: 0; border-radius: var(--pds3-radius-md);
    background: transparent;
    color: var(--pds3-color-interactive-neutral-icon-rest);
    cursor: pointer;
    transition: background-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .step::before {
    content: ""; position: absolute;
    inset: min(0px, (100% - var(--pds3-size-md-min-height)) / 2) 0;
  }
  .step svg { inline-size: var(--pds3-icon-size-sm); block-size: var(--pds3-icon-size-sm); }
  .step:hover { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); color: var(--pds3-color-interactive-neutral-icon-hover); }
  .step:active { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); color: var(--pds3-color-interactive-neutral-icon-pressed); }
  .step[aria-disabled="true"] { background: transparent; color: var(--pds3-color-disabled-icon); cursor: default; }
  .value {
    min-inline-size: var(--pds3-size-md-min-height);
    padding-inline: var(--pds3-space-100);
    text-align: center;
    font: var(--pds3-type-body-md-default);
    font-variant-numeric: tabular-nums;
    outline: none;
  }

  /* Radio group */
  fieldset.field { border: 0; padding: 0; min-inline-size: 0; gap: 0; }
  fieldset legend { padding: 0; margin-block-end: var(--pds3-space-050); }
  .radio-row {
    display: flex; align-items: center; gap: var(--pds3-space-100);
    align-self: stretch;
    min-block-size: var(--pds3-size-md-min-height);
    cursor: pointer;
  }
  .radio {
    appearance: none; flex: none; margin: 0;
    display: grid; place-content: center;
    inline-size: var(--pds3-control-size-md-height);
    block-size: var(--pds3-control-size-md-height);
    border: var(--pds3-border-width-thick) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-field-fill);
    cursor: pointer;
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .radio::before {
    content: "";
    inline-size: var(--pds3-control-size-md-dot);
    block-size: var(--pds3-control-size-md-dot);
    border-radius: var(--pds3-radius-round);
  }
  .radio-row:hover .radio { border-color: var(--pds3-color-field-border-hover); }
  .radio:checked, .radio-row:hover .radio:checked { border-color: var(--pds3-color-interactive-primary-fill-rest); }
  .radio:checked::before { background: var(--pds3-color-interactive-primary-fill-rest); }
  .radio-row:hover .radio:checked { border-color: var(--pds3-color-interactive-primary-fill-hover); }
  .radio-row:hover .radio:checked::before { background: var(--pds3-color-interactive-primary-fill-hover); }
  [aria-invalid="true"] .radio { border-color: var(--pds3-color-border-danger); }
  .radio:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  fieldset .message { margin-block-start: var(--pds3-space-050); }

  /* Textarea */
  textarea {
    inline-size: 100%;
    padding: var(--pds3-space-150);
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    resize: vertical;
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  textarea:hover { border-color: var(--pds3-color-field-border-hover); }
  textarea:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }

  /* Button */
  .button {
    inline-size: 100%;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-100) var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    font: var(--pds3-type-label-md-emphasis);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    cursor: pointer;
    position: relative;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .button::before {
    content: ""; position: absolute;
    inset: min(0px, (100% - var(--pds3-size-md-min-height)) / 2) 0;
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active {
    background: var(--pds3-color-interactive-primary-fill-pressed);
    transform: scale(0.98);
    transition-duration: var(--pds3-motion-preset-press-duration);
    transition-timing-function: var(--pds3-motion-preset-press-easing);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  .status { margin: 0; font: var(--pds3-type-body-sm-default); }
  .status:empty { margin-block-start: calc(-1 * var(--pds3-space-300)); }

  @media (prefers-reduced-motion: reduce) {
    .step, .radio, textarea { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button:active { transform: none; transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
  }

  @media (forced-colors: active) {
    .value:focus-visible { outline: 2px solid; }
    .step[aria-disabled="true"] { color: GrayText; }
    .radio:checked::before { background: CanvasText; }
  }
</style>
</head>
<body>
<main>
  <h1>Book a table</h1>

  <form id="booking" novalidate>

    <div class="field" data-component="counter"
         data-prop-label="Party size" data-prop-hideLabel="false"
         data-prop-defaultValue="2" data-prop-min="1" data-prop-max="12"
         data-prop-appearance="outline" data-prop-size="medium" data-prop-name="partySize">
      <span class="label" id="party-label" data-component="field-label">Party size</span>
      <div class="counter">
        <button class="step" type="button" id="decrease" tabindex="-1"
                aria-controls="party-value" aria-label="Decrease party size"
                data-component="flush-icon-button-neutral">
          <svg data-component="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M4 10h12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
          </svg>
        </button>
        <span class="value" id="party-value" role="spinbutton" tabindex="0"
              aria-labelledby="party-label" aria-valuemin="1" aria-valuemax="12"
              aria-valuenow="2" aria-valuetext="2 guests">2</span>
        <button class="step" type="button" id="increase" tabindex="-1"
                aria-controls="party-value" aria-label="Increase party size"
                data-component="flush-icon-button-neutral">
          <svg data-component="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M4 10h12M10 4v12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
      <input type="hidden" name="partySize" id="party-input" value="2">
      <span class="visually-hidden" id="party-announce" aria-live="polite"></span>
    </div>

    <fieldset class="field" id="time-group" role="radiogroup" aria-required="true"
              data-component="radio-group" data-prop-label="Time"
              data-prop-name="time" data-prop-required="true" data-prop-validation="default">
      <legend class="label" data-component="field-label" data-prop-required="true">Time <span aria-hidden="true">*</span></legend>

      <label class="radio-row" data-component="radio-row" data-prop-label="6:00 PM" data-prop-value="18:00">
        <input class="radio" type="radio" name="time" value="18:00" required data-component="radio-control">
        <span>6:00 PM</span>
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-label="6:30 PM" data-prop-value="18:30">
        <input class="radio" type="radio" name="time" value="18:30" data-component="radio-control">
        <span>6:30 PM</span>
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-label="7:00 PM" data-prop-value="19:00">
        <input class="radio" type="radio" name="time" value="19:00" data-component="radio-control">
        <span>7:00 PM</span>
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-label="7:30 PM" data-prop-value="19:30">
        <input class="radio" type="radio" name="time" value="19:30" data-component="radio-control">
        <span>7:30 PM</span>
      </label>
      <label class="radio-row" data-component="radio-row" data-prop-label="8:00 PM" data-prop-value="20:00">
        <input class="radio" type="radio" name="time" value="20:00" data-component="radio-control">
        <span>8:00 PM</span>
      </label>

      <p class="message error" id="time-error" data-component="field-message" data-prop-status="error" hidden>
        <svg data-component="icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <path d="M8 4.5v4M8 11v.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <span>Choose a time.</span>
      </p>
    </fieldset>

    <div class="field" data-component="textarea"
         data-prop-label="Note to the kitchen" data-prop-name="note" data-prop-rows="3"
         data-prop-helpText="Optional" data-prop-showMessage="true"
         data-prop-resize="vertical" data-prop-size="medium">
      <label class="label" for="note" data-component="field-label">Note to the kitchen</label>
      <textarea id="note" name="note" rows="3" dir="auto" aria-describedby="note-help"></textarea>
      <p class="message" id="note-help" data-component="field-message" data-prop-status="default">Optional</p>
    </div>

    <button class="button" type="submit" data-component="button"
            data-prop-label="Request table" data-prop-type="submit"
            data-prop-appearance="filled" data-prop-size="medium" data-prop-fullWidth="true">Request table</button>

    <p class="status" id="status" role="status"></p>
  </form>
</main>

<script>
(function () {
  var MIN = 1, MAX = 12;
  var form = document.getElementById('booking');
  var value = document.getElementById('party-value');
  var input = document.getElementById('party-input');
  var announce = document.getElementById('party-announce');
  var minus = document.getElementById('decrease');
  var plus = document.getElementById('increase');
  var group = document.getElementById('time-group');
  var error = document.getElementById('time-error');
  var status = document.getElementById('status');
  var count = 2;

  function guests(n) { return n + (n === 1 ? ' guest' : ' guests'); }

  function set(n) {
    count = Math.min(MAX, Math.max(MIN, n));
    value.textContent = count;
    value.setAttribute('aria-valuenow', count);
    value.setAttribute('aria-valuetext', guests(count));
    input.value = count;
    minus.setAttribute('aria-disabled', String(count === MIN));
    plus.setAttribute('aria-disabled', String(count === MAX));
    status.textContent = '';
  }

  [[minus, -1], [plus, 1]].forEach(function (pair) {
    var button = pair[0], step = pair[1];
    button.addEventListener('mousedown', function (e) { e.preventDefault(); });
    button.addEventListener('click', function () {
      if (button.getAttribute('aria-disabled') === 'true') return;
      set(count + step);
      announce.textContent = guests(count);
    });
  });

  value.addEventListener('keydown', function (e) {
    var next = {
      ArrowUp: count + 1, ArrowDown: count - 1,
      PageUp: count + 10, PageDown: count - 10,
      Home: MIN, End: MAX
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    set(next);
  });

  document.getElementById('party-label').addEventListener('click', function () { value.focus(); });

  function setTimeError(on) {
    error.hidden = !on;
    group.setAttribute('data-prop-validation', on ? 'error' : 'default');
    if (on) {
      group.setAttribute('aria-invalid', 'true');
      group.setAttribute('aria-describedby', 'time-error');
    } else {
      group.removeAttribute('aria-invalid');
      group.removeAttribute('aria-describedby');
    }
  }

  group.addEventListener('change', function () {
    setTimeError(false);
    status.textContent = '';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    if (!form.querySelector('input[name="time"]:checked')) {
      setTimeError(true);
      form.querySelector('input[name="time"]').focus();
      return;
    }
    status.textContent = 'Your request wasn’t sent. This form can’t take a date yet.';
  });

  set(count);
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Booking form

## Not built: the date picker
Prism3 has no date picker yet (it is only planned), so I left it out. I did not use a native date input, a text field or a custom calendar in its place.

**This means the form can't take a real booking.** After a time is chosen, "Request table" says the request wasn't sent. There is also no booking service to send it to.

If you want to accept a departure from the design system, a native `<input type="date">` styled with the field tokens is the smallest way to make the form usable.

## What is built
- **Party size:** a counter, 1 to 12, starting at 2.
- **Time:** a radio group with the five times. Nothing is preselected, and a choice is required. Prism3's guidance prefers this to a select for seven or fewer options.
- **Note to the kitchen:** an optional textarea.
- **Request table:** a filled, full-width button.

## Not checked
I had no way to run anything, so none of these were checked:
- the token check
- contrast in the four themes
- rendering at 320, 390 and 1280px
- text spacing and 200% text
- the keyboard path, hover and reduced motion

## Ledger
**Used**
- Components: `counter`, `flush-icon-button-neutral`, `icon`, `field-label`, `radio-group`, `radio-row`, `radio-control`, `field-message`, `textarea`, `button`.
- Color roles: `background.primary`, `text.primary`, `text.secondary`, `text.danger`, `border.focus`, `border.danger`, `field.*`, `interactive.primary.*`, `interactive.neutral.icon.*`, `interactive.neutral.subtle-fill.*`, `disabled.icon`.
- Other tokens: `type.*`, `space.*`, `size.md.*`, `control.size.md.*`, `radius.*`, `border-width.*`, `focus.ring.*`, `icon.size.*`, `motion.*`.

**Composed**
- The page layout: a heading and a single column of the components above.
- A plain status line under the button that says the request wasn't sent.

**Invented**
- A column width of `30rem`. I didn't have the container token values to choose one.
- A press scale of `0.98`, taken from the button spec. No token holds it.
- The minus, plus and error glyphs are drawn inline, because the icon set wasn't available.
- The wording of the status line and the error message.

**Unsure**
- **Radio and field parts:** I had only one-line summaries for `radio-group`, `radio-row`, `radio-control`, `field-label`, `field-message`, `icon` and `flush-icon-button-neutral`. Their prop names, spacing and colors need checking against the full specs.
- **Label style:** I used `type.label.md.default`. The field-label spec would settle it.
- **Heading:** I used `type.title.md.max` with no letter-spacing role. The brand's type style would settle it.
- **Time control:** `segmented-control` also allows five options, but I expect it to be cramped on a narrow phone.
=== END FILE ===