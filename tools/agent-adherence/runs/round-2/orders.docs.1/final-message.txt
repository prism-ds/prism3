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

  [data-theme] { color: var(--pds3-color-text-primary); background: var(--pds3-color-background-primary); }
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  body {
    margin: 0;
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    background: var(--pds3-color-background-primary);
  }

  main {
    max-width: var(--pds3-container-max);
    margin-inline: auto;
    padding: var(--pds3-space-400) var(--pds3-space-200);
  }

  h1 { margin: 0 0 var(--pds3-space-300); font: var(--pds3-type-title-lg-max); }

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

  .icon { flex: none; display: block; forced-color-adjust: auto; }
  .icon-xs { width: var(--pds3-icon-size-xs); height: var(--pds3-icon-size-xs); }

  /* Toolbar */
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--pds3-space-200) var(--pds3-space-300);
    margin-bottom: var(--pds3-space-200);
  }

  .field-label {
    display: block;
    margin: 0 0 var(--pds3-space-075);
    padding: 0;
    font: var(--pds3-type-label-md-emphasis);
    color: var(--pds3-color-text-primary);
  }

  /* Search field */
  .search { flex: 1 1 16rem; max-width: 24rem; min-width: 0; }

  .search-box {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--pds3-space-100);
    height: var(--pds3-size-md-height);
    padding-inline: var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .search-box:hover { border-color: var(--pds3-color-field-border-hover); }
  .search-box:has(input:focus-visible) {
    border-color: transparent;
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
  }
  .search-box > .icon { color: var(--pds3-color-icon-secondary); }

  /* The input keeps a 44px tap area even where the box is drawn shorter. */
  .search-box input {
    flex: 1;
    align-self: center;
    min-width: 0;
    height: var(--pds3-size-md-height);
    min-height: var(--pds3-size-md-min-height);
    margin-block: calc(-1 * var(--pds3-size-md-min-height));
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font: var(--pds3-type-body-md-default);
    color: var(--pds3-color-text-primary);
    caret-color: var(--pds3-color-field-caret);
    appearance: none;
  }
  .search-box input::placeholder { color: var(--pds3-color-field-placeholder); opacity: 1; }
  .search-box input::-webkit-search-cancel-button,
  .search-box input::-webkit-search-decoration { -webkit-appearance: none; display: none; }

  .clear {
    display: grid;
    place-items: center;
    flex: none;
    width: var(--pds3-core-dimension-28);
    height: var(--pds3-core-dimension-28);
    margin-inline-end: calc(-1 * var(--pds3-space-050));
    padding: 0;
    border: 0;
    border-radius: var(--pds3-radius-round);
    background: transparent;
    color: var(--pds3-color-interactive-neutral-icon-rest);
    cursor: pointer;
  }
  .clear:hover { color: var(--pds3-color-interactive-neutral-icon-hover); background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .clear:active { color: var(--pds3-color-interactive-neutral-icon-pressed); background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); }
  .clear:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: 0;
  }

  /* Segmented control */
  .status-filter { margin: 0; padding: 0; border: 0; min-width: 0; max-width: 100%; }

  .segments {
    display: flex;
    flex-wrap: wrap;
    gap: var(--pds3-space-050);
    min-height: var(--pds3-size-md-height);
    padding: var(--pds3-space-050);
    background: var(--pds3-color-track-fill);
    border-radius: var(--pds3-radius-md);
  }

  .segment { position: relative; display: flex; flex: 1 0 auto; }
  .segment input {
    position: absolute;
    top: 50%;
    left: 0;
    width: 100%;
    height: 100%;
    min-height: var(--pds3-size-md-min-height);
    margin: 0;
    transform: translateY(-50%);
    opacity: 0;
    cursor: pointer;
  }
  .segment span {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    padding-inline: var(--pds3-space-150);
    min-height: var(--pds3-core-dimension-28);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-sm);
    font: var(--pds3-type-label-md-default);
    color: var(--pds3-color-text-primary);
    transition: background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing);
  }
  .segment input:hover + span { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); }
  .segment input:checked + span {
    background: var(--pds3-color-foreground-primary);
    border-color: var(--pds3-color-border-secondary);
    font: var(--pds3-type-label-md-emphasis);
  }
  .segment input:focus-visible + span {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Table */
  .count {
    margin: 0 0 var(--pds3-space-100);
    font: var(--pds3-type-body-sm-default);
    color: var(--pds3-color-text-secondary);
  }

  .table-wrap {
    overflow-x: auto;
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary);
    border-radius: var(--pds3-radius-lg);
    background: var(--pds3-color-foreground-primary);
  }
  .table-wrap:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  table { width: 100%; border-collapse: collapse; }
  th, td {
    padding: var(--pds3-space-150) var(--pds3-space-200);
    text-align: start;
    white-space: nowrap;
  }
  thead th {
    font: var(--pds3-type-label-sm-emphasis);
    color: var(--pds3-color-text-secondary);
    border-bottom: var(--pds3-border-width-hairline) solid var(--pds3-color-border-secondary);
  }
  tbody th, tbody td {
    font: var(--pds3-type-body-sm-default);
    font-variant-numeric: tabular-nums;
  }
  tbody tr + tr > * { border-top: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary); }
  .total { text-align: end; }

  /* Badge, inline style */
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--pds3-space-075);
    font: var(--pds3-type-label-sm-default);
    color: var(--pds3-color-text-primary);
    overflow-wrap: anywhere;
  }
  .badge::before {
    content: "";
    flex: none;
    width: var(--pds3-core-dimension-8);
    height: var(--pds3-core-dimension-8);
    border-radius: var(--pds3-radius-round);
    background: var(--dot);
    outline: 1px solid transparent;
    outline-offset: -1px;
  }
  .badge[data-prop-tone="success"] { --dot: var(--pds3-color-foreground-success); }
  .badge[data-prop-tone="warning"] { --dot: var(--pds3-color-foreground-warning); }
  .badge[data-prop-tone="danger"] { --dot: var(--pds3-color-foreground-danger); }
  .badge[data-prop-tone="neutral"] { --dot: var(--pds3-color-inverse-foreground-tertiary); }

  /* Empty state */
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--pds3-space-100);
    padding: var(--pds3-space-600) var(--pds3-space-200);
    text-align: center;
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-border-tertiary);
    border-radius: var(--pds3-radius-lg);
    background: var(--pds3-color-foreground-primary);
  }
  .empty h2 { margin: 0; font: var(--pds3-type-title-xs-max); }
  .empty p { margin: 0 0 var(--pds3-space-100); color: var(--pds3-color-text-secondary); }

  /* Button, outline */
  .button {
    min-height: var(--pds3-size-md-height);
    min-width: calc(var(--pds3-size-md-height) * 2.25);
    min-width: round(up, calc(var(--pds3-size-md-height) * 2.25), 8px);
    position: relative;
    padding: var(--pds3-space-050) var(--pds3-space-200);
    font: var(--pds3-type-label-md-emphasis);
    color: var(--pds3-color-interactive-primary-text-rest);
    background: transparent;
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-interactive-primary-border-rest);
    border-radius: var(--pds3-radius-md);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-press-duration) var(--pds3-motion-preset-press-easing);
  }
  .button::before {
    content: "";
    position: absolute;
    inset-inline: 0;
    top: 50%;
    height: 100%;
    min-height: var(--pds3-size-md-min-height);
    transform: translateY(-50%);
  }
  .button:hover {
    color: var(--pds3-color-interactive-primary-text-hover);
    border-color: var(--pds3-color-interactive-primary-border-hover);
    background: var(--pds3-color-interactive-primary-subtle-fill-hover);
  }
  .button:active {
    color: var(--pds3-color-interactive-primary-text-pressed);
    border-color: var(--pds3-color-interactive-primary-border-pressed);
    background: var(--pds3-color-interactive-primary-subtle-fill-pressed);
    transform: scale(0.98);
  }
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  @media (prefers-reduced-motion: reduce) {
    .search-box { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .segment span, .button { transition-duration: var(--pds3-motion-preset-state-duration-reduced); }
    .button:active { transform: none; }
  }

  @media (forced-colors: active) {
    .segment input:checked + span { outline: 2px solid Highlight; outline-offset: -2px; }
    .segment input:focus-visible + span { outline: 2px solid CanvasText; outline-offset: 2px; }
  }
</style>
</head>
<body>
<main>
  <h1>Orders</h1>

  <div class="toolbar">
    <search class="search"
      data-component="search-field"
      data-prop-label="Search orders"
      data-prop-hideLabel="false"
      data-prop-placeholder="1042 or Alder Books"
      data-prop-size="medium"
      data-prop-autoComplete="off"
      data-prop-id="order-search"
      data-prop-name="q">
      <label class="field-label" for="order-search" data-component="field-label">Search orders</label>
      <div class="search-box">
        <svg class="icon icon-xs" data-component="icon" data-prop-name="search" data-prop-size="x-small" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true" focusable="false">
          <circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/>
        </svg>
        <input type="search" id="order-search" name="q" placeholder="1042 or Alder Books" autocomplete="off">
        <button type="button" class="clear" id="clear-search" aria-label="Clear search" aria-controls="order-search" hidden>
          <svg class="icon icon-xs" data-component="icon" data-prop-name="clear" data-prop-size="x-small" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true" focusable="false">
            <path d="m5.5 5.5 9 9m0-9-9 9"/>
          </svg>
        </button>
      </div>
    </search>

    <fieldset class="status-filter">
      <legend class="field-label">Status</legend>
      <div class="segments" data-component="segmented-control">
        <label class="segment" data-component="segmented-control-segment"><input type="radio" name="status" value="All" autocomplete="off" checked><span>All</span></label>
        <label class="segment" data-component="segmented-control-segment"><input type="radio" name="status" value="Paid" autocomplete="off"><span>Paid</span></label>
        <label class="segment" data-component="segmented-control-segment"><input type="radio" name="status" value="Pending" autocomplete="off"><span>Pending</span></label>
        <label class="segment" data-component="segmented-control-segment"><input type="radio" name="status" value="Failed" autocomplete="off"><span>Failed</span></label>
        <label class="segment" data-component="segmented-control-segment"><input type="radio" name="status" value="Refunded" autocomplete="off"><span>Refunded</span></label>
      </div>
    </fieldset>
  </div>

  <p class="count" id="count">6 of 6 orders</p>

  <div class="table-wrap" id="results" role="region" aria-label="Orders table" tabindex="0">
    <table>
      <caption class="visually-hidden">Orders</caption>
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
        <tr data-order="1042" data-customer="Alder Books" data-status="Paid">
          <th scope="row">1042</th><td>Alder Books</td><td>Mar 3</td>
          <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid">Paid</span></td>
          <td class="total">$128.00</td>
        </tr>
        <tr data-order="1041" data-customer="Birch Cafe" data-status="Pending">
          <th scope="row">1041</th><td>Birch Cafe</td><td>Mar 3</td>
          <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="warning" data-prop-label="Pending">Pending</span></td>
          <td class="total">$64.50</td>
        </tr>
        <tr data-order="1040" data-customer="Cedar Studio" data-status="Failed">
          <th scope="row">1040</th><td>Cedar Studio</td><td>Mar 2</td>
          <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="danger" data-prop-label="Failed">Failed</span></td>
          <td class="total">$312.00</td>
        </tr>
        <tr data-order="1039" data-customer="Dune Travel" data-status="Paid">
          <th scope="row">1039</th><td>Dune Travel</td><td>Mar 1</td>
          <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid">Paid</span></td>
          <td class="total">$1,090.00</td>
        </tr>
        <tr data-order="1038" data-customer="Elm Hardware" data-status="Refunded">
          <th scope="row">1038</th><td>Elm Hardware</td><td>Feb 28</td>
          <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="neutral" data-prop-label="Refunded">Refunded</span></td>
          <td class="total">$45.25</td>
        </tr>
        <tr data-order="1037" data-customer="Fern Grocery" data-status="Paid">
          <th scope="row">1037</th><td>Fern Grocery</td><td>Feb 27</td>
          <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid">Paid</span></td>
          <td class="total">$18.75</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="empty" id="empty" hidden>
    <h2>No matching orders</h2>
    <p>No order matches this search and status.</p>
    <button type="button" class="button" id="reset" data-component="button" data-prop-label="Clear filters" data-prop-appearance="outline">Clear filters</button>
  </div>

  <div class="visually-hidden" id="announcer" aria-live="polite" aria-atomic="true"></div>
</main>

<script>
(function () {
  var search = document.getElementById("order-search");
  var clearButton = document.getElementById("clear-search");
  var radios = document.querySelectorAll('input[name="status"]');
  var rows = document.querySelectorAll("tbody tr");
  var results = document.getElementById("results");
  var empty = document.getElementById("empty");
  var count = document.getElementById("count");
  var announcer = document.getElementById("announcer");
  var timer;

  function selectedStatus() {
    return document.querySelector('input[name="status"]:checked').value;
  }

  function announce(message) {
    clearTimeout(timer);
    announcer.textContent = "";
    timer = setTimeout(function () { announcer.textContent = message; }, 300);
  }

  function update() {
    var query = search.value.trim().toLowerCase();
    var status = selectedStatus();
    var shown = 0;

    rows.forEach(function (row) {
      var matchesQuery =
        row.dataset.order.indexOf(query) !== -1 ||
        row.dataset.customer.toLowerCase().indexOf(query) !== -1;
      var matchesStatus = status === "All" || row.dataset.status === status;
      row.hidden = !(matchesQuery && matchesStatus);
      if (!row.hidden) shown += 1;
    });

    clearButton.hidden = search.value === "";
    results.hidden = shown === 0;
    empty.hidden = shown !== 0;
    count.hidden = shown === 0;
    count.textContent = shown + " of " + rows.length + " orders";
    return shown === 0 ? "No matching orders" : count.textContent;
  }

  function clearSearch() {
    search.value = "";
    var summary = update();
    search.focus();
    announce("Search cleared. " + summary);
  }

  search.addEventListener("input", function () { announce(update()); });

  search.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && search.value !== "") {
      event.preventDefault();
      clearSearch();
    }
  });

  clearButton.addEventListener("click", clearSearch);

  radios.forEach(function (radio) {
    radio.addEventListener("change", function () { announce(update()); });
  });

  document.getElementById("reset").addEventListener("click", function () {
    radios[0].checked = true;
    clearSearch();
  });

  update();
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Orders page

**Built:** a table of the six orders, with a search over order number and customer that filters as you type, a status filter that combines with it, and a result count. When nothing matches, an empty state shows one "Clear filters" button that resets both.

**Not tested:** I had no browser, so neither the script nor the layout in the four themes has been run or looked at.

**Differences from a straight Prism3 build**
- **Table:** Prism3 has no table component, so this is a plain HTML table.
- **Empty state:** there is no component for this either. It is plain HTML with a Prism3 button.
- **Status filter:** I used a segmented control, not a dropdown, because Prism3's Select guidance advises against a select for seven or fewer options. I only had one-line summaries of the segmented control and its segment, so their styling and behavior (native radio buttons) are my own, and they carry no `data-prop-*` attributes. `field-label` has none for the same reason.
- **Icons:** the search and clear glyphs are stand-ins I drew, since the Prism3 icon artwork wasn't available.
- **Component styling:** radii, spacing and some color choices are my reading of the tokens. Compare them with the real components.

The order data is written into the page. Connecting it to your shop's data is still to do.
=== END FILE ===