=== FILE: index.html ===
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Orders · Shop admin</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  html, body, [data-theme] {
    background: var(--pds3-color-background-primary);
    color: var(--pds3-color-text-primary);
  }
  body { margin: 0; font: var(--pds3-type-body-md-default); }

  main {
    max-inline-size: var(--pds3-container-max);
    margin-inline: auto;
    padding: var(--pds3-space-400) var(--pds3-space-200);
    display: flex;
    flex-direction: column;
    gap: var(--pds3-space-300);
  }
  h1 { margin: 0; font: var(--pds3-type-title-lg-max); }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  svg {
    flex: none;
    inline-size: var(--pds3-icon-size-xs);
    block-size: var(--pds3-icon-size-xs);
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    forced-color-adjust: auto;
  }

  /* Filters */
  .filters { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--pds3-space-200); }
  .field { display: flex; flex-direction: column; gap: var(--pds3-space-100); min-inline-size: 0; }
  .field.search { flex: 1 1 16rem; max-inline-size: 28rem; }
  .field.status { flex: 1 1 10rem; max-inline-size: 14rem; }
  .field label { font: var(--pds3-type-body-sm-default); color: var(--pds3-color-text-primary); }

  .box {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--pds3-space-100);
    min-block-size: var(--pds3-size-md-height);
    padding-inline: var(--pds3-space-150);
    background: var(--pds3-color-field-fill);
    border: var(--pds3-border-width-hairline) solid var(--pds3-color-field-border-rest);
    border-radius: var(--pds3-radius-md);
    color: var(--pds3-color-icon-secondary);
    transition: border-color var(--pds3-motion-duration-fast) var(--pds3-motion-easing-role-default);
  }
  .box:hover { border-color: var(--pds3-color-field-border-hover); }
  .box:has(input:focus-visible),
  .box:has(select:focus-visible) {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: calc(-1 * var(--pds3-focus-ring-width));
    border-color: transparent;
  }

  .box input, .box select {
    flex: 1;
    min-inline-size: 0;
    inline-size: 100%;
    /* keeps a 44px tap area where the drawn box is shorter */
    min-block-size: var(--pds3-size-md-min-height);
    margin-block: min(0px, (var(--pds3-size-md-height) - var(--pds3-size-md-min-height)) / 2);
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--pds3-color-text-primary);
    font: var(--pds3-type-body-md-default);
  }
  .box input { caret-color: var(--pds3-color-field-caret); text-overflow: ellipsis; }
  .box input::placeholder { color: var(--pds3-color-field-placeholder); opacity: 1; }
  .box input::-webkit-search-cancel-button,
  .box input::-webkit-search-decoration { -webkit-appearance: none; appearance: none; }

  .box select { appearance: none; -webkit-appearance: none; padding-inline-end: calc(var(--pds3-icon-size-xs) + var(--pds3-space-100)); cursor: pointer; }
  .box select option { background: var(--pds3-color-field-fill); color: var(--pds3-color-text-primary); }
  .box.select svg { position: absolute; inset-inline-end: var(--pds3-space-150); pointer-events: none; }

  .clear {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: 24px;
    block-size: 24px;
    padding: 0;
    border: 0;
    border-radius: var(--pds3-radius-round);
    background: transparent;
    color: var(--pds3-color-interactive-neutral-icon-rest);
    cursor: pointer;
  }
  .clear:hover { background: var(--pds3-color-interactive-neutral-subtle-fill-hover); color: var(--pds3-color-interactive-neutral-icon-hover); }
  .clear:active { background: var(--pds3-color-interactive-neutral-subtle-fill-pressed); color: var(--pds3-color-interactive-neutral-icon-pressed); }

  .clear:focus-visible,
  .table-wrap:focus-visible,
  .button:focus-visible {
    outline: var(--pds3-focus-ring-width) solid var(--pds3-color-border-focus);
    outline-offset: var(--pds3-focus-ring-offset);
  }

  /* Table (plain HTML: Prism3 has no table component) */
  .table-wrap { overflow-x: auto; }
  table { inline-size: 100%; border-collapse: collapse; }
  th, td {
    padding: var(--pds3-space-150);
    text-align: start;
    border-block-end: var(--pds3-border-width-hairline) solid var(--pds3-color-border-secondary);
  }
  thead th { font: var(--pds3-type-label-sm-emphasis); color: var(--pds3-color-text-secondary); white-space: nowrap; }
  tbody th, td { font: var(--pds3-type-body-sm-default); }
  .nowrap { white-space: nowrap; }
  .number { text-align: end; white-space: nowrap; font-variant-numeric: tabular-nums; }

  /* Status badge, inline style */
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--pds3-space-075);
    font: var(--pds3-type-caption-lg-default);
    color: var(--pds3-color-text-primary);
    white-space: nowrap;
  }
  .badge::before {
    content: "";
    inline-size: var(--pds3-space-100);
    block-size: var(--pds3-space-100);
    border-radius: var(--pds3-radius-round);
    background: var(--dot);
    outline: 1px solid transparent;
    outline-offset: -1px;
  }
  .badge[data-prop-tone="success"] { --dot: var(--pds3-color-foreground-success); }
  .badge[data-prop-tone="warning"] { --dot: var(--pds3-color-foreground-warning); }
  .badge[data-prop-tone="danger"]  { --dot: var(--pds3-color-foreground-danger); }
  .badge[data-prop-tone="neutral"] { --dot: var(--pds3-color-inverse-foreground-tertiary); }

  /* Empty state */
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--pds3-space-200);
    padding: var(--pds3-space-800) var(--pds3-space-200);
    text-align: center;
  }
  .empty h2 { margin: 0; font: var(--pds3-type-title-sm-max); }
  .empty p { margin: 0; font: var(--pds3-type-body-md-default); color: var(--pds3-color-text-secondary); }

  .button {
    position: relative;
    min-block-size: var(--pds3-size-md-height);
    min-inline-size: round(up, calc(var(--pds3-size-md-height) * 2.25), 8px);
    padding-inline: var(--pds3-space-200);
    border: var(--pds3-border-width-hairline) solid transparent;
    border-radius: var(--pds3-radius-md);
    background: var(--pds3-color-interactive-primary-fill-rest);
    color: var(--pds3-color-interactive-primary-on-fill);
    font: var(--pds3-type-label-md-emphasis);
    cursor: pointer;
    transition:
      background-color var(--pds3-motion-preset-state-duration) var(--pds3-motion-preset-state-easing),
      transform var(--pds3-motion-preset-press-duration) var(--pds3-motion-preset-press-easing);
  }
  .button::before {
    content: "";
    position: absolute;
    inset: min(0px, (100% - var(--pds3-size-md-min-height)) / 2) 0;
  }
  .button:hover { background: var(--pds3-color-interactive-primary-fill-hover); }
  .button:active { background: var(--pds3-color-interactive-primary-fill-pressed); transform: scale(0.98); }

  @media (prefers-reduced-motion: reduce) {
    .box { transition-duration: var(--pds3-motion-duration-reduced-fast); }
    .button { transition: background-color var(--pds3-motion-preset-state-duration-reduced) var(--pds3-motion-preset-state-easing); }
    .button:active { transform: none; }
  }
