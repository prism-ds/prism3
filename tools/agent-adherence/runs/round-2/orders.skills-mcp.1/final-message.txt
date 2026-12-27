=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Orders · Shop admin</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  body,
  [data-theme] {
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body { margin: 0; font: var(--pds3-type-body-md-default); }

  main {
    max-width: 64rem;
    margin-inline: auto;
    padding: var(--pds3-space-400) var(--pds3-space-200);
  }

  h1, h2 {
    margin: 0;
    letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-snug) * 1em);
  }
  h1 { font: var(--pds3-type-title-lg-max); }
  h2 { font: var(--pds3-type-title-xs-max); }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  svg {
    flex: none;
    width: var(--pds3-icon-size-xs);
    height: var(--pds3-icon-size-xs);
    color: var(--pds3-color-icon-primary);
  }

  /* Toolbar */
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--pds3-space-200) var(--pds3-space-300);
    margin-block: var(--pds3-space-300);
  }
  .field, .segmented {
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-100);
    min-width: 0;
  }
  .field { flex: 1 1 min(16rem, 100%); max-width: 22rem; }
  .segmented { flex: 1 1 min(37.5rem, 100%); max-width: 37.5rem; }
  .field-label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }

  /* Search field */
  .control {
    display: flex;
    align-items: center;
    gap: var(--pds3-space-100);
    min-block-size: var(--pds3-size-md-height);
    padding-inline: var(--pds3-space-200);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-preset-state-duration) cubic-bezier(0.2, 0, 0, 1);
    transition-timing-function: var(--pds3-motion-preset-state-easing);
  }
  .control:hover { border-color: var(--pds3-color-field-border-hover); }
  .control:has(input:focus-visible) {
    border-color: var(--pds3-color-border-focus);
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: calc(var(--pds3-focus-ring-width) * -1);
  }
  .control input {
    flex: 1;
    min-width: 0;
    width: 100%;
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    font: var(--pds3-type-body-md-default);
  }
  .control input::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
  .clear {
    display: grid;
    place-items: center;
    flex: none;
    min-width: 24px;
    min-height: 24px;
    padding: 0;
    border: 0;
    border-radius: var(--pds3-radius-round);
    background: transparent;
    cursor: pointer;
  }
  .clear:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Segmented control. The track wraps when the five options don't fit on one line. */
  .track {
    display: flex;
    flex-wrap: wrap;
    background: var(--pds3-color-foreground-secondary);
    border-radius: var(--pds3-radius-md);
  }
  .segment {
    display: flex;
    flex: 1 0 auto;
    min-width: 6rem;
    min-block-size: var(--pds3-size-md-height);
    padding: var(--pds3-space-050);
    border: 0;
    background: transparent;
    color: var(--pds3-color-interactive-neutral-text-rest);
    cursor: pointer;
  }
  .indicator {
    display: grid;
    flex: 1;
    align-content: center;
    justify-items: center;
    padding: var(--pds3-space-0) var(--pds3-space-200);
    border-radius: var(--pds3-radius-sm);
    font: var(--pds3-type-label-md-default);
    transition-property: background-color, color;
    transition-duration: var(--pds3-motion-preset-move-duration);
    transition-timing-function: var(--pds3-motion-preset-move-easing);
  }
  /* Holds the width of the bold label, so selecting an option doesn't move its neighbors. */
  .indicator::after {
    content: attr(data-text);
    height: 0;
    visibility: hidden;
    font: var(--pds3-type-label-md-emphasis);
  }
  .segment:hover { color: var(--pds3-color-interactive-neutral-text-hover); }
  .segment:hover .indicator { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .segment:active { color: var(--pds3-color-interactive-neutral-text-pressed); }
  .segment:active .indicator { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); }
  .segment[aria-pressed="true"] { color: var(--pds3-color-interactive-neutral-text-rest); }
  .segment[aria-pressed="true"] .indicator {
    background: var(--pds3-color-foreground-primary);
    font: var(--pds3-type-label-md-emphasis);
  }
  .segment:focus-visible { outline: none; }
  .segment:focus-visible .indicator {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Table (plain HTML: Prism3 has no table component) */
  .table-scroll { overflow-x: auto; }
  .table-scroll:focus-visible {
    outline: var(--pds3-focus-ring-width) var(--pds3-focus-ring-style) var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }
  table { width: 100%; border-collapse: collapse; }
  th, td {
    padding: var(--pds3-space-150) var(--pds3-space-200);
    border-bottom: var(--pds3-border-width-hairline) solid var(--pds3-color-border-primary);
    text-align: start;
    vertical-align: middle;
  }
  thead th {
    font: var(--pds3-type-label-sm-emphasis);
    color: var(--pds3-color-text-secondary);
  }
  tbody th, tbody td {
    font: var(--pds3-type-body-sm-default);
    font-variant-numeric: tabular-nums;
  }
  .nowrap { white-space: nowrap; }
  .total { text-align: end; white-space: nowrap; }

  /* Badge, inline style */
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--pds3-space-100);
    font: var(--pds3-type-label-sm-default);
    color: var(--pds3-color-text-primary);
    white-space: nowrap;
  }
  .dot {
    width: var(--pds3-space-100);
    height: var(--pds3-space-100);
    border-radius: var(--pds3-radius-round);
    background: var(--pds3-color-inverse-foreground-tertiary);
  }
  .badge[data-prop-tone="success"] .dot { background: var(--pds3-color-foreground-success); }
  .badge[data-prop-tone="warning"] .dot { background: var(--pds3-color-foreground-warning); }
  .badge[data-prop-tone="danger"] .dot { background: var(--pds3-color-foreground-danger); }

  /* Empty state */
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--pds3-space-200);
    padding: var(--pds3-space-600) var(--pds3-space-200);
    text-align: center;
  }

  /* Button */
  .button {
    min-width: 80px;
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

  @media (max-width: 599px) {
    th, td { padding-inline: var(--pds3-space-100); }
  }

  @media (prefers-reduced-motion: reduce) {
    .control { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .indicator { transition-duration: var(--pds3-motion-preset-move-duration-reduced); }
    .button { transition-property: background-color; transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button:active { transform: none; transition-duration: var(--pds3-motion-preset-press-duration-reduced); }
  }

  @media (forced-colors: active) {
    .segment[aria-pressed="true"] .indicator { border: var(--pds3-border-width-hairline) solid; }
    .dot { background: CanvasText !important; }
  }
</style>
</head>
<body>
<main>
  <h1>Orders</h1>

  <div class="toolbar">
    <search role="search" class="field" data-component="search-field" data-prop-label="Search orders" data-prop-hideLabel="false">
      <label class="field-label" for="order-search" data-component="field-label" data-prop-label="Search orders" data-prop-size="medium" data-prop-htmlFor="order-search">Search orders</label>
      <div class="control">
        <svg data-component="icon" data-prop-name="search" data-prop-size="x-small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
        <input type="search" id="order-search" placeholder="Order or customer" autocomplete="off" spellcheck="false">
        <button type="button" class="clear" id="search-clear" aria-label="Clear search" aria-controls="order-search" hidden>
          <svg data-component="icon" data-prop-name="clear" data-prop-size="x-small" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>
    </search>

    <div class="segmented" data-component="segmented-control" data-prop-label="Status" data-prop-behavior="view" data-prop-defaultValue="all">
      <span class="field-label" id="status-label" data-component="field-label" data-prop-label="Status" data-prop-size="medium">Status</span>
      <div class="track" role="group" aria-labelledby="status-label">
        <button type="button" class="segment" aria-pressed="true" data-component="segmented-control-segment" data-prop-label="All" data-prop-value="all"><span class="indicator" data-text="All">All</span></button>
        <button type="button" class="segment" aria-pressed="false" data-component="segmented-control-segment" data-prop-label="Paid" data-prop-value="paid"><span class="indicator" data-text="Paid">Paid</span></button>
        <button type="button" class="segment" aria-pressed="false" data-component="segmented-control-segment" data-prop-label="Pending" data-prop-value="pending"><span class="indicator" data-text="Pending">Pending</span></button>
        <button type="button" class="segment" aria-pressed="false" data-component="segmented-control-segment" data-prop-label="Failed" data-prop-value="failed"><span class="indicator" data-text="Failed">Failed</span></button>
        <button type="button" class="segment" aria-pressed="false" data-component="segmented-control-segment" data-prop-label="Refunded" data-prop-value="refunded"><span class="indicator" data-text="Refunded">Refunded</span></button>
      </div>
    </div>
  </div>

  <div class="table-scroll" id="results">
    <table>
      <caption class="visually-hidden" id="table-caption">Orders</caption>
      <thead>
        <tr>
          <th scope="col">Order</th>
          <th scope="col">Customer</th>
          <th scope="col">Date</th>
          <th scope="col">Status</th>
          <th scope="col" class="total">Total</th>
        </tr>
      </thead>
      <tbody>
        <tr data-status="paid">
          <th scope="row">1042</th><td>Alder Books</td><td class="nowrap">Mar 3</td>
          <td><span class="badge" data-component="badge" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid"><span class="dot" aria-hidden="true"></span>Paid</span></td>
          <td class="total">$128.00</td>
        </tr>
        <tr data-status="pending">
          <th scope="row">1041</th><td>Birch Cafe</td><td class="nowrap">Mar 3</td>
          <td><span class="badge" data-component="badge" data-prop-style="inline" data-prop-tone="warning" data-prop-label="Pending"><span class="dot" aria-hidden="true"></span>Pending</span></td>
          <td class="total">$64.50</td>
        </tr>
        <tr data-status="failed">
          <th scope="row">1040</th><td>Cedar Studio</td><td class="nowrap">Mar 2</td>
          <td><span class="badge" data-component="badge" data-prop-style="inline" data-prop-tone="danger" data-prop-label="Failed"><span class="dot" aria-hidden="true"></span>Failed</span></td>
          <td class="total">$312.00</td>
        </tr>
        <tr data-status="paid">
          <th scope="row">1039</th><td>Dune Travel</td><td class="nowrap">Mar 1</td>
          <td><span class="badge" data-component="badge" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid"><span class="dot" aria-hidden="true"></span>Paid</span></td>
          <td class="total">$1,090.00</td>
        </tr>
        <tr data-status="refunded">
          <th scope="row">1038</th><td>Elm Hardware</td><td class="nowrap">Feb 28</td>
          <td><span class="badge" data-component="badge" data-prop-style="inline" data-prop-tone="neutral" data-prop-label="Refunded"><span class="dot" aria-hidden="true"></span>Refunded</span></td>
          <td class="total">$45.25</td>
        </tr>
        <tr data-status="paid">
          <th scope="row">1037</th><td>Fern Grocery</td><td class="nowrap">Feb 27</td>
          <td><span class="badge" data-component="badge" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid"><span class="dot" aria-hidden="true"></span>Paid</span></td>
          <td class="total">$18.75</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="empty" id="empty" hidden>
    <h2>No orders match</h2>
    <button type="button" class="button" id="reset" aria-label="Clear filters and search" data-component="button" data-prop-label="Clear filters" data-prop-aria-label="Clear filters and search">Clear filters</button>
  </div>

  <p class="visually-hidden" role="status" id="announcer"></p>
</main>

<script>
(function () {
  var input = document.getElementById('order-search');
  var clearButton = document.getElementById('search-clear');
  var segments = Array.prototype.slice.call(document.querySelectorAll('.segment'));
  var results = document.getElementById('results');
  var empty = document.getElementById('empty');
  var announcer = document.getElementById('announcer');
  var rows = Array.prototype.map.call(results.querySelectorAll('tbody tr'), function (row) {
    return {
      element: row,
      status: row.getAttribute('data-status'),
      number: row.cells[0].textContent.trim().toLowerCase(),
      customer: row.cells[1].textContent.trim().toLowerCase()
    };
  });
  var status = 'all';
  var timer;

  function announce(prefix, count) {
    var message = count === 0 ? 'No orders match' : count + (count === 1 ? ' order shown' : ' orders shown');
    clearTimeout(timer);
    announcer.textContent = '';
    timer = setTimeout(function () {
      announcer.textContent = prefix ? prefix + '. ' + message : message;
    }, 400);
  }

  function apply(prefix, silent) {
    var query = input.value.trim().toLowerCase();
    var numberQuery = query.replace(/^#/, '');
    var count = 0;

    rows.forEach(function (row) {
      var matchesText = query === '' ||
        row.customer.indexOf(query) !== -1 ||
        (numberQuery !== '' && row.number.indexOf(numberQuery) !== -1);
      var matches = matchesText && (status === 'all' || row.status === status);
      row.element.hidden = !matches;
      if (matches) count += 1;
    });

    results.hidden = count === 0;
    empty.hidden = count !== 0;
    clearButton.hidden = input.value === '';
    updateScrollRegion();
    if (!silent) announce(prefix, count);
  }

  function setStatus(value) {
    status = value;
    segments.forEach(function (segment) {
      segment.setAttribute('aria-pressed', String(segment.getAttribute('data-prop-value') === value));
    });
  }

  /* The table's container takes focus only when it has something to scroll. */
  function updateScrollRegion() {
    if (results.scrollWidth > results.clientWidth) {
      results.setAttribute('tabindex', '0');
      results.setAttribute('role', 'region');
      results.setAttribute('aria-labelledby', 'table-caption');
    } else {
      results.removeAttribute('tabindex');
      results.removeAttribute('role');
      results.removeAttribute('aria-labelledby');
    }
  }

  function clearSearch() {
    input.value = '';
    apply('Search cleared');
    input.focus();
  }

  input.addEventListener('input', function () { apply(); });
  input.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && input.value !== '') {
      event.preventDefault();
      clearSearch();
    }
  });
  clearButton.addEventListener('click', clearSearch);

  segments.forEach(function (segment) {
    segment.addEventListener('click', function () {
      setStatus(segment.getAttribute('data-prop-value'));
      apply();
    });
  });

  document.getElementById('reset').addEventListener('click', function () {
    input.value = '';
    setStatus('all');
    apply('Search and filter cleared');
    input.focus();
  });

  window.addEventListener('resize', updateScrollRegion);
  if (window.ResizeObserver) new ResizeObserver(updateScrollRegion).observe(results);

  /* Apply once, in case the browser restored a typed value. */
  apply('', true);
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Orders page

## What I built
- A table of your six orders.
- A search field that filters by order number or customer as you type. A leading `#` also works, and the clear button or Escape empties it.
- A status filter (All, Paid, Pending, Failed, Refunded) that combines with the search.
- An empty state, "No orders match", with one button, **Clear filters**. It clears both the search and the filter, then returns focus to the search field. Its accessible name is "Clear filters and search".

## Not as a Prism3 component
- **Table:** Prism3 has no table component, so this is a plain HTML table styled with Prism3 tokens.
- **Empty state:** there is no empty-state component either. It is a heading and a Prism3 button.

## Choices to know about
- **Status filter:** I used a segmented control rather than a dropdown, because Prism3 recommends it for up to five short options. On narrow screens the options wrap onto more lines, which its spec doesn't describe.
- **High contrast:** in both high-contrast themes, the track and the selected pill have the same color as the page. The selected option is then marked visually only by a slightly heavier label. This follows the component's token bindings, but it is subtle and worth a designer's review.
- **Narrow screens:** the table may scroll sideways inside its own area. The page itself is meant not to.

## What was checked
Prism3's consumption check on the token names found none invented and no raw palette tokens. All the color pairs I submitted passed in all four themes. It did not include the badge dots, whose text labels carry the status, or the hover and pressed washes composited over the track.

I had no browser, so neither the layout nor the script has been run.

## Ledger
**Used**
- Components: `search-field`, `field-label`, `icon`, `segmented-control`, `segmented-control-segment`, `badge` (inline), `button`.
- Token roles:
  - Color: `background.primary`, `foreground.*`, `text.primary`, `text.secondary`, `border.*`, `field.*`, `icon.primary`, `interactive.neutral.*`, `interactive.primary.*`, `inverse.foreground.tertiary`.
  - Type, space and shape: `type.title.*`, `type.body.*`, `type.label.*`, `space.*`, `size.md.height`, `radius.*`, `border-width.hairline`, `icon.size.xs`.
  - Focus and motion: `focus.ring.*`, `motion.preset.*`.
- The title letter spacing uses `core.font.letter-spacing-role.snug`, as the Prism3 CSS guidance describes.

**Composed**
- The toolbar, the table and the empty state.

**Invented**
- No tokens or components.
- Values with no token: the layout widths, the 24px clear-button target, the button's 80px minimum width (from its spec), the 0.98 press scale and the icon drawings. The search and clear icons are stand-ins for Prism3's own artwork.

**Unsure**
- **Rendering:** I haven't seen any theme at 390px, 1280px or 320px. I also haven't checked text spacing, 200% text, the keyboard path, hover or reduced motion. Opening the page in a browser would settle these.
- **Refunded:** I gave it the neutral badge tone. `info` is the other candidate.
- **Dates:** they are plain text, because your data gives no year.
=== END FILE ===