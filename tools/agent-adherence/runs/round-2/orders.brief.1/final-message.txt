=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Orders · Shop admin</title>
<style>
  /* Fallbacks in var() are for token names that may not match the brand stylesheet.
     color-scheme keeps the system-color fallbacks right in each theme. */
  :root, [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

  body, :where([data-theme]) {
    color: var(--pds3-color-text-primary, CanvasText);
    background-color: var(--pds3-color-background-primary, Canvas);
  }

  body {
    margin: 0;
    font: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif);
  }

  main {
    max-width: 60rem;
    margin: 0 auto;
    padding: 2rem 1rem;
  }

  h1 {
    margin: 0 0 1.5rem;
    font: var(--pds3-type-title-lg-max, 700 1.75rem/1.25 "DM Sans", system-ui, sans-serif);
  }

  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .field { display: flex; flex-direction: column; gap: 0.25rem; }
  .field-search { flex: 1 1 16rem; max-width: 24rem; }
  .field-status { flex: 0 1 12rem; min-width: 10rem; }

  label {
    font: var(--pds3-type-label-md-emphasis, 500 0.875rem/1.4 Inter, system-ui, sans-serif);
  }

  input, select {
    width: 100%;
    height: 2.75rem;
    padding: 0 0.75rem;
    font: var(--pds3-type-body-md-default, 400 1rem/1.5 Inter, system-ui, sans-serif);
    color: var(--pds3-color-text-primary, CanvasText);
    background-color: var(--pds3-color-background-primary, Canvas);
    border: 1px solid var(--pds3-color-border-tertiary, GrayText);
    border-radius: 0.5rem;
  }

  input::placeholder { color: var(--pds3-color-text-secondary, GrayText); opacity: 1; }

  :focus-visible {
    outline: 2px solid var(--pds3-color-border-focus, Highlight);
    outline-offset: 2px;
  }

  .count {
    margin: 0 0 0.5rem;
    color: var(--pds3-color-text-secondary, CanvasText);
    font: var(--pds3-type-body-sm-default, 400 0.875rem/1.5 Inter, system-ui, sans-serif);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .table-wrap {
    overflow-x: auto;
    border: 1px solid var(--pds3-color-border-primary, GrayText);
    border-radius: 0.5rem;
  }

  table { width: 100%; border-collapse: collapse; text-align: left; }

  th, td {
    padding: 0.75rem 1rem;
    white-space: nowrap;
    text-align: left;
    border-bottom: 1px solid var(--pds3-color-border-primary, GrayText);
  }

  thead th {
    background-color: var(--pds3-color-background-secondary, Canvas);
    font: var(--pds3-type-label-md-emphasis, 500 0.875rem/1.4 Inter, system-ui, sans-serif);
  }

  tbody th { font-weight: inherit; }
  tbody tr:last-child > * { border-bottom: 0; }

  .num { text-align: right; font-variant-numeric: tabular-nums; }

  /* Status is always written out; the dot color only supports the word. */
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.125rem 0.625rem;
    border: 1px solid var(--pds3-color-border-primary, GrayText);
    border-radius: 999px;
    font: var(--pds3-type-label-sm-emphasis, 500 0.8125rem/1.4 Inter, system-ui, sans-serif);
  }

  .badge::before {
    content: "";
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background-color: currentColor;
  }

  .badge[data-prop-tone="success"]::before { background-color: var(--pds3-color-foreground-success, currentColor); }
  .badge[data-prop-tone="warning"]::before { background-color: var(--pds3-color-foreground-warning, currentColor); }
  .badge[data-prop-tone="danger"]::before  { background-color: var(--pds3-color-foreground-danger, currentColor); }
  .badge[data-prop-tone="info"]::before    { background-color: var(--pds3-color-foreground-info, currentColor); }

  .empty {
    padding: 3rem 1rem;
    text-align: center;
    border: 1px solid var(--pds3-color-border-primary, GrayText);
    border-radius: 0.5rem;
  }

  .empty h2 {
    margin: 0 0 0.5rem;
    font: var(--pds3-type-title-sm-max, 700 1.25rem/1.3 "DM Sans", system-ui, sans-serif);
  }

  .empty p {
    margin: 0 0 1.25rem;
    color: var(--pds3-color-text-secondary, CanvasText);
  }

  button {
    min-height: 2.75rem;
    min-width: 4.8125rem;
    padding: 0 1rem;
    cursor: pointer;
    font: var(--pds3-type-label-md-emphasis, 500 0.875rem/1.4 Inter, system-ui, sans-serif);
    color: var(--pds3-color-text-primary, CanvasText);
    background-color: transparent;
    border: 1px solid var(--pds3-color-border-tertiary, GrayText);
    border-radius: 0.5rem;
  }

  button:hover  { background-color: color-mix(in srgb, currentColor 10%, transparent); }
  button:active { background-color: color-mix(in srgb, currentColor 20%, transparent); }
