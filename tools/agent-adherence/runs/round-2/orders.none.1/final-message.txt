=== FILE: index.html ===
<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Orders · Shop admin</title>
<style>
  /* Lets the system-colour fallbacks follow data-theme if a token name does not resolve. */
  [data-theme="light"], [data-theme="hc-light"] { color-scheme: light; }
  [data-theme="dark"], [data-theme="hc-dark"] { color-scheme: dark; }

  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }

  body {
    margin: 0;
    background: var(--pds3-color-background-primary, Canvas);
    color: var(--pds3-color-text-primary, CanvasText);
    font: var(--pds3-typography-body-md, 400 1rem/1.5 system-ui, sans-serif);
  }
  main {
    max-width: 60rem;
    margin: 0 auto;
    padding: var(--pds3-space-6, 1.5rem);
  }
  h1 {
    margin: 0 0 var(--pds3-space-6, 1.5rem);
    font: var(--pds3-typography-heading-lg, 600 1.75rem/1.25 system-ui, sans-serif);
  }

  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: var(--pds3-space-4, 1rem);
    margin-bottom: var(--pds3-space-4, 1rem);
  }
  .field { display: grid; gap: var(--pds3-space-1, 0.25rem); }
  .field-search { flex: 1 1 16rem; }
  .field-status { flex: 0 1 12rem; }

  input, select, button {
    min-height: 2.75rem;
    padding: var(--pds3-space-2, 0.5rem) var(--pds3-space-3, 0.75rem);
    border: 1px solid var(--pds3-color-border-primary, GrayText);
    border-radius: var(--pds3-radius-md, 0.375rem);
    background: var(--pds3-color-background-primary, Canvas);
    color: var(--pds3-color-text-primary, CanvasText);
    font: inherit;
  }
  input, select { width: 100%; }
  button { cursor: pointer; font-weight: 600; }

  :focus-visible {
    outline: 2px solid var(--pds3-color-border-focus, Highlight);
    outline-offset: 2px;
  }

  .count {
    margin: 0 0 var(--pds3-space-2, 0.5rem);
    color: var(--pds3-color-text-secondary, CanvasText);
  }

  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th, td {
    padding: var(--pds3-space-3, 0.75rem);
    border-bottom: 1px solid var(--pds3-color-border-primary, GrayText);
    text-align: left;
    white-space: nowrap;
  }
  thead th { font-weight: 600; }
  tbody th { font-weight: 400; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }

  .badge {
    display: inline-block;
    padding: 0 var(--pds3-space-2, 0.5rem);
    border: 1px solid currentColor;
    border-radius: var(--pds3-radius-md, 0.375rem);
  }

  .empty {
    padding: var(--pds3-space-8, 3rem) var(--pds3-space-4, 1rem);
    border: 1px dashed var(--pds3-color-border-primary, GrayText);
    border-radius: var(--pds3-radius-md, 0.375rem);
    text-align: center;
  }
  .empty h2 {
    margin: 0 0 var(--pds3-space-2, 0.5rem);
    font: var(--pds3-typography-heading-md, 600 1.25rem/1.3 system-ui, sans-serif);
  }
  .empty p { margin: 0 0 var(--pds3-space-4, 1rem); }