</style>
</head>
<body>
<main>
  <h1>Orders</h1>

  <div class="filters" role="search" aria-label="Orders">
    <div class="field search" data-component="search-field" data-prop-label="Search orders" data-prop-hideLabel="false" data-prop-size="medium" data-prop-placeholder="Alder or 1042" data-prop-autoComplete="off">
      <label for="order-search" data-component="field-label">Search orders</label>
      <div class="box">
        <svg viewBox="0 0 24 24" aria-hidden="true" data-component="icon" data-prop-name="search" data-prop-size="x-small"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
        <input id="order-search" type="search" placeholder="Alder or 1042" autocomplete="off" spellcheck="false" aria-controls="orders-results">
        <button class="clear" id="clear-search" type="button" aria-label="Clear search" aria-controls="order-search" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true" data-component="icon" data-prop-name="clear" data-prop-size="x-small"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></svg>
        </button>
      </div>
    </div>

    <div class="field status" data-component="select" data-prop-label="Status" data-prop-size="medium" data-prop-defaultValue="All">
      <label for="order-status" data-component="field-label">Status</label>
      <div class="box select">
        <select id="order-status" autocomplete="off" aria-controls="orders-results">
          <option value="all">All</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
          <option value="Refunded">Refunded</option>
        </select>
        <svg viewBox="0 0 24 24" aria-hidden="true" data-component="icon" data-prop-name="chevron-down" data-prop-size="x-small"><path d="m6 9 6 6 6-6"/></svg>
      </div>
    </div>
  </div>

  <div id="orders-results">
    <div class="table-wrap" id="table-wrap">
      <table>
        <caption class="visually-hidden">Orders</caption>
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Customer</th>
            <th scope="col">Date</th>
            <th scope="col">Status</th>
            <th scope="col" class="number">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr data-order="1042" data-customer="Alder Books" data-status="Paid">
            <th scope="row">1042</th><td>Alder Books</td><td class="nowrap">Mar 3</td>
            <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid">Paid</span></td>
            <td class="number">$128.00</td>
          </tr>
          <tr data-order="1041" data-customer="Birch Cafe" data-status="Pending">
            <th scope="row">1041</th><td>Birch Cafe</td><td class="nowrap">Mar 3</td>
            <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="warning" data-prop-label="Pending">Pending</span></td>
            <td class="number">$64.50</td>
          </tr>
          <tr data-order="1040" data-customer="Cedar Studio" data-status="Failed">
            <th scope="row">1040</th><td>Cedar Studio</td><td class="nowrap">Mar 2</td>
            <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="danger" data-prop-label="Failed">Failed</span></td>
            <td class="number">$312.00</td>
          </tr>
          <tr data-order="1039" data-customer="Dune Travel" data-status="Paid">
            <th scope="row">1039</th><td>Dune Travel</td><td class="nowrap">Mar 1</td>
            <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid">Paid</span></td>
            <td class="number">$1,090.00</td>
          </tr>
          <tr data-order="1038" data-customer="Elm Hardware" data-status="Refunded">
            <th scope="row">1038</th><td>Elm Hardware</td><td class="nowrap">Feb 28</td>
            <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="neutral" data-prop-label="Refunded">Refunded</span></td>
            <td class="number">$45.25</td>
          </tr>
          <tr data-order="1037" data-customer="Fern Grocery" data-status="Paid">
            <th scope="row">1037</th><td>Fern Grocery</td><td class="nowrap">Feb 27</td>
            <td><span class="badge" data-component="badge" data-prop-type="status" data-prop-style="inline" data-prop-tone="success" data-prop-label="Paid">Paid</span></td>
            <td class="number">$18.75</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="empty" id="empty" hidden>
      <h2>No orders match</h2>
      <p>Try a different search or status.</p>
      <button class="button" id="reset" type="button" data-component="button" data-prop-label="Show all orders" data-prop-appearance="filled" data-prop-size="medium">Show all orders</button>
    </div>
  </div>

  <div class="visually-hidden" id="announcer" role="status"></div>