</style>
</head>
<body>
<main>
  <h1>Orders</h1>

  <div class="filters" role="search">
    <div class="field field-search" data-component="text-field" data-prop-label="Search orders">
      <label for="search">Search orders</label>
      <input id="search" type="search" placeholder="Order number or customer" autocomplete="off">
    </div>
    <div class="field field-status" data-component="select" data-prop-label="Status">
      <label for="status">Status</label>
      <select id="status" autocomplete="off">
        <option value="">All</option>
        <option value="Paid">Paid</option>
        <option value="Pending">Pending</option>
        <option value="Failed">Failed</option>
        <option value="Refunded">Refunded</option>
      </select>
    </div>
  </div>

  <p id="count" class="count" role="status">Showing 6 of 6 orders</p>

  <div id="results" class="table-wrap" role="region" aria-label="Orders table" tabindex="0">
    <table>
      <thead>
        <tr>
          <th scope="col">Order</th>
          <th scope="col">Customer</th>
          <th scope="col">Date</th>
          <th scope="col">Status</th>
          <th scope="col" class="num">Total</th>
        </tr>
      </thead>
      <tbody id="rows">
        <tr>
          <th scope="row">1042</th><td>Alder Books</td><td>Mar 3</td>
          <td><span class="badge" data-component="badge" data-prop-tone="success">Paid</span></td>
          <td class="num">$128.00</td>
        </tr>
        <tr>
          <th scope="row">1041</th><td>Birch Cafe</td><td>Mar 3</td>
          <td><span class="badge" data-component="badge" data-prop-tone="warning">Pending</span></td>
          <td class="num">$64.50</td>
        </tr>
        <tr>
          <th scope="row">1040</th><td>Cedar Studio</td><td>Mar 2</td>
          <td><span class="badge" data-component="badge" data-prop-tone="danger">Failed</span></td>
          <td class="num">$312.00</td>
        </tr>
        <tr>
          <th scope="row">1039</th><td>Dune Travel</td><td>Mar 1</td>
          <td><span class="badge" data-component="badge" data-prop-tone="success">Paid</span></td>
          <td class="num">$1,090.00</td>
        </tr>
        <tr>
          <th scope="row">1038</th><td>Elm Hardware</td><td>Feb 28</td>
          <td><span class="badge" data-component="badge" data-prop-tone="info">Refunded</span></td>
          <td class="num">$45.25</td>
        </tr>
        <tr>
          <th scope="row">1037</th><td>Fern Grocery</td><td>Feb 27</td>
          <td><span class="badge" data-component="badge" data-prop-tone="success">Paid</span></td>
          <td class="num">$18.75</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div id="empty" class="empty" data-component="empty-state" hidden>
    <h2>No orders match</h2>
    <p>Nothing fits this search and status filter.</p>
    <button type="button" id="clear" data-component="button" data-prop-variant="outline">Clear search and filter</button>
  </div>
</main>

<script>
  (function () {
    var search = document.getElementById("search");
    var status = document.getElementById("status");
    var count = document.getElementById("count");
    var results = document.getElementById("results");
    var empty = document.getElementById("empty");
    var rows = Array.prototype.slice.call(document.querySelectorAll("#rows tr"));

    function render() {
      var query = search.value.trim().toLowerCase();
      var numberQuery = query.replace(/^#/, "");
      var wanted = status.value;
      var shown = 0;

      rows.forEach(function (row) {
        var number = row.cells[0].textContent.trim();
        var customer = row.cells[1].textContent.trim().toLowerCase();
        var rowStatus = row.cells[3].textContent.trim();
        var matchesText = !query ||
          customer.indexOf(query) !== -1 ||
          (numberQuery !== "" && number.indexOf(numberQuery) !== -1);
        var matches = matchesText && (!wanted || rowStatus === wanted);

        row.hidden = !matches;
        if (matches) shown += 1;
      });

      results.hidden = shown === 0;
      empty.hidden = shown !== 0;

      // With no results, the empty state shows the message, so the count is for screen readers only.
      count.classList.toggle("visually-hidden", shown === 0);
      count.textContent = shown === 0
        ? "No orders match"
        : "Showing " + shown + " of " + rows.length + " orders";
    }

    search.addEventListener("input", render);
    status.addEventListener("change", render);

    document.getElementById("clear").addEventListener("click", function () {
      search.value = "";
      status.value = "";
      render();
      search.focus();
    });

    render();
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Orders page

## What I built
- A table of the six orders.
- A search field that filters by order number or customer as you type. It ignores case, and `#1042` works like `1042`.
- A status filter (All, Paid, Pending, Failed, Refunded) that combines with the search.
- An empty state with one button, "Clear search and filter". It resets both and returns focus to the search field.

I had no way to run code here, so **the script and the layout are untested**, including in all four themes.

## What to check
- **Table:** I was given no Prism3 component list, so I couldn't tell whether there is a table component. I used a plain HTML table.
- **Component markers:** `text-field`, `select`, `badge`, `button` and `empty-state`, and the props `label`, `tone` and `variant`, are my guesses. Check them against Prism3's real ids and prop names.
- **Token names:** apart from `color.text.primary`, which you gave, the `--pds3-*` names are inferred. Each has a fallback, so a wrong name won't show as an error. It will quietly use a generic color or font, so check them against the stylesheet.
- **Spacing, sizes and corner radius:** these are fixed values, not tokens, because I didn't have the token names.
- **Buttons and badges:** the clear button is a neutral outline button, not the brand blue. Each badge shows the status in words, with a colored dot.
=== END FILE ===