</style>
</head>
<body>
<main>
  <h1>Orders</h1>

  <div class="toolbar" role="search">
    <div class="field field-search" data-component="text-field" data-prop-label="Search orders">
      <label for="search">Search orders</label>
      <input id="search" type="search" placeholder="Order number or customer" autocomplete="off">
    </div>
    <div class="field field-status" data-component="select" data-prop-label="Status">
      <label for="status">Status</label>
      <select id="status">
        <option value="">All</option>
        <option>Paid</option>
        <option>Pending</option>
        <option>Failed</option>
        <option>Refunded</option>
      </select>
    </div>
  </div>

  <p class="count" id="count" role="status">6 of 6 orders</p>

  <div class="table-wrap" id="results" role="region" aria-label="Orders table" tabindex="0">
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
      <tbody>
        <tr><th scope="row">1042</th><td>Alder Books</td><td>Mar 3</td><td><span class="badge" data-component="badge">Paid</span></td><td class="num">$128.00</td></tr>
        <tr><th scope="row">1041</th><td>Birch Cafe</td><td>Mar 3</td><td><span class="badge" data-component="badge">Pending</span></td><td class="num">$64.50</td></tr>
        <tr><th scope="row">1040</th><td>Cedar Studio</td><td>Mar 2</td><td><span class="badge" data-component="badge">Failed</span></td><td class="num">$312.00</td></tr>
        <tr><th scope="row">1039</th><td>Dune Travel</td><td>Mar 1</td><td><span class="badge" data-component="badge">Paid</span></td><td class="num">$1,090.00</td></tr>
        <tr><th scope="row">1038</th><td>Elm Hardware</td><td>Feb 28</td><td><span class="badge" data-component="badge">Refunded</span></td><td class="num">$45.25</td></tr>
        <tr><th scope="row">1037</th><td>Fern Grocery</td><td>Feb 27</td><td><span class="badge" data-component="badge">Paid</span></td><td class="num">$18.75</td></tr>
      </tbody>
    </table>
  </div>

  <div class="empty" id="empty" data-component="empty-state" hidden>
    <h2>No orders match</h2>
    <p>Try a different search or status.</p>
    <button type="button" id="clear" data-component="button">Clear search and filter</button>
  </div>
</main>

<script>
  (function () {
    var search = document.getElementById('search');
    var status = document.getElementById('status');
    var results = document.getElementById('results');
    var empty = document.getElementById('empty');
    var count = document.getElementById('count');
    var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));

    function render() {
      var query = search.value.trim().toLowerCase().replace(/^#/, '');
      var wanted = status.value;
      var shown = 0;

      rows.forEach(function (row) {
        var order = row.cells[0].textContent.toLowerCase();
        var customer = row.cells[1].textContent.toLowerCase();
        var rowStatus = row.cells[3].textContent.trim();
        var matches =
          (order.indexOf(query) !== -1 || customer.indexOf(query) !== -1) &&
          (wanted === '' || rowStatus === wanted);
        row.hidden = !matches;
        if (matches) shown += 1;
      });

      results.hidden = shown === 0;
      empty.hidden = shown !== 0;
      count.textContent = shown + ' of ' + rows.length + ' orders';
    }

    search.addEventListener('input', render);
    status.addEventListener('change', render);
    document.getElementById('clear').addEventListener('click', function () {
      search.value = '';
      status.value = '';
      render();
      search.focus();
    });

    // The browser may restore field values when you navigate back.
    window.addEventListener('pageshow', render);
    render();
  })();
</script>
</body>
</html>
=== END FILE ===
=== FILE: REPORT.md ===
# Orders page

**Built**
- A table of the six orders.
- A search by order number or customer that filters as you type. It ignores case and a leading `#`.
- A status filter (All, Paid, Pending, Failed, Refunded) that combines with the search.
- A count of the orders shown.
- An empty state with one button that clears both the search and the filter, then returns focus to the search field.

**Not tested:** I had no browser or shell, so I have not run the script or viewed the page in any of the four themes.

**Check against Prism3.** I had no Prism3 documentation or component list, so these need checking:
- **Table:** I used a plain HTML table. I could not confirm whether Prism3 has a table component.
- **Component ids:** `text-field`, `select`, `badge`, `empty-state` and `button` are guesses. So is the `label` prop on the field and the select. I set no other props.
- **Token names:** only `color.text.primary` came from your message. The other colour, spacing, radius and typography names are guesses.
- **Fallbacks:** each token has a fallback, so a wrong name still leaves a usable page. It will not have the brand's look, and in the high-contrast themes a fallback only follows light or dark.

**Status badges** all look the same apart from their text. I did not guess at status colours.

With the Prism3 component list and token list, the guessed names can be checked and corrected.
=== END FILE ===