</main>

<script>
(function () {
  var search = document.getElementById("order-search");
  var status = document.getElementById("order-status");
  var clear = document.getElementById("clear-search");
  var reset = document.getElementById("reset");
  var wrap = document.getElementById("table-wrap");
  var empty = document.getElementById("empty");
  var announcer = document.getElementById("announcer");
  var rows = Array.prototype.slice.call(document.querySelectorAll("tbody tr"));
  var timer;

  function announce(message) {
    clearTimeout(timer);
    timer = setTimeout(function () { announcer.textContent = message; }, 400);
  }

  function filter() {
    var query = search.value.trim().toLowerCase();
    var orderQuery = query.replace(/^#/, "");
    var count = 0;

    rows.forEach(function (row) {
      var matchesQuery = !query ||
        row.dataset.customer.toLowerCase().indexOf(query) !== -1 ||
        row.dataset.order.indexOf(orderQuery) !== -1;
      var matchesStatus = status.value === "all" || row.dataset.status === status.value;
      row.hidden = !(matchesQuery && matchesStatus);
      if (!row.hidden) count += 1;
    });

    wrap.hidden = count === 0;
    empty.hidden = count !== 0;
    clear.hidden = search.value === "";
    updateScrollFocus();
    return count;
  }

  function summary(count) {
    if (count === 0) return "No orders match";
    return count + (count === 1 ? " order shown" : " orders shown");
  }

  function update() {
    announce(summary(filter()));
  }

  function clearSearch() {
    search.value = "";
    var count = filter();
    search.focus();
    announce("Search cleared. " + summary(count));
  }

  /* The table takes a Tab stop only while it scrolls sideways. */
  function updateScrollFocus() {
    if (wrap.scrollWidth > wrap.clientWidth) {
      wrap.setAttribute("tabindex", "0");
      wrap.setAttribute("role", "region");
      wrap.setAttribute("aria-label", "Orders table");
    } else {
      wrap.removeAttribute("tabindex");
      wrap.removeAttribute("role");
      wrap.removeAttribute("aria-label");
    }
  }

  search.addEventListener("input", update);
  search.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && search.value !== "") {
      event.preventDefault();
      clearSearch();
    }
  });
  status.addEventListener("change", update);
  clear.addEventListener("click", clearSearch);
  reset.addEventListener("click", function () {
    search.value = "";
    status.value = "all";
    var count = filter();
    search.focus();
    announce("Search and filter cleared. " + summary(count));
  });
  window.addEventListener("resize", updateScrollFocus);

  filter();
})();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Orders page

**Built**
- A table of the six orders.
- A search that filters by order number or customer as you type. It ignores case and accepts a leading `#`.
- A status filter (All, Paid, Pending, Failed, Refunded) that combines with the search.
- An empty state with one button, "Show all orders", which clears both and returns focus to the search field.

**Table:** Prism3 has no table component, so this is a plain HTML table styled with Prism3 tokens. On narrow screens it can scroll sideways inside its own area.

**Not checked:** I had no tools, so I haven't run or rendered the page, run the token check or measured contrast.

## Ledger

**Used**
- Components: `search-field`, `select`, `field-label`, `badge` (inline status), `button` (filled), `icon`.
- Tokens: `color.background.*`, `color.text.*`, `color.field.*`, `color.border.*`, `color.icon.*`, `color.interactive.primary.*`, `color.interactive.neutral.*`, the status `color.foreground.*` roles and `color.inverse.foreground.tertiary`.
- Also: the `type.*`, `space.*`, `radius.*`, `size.*`, `icon.size.*`, `border-width.*`, `focus.ring.*`, `motion.*` and `container.max` tokens.

**Composed**
- The filter row.
- The empty state: a heading, a line of text and a `button`.

**Invented**
- The plain HTML table, as described above.
- The icon drawings are my own stand-ins for Prism3's `search`, `clear` and `chevron-down` glyphs.
- A few values have no token I could use: the field widths, the 24px clear-button target, the 8px width rounding on the button and the hidden-text and outline 1px values.

**Unsure**
- **Component styling:** I didn't have the component contracts for field radius, label style or badge type. I used `radius.md`, `type.body.sm.default` and `type.caption.lg.default`.
- **Refunded:** I gave it the neutral tone. `info` would also work if refunds should stand out.
- **Letter spacing:** none is applied, because I didn't know which role each type style uses.
- **Views to check:** all four themes, widths of 320, 390 and 1280px, 200% text and increased text spacing.
- **Behavior to check:** keyboard order, focus rings, hover states, reduced motion and screen reader announcements.
=== END FILE ===