// Every /docs page's behavior (#3176, #5983): the theme, the Menu drawer, "On this page", search, and a folder address with no
// trailing slash. Loaded in <head> without defer, so a pinned theme is set before the first paint. The colors are docs.css's.
(() => {
  'use strict';
  const root = document.documentElement;
  // Served as a folder without its trailing slash (Vercel answers /docs as well as /docs/), a page's relative links would
  // resolve one level up. The 404 page is served at any address and links by full path, so it stays where it is.
  if (/^\/docs(\/(components|guides|releases|reports))?$/.test(location.pathname)) { location.replace(location.pathname + '/' + location.search + location.hash); return; }
  root.classList.add('js');

  // The theme: Auto follows the system, Light and Dark pin one. The button steps through the three.
  const KEY = 'p3-docs-theme';
  const store = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v) { try { v === 'system' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch {} } };
  const apply = (t) => { if (t === 'light' || t === 'dark') root.dataset.theme = t; else delete root.dataset.theme; };
  apply(store.get());

  const wire = () => {
    const button = document.querySelector('[data-theme-next]'), name = document.querySelector('[data-theme-name]');
    const paint = () => { name.textContent = name.dataset[root.dataset.theme || 'system']; };
    button.addEventListener('click', () => { const next = { system: 'light', light: 'dark', dark: 'system' }[root.dataset.theme || 'system']; apply(next); store.set(next); paint(); });
    paint();

    // The Menu drawer, on a window under 1024. Open, the page behind it can't be reached; closed, focus goes back to Menu.
    const menu = document.querySelector('[data-menu="open"]'), rail = document.getElementById('rail');
    const behind = [document.querySelector('.top'), document.getElementById('main'), document.querySelector('.skip')];
    const isOpen = () => root.classList.contains('menu-open');
    const set = (open, refocus = true) => {
      if (open === isOpen()) return;
      root.classList.toggle('menu-open', open);
      menu.setAttribute('aria-expanded', String(open));
      for (const el of behind) el.inert = open;
      if (open) (rail.querySelector('ul a[aria-current]') || rail.querySelector('ul a')).focus(); else if (refocus) menu.focus();
    };
    menu.addEventListener('click', () => set(true));
    for (const b of document.querySelectorAll('[data-menu="close"]')) b.addEventListener('click', () => set(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) set(false, false); });

    // A table wider than its column, or a row of drawings wider than its box, scrolls inside itself, so it takes focus
    // while it does, for the arrow keys.
    const reach = new ResizeObserver((seen) => { for (const { target } of seen) target.scrollWidth > target.clientWidth ? target.setAttribute('tabindex', '0') : target.removeAttribute('tabindex'); });
    for (const t of document.querySelectorAll('.tw, .stage')) reach.observe(t);

    // "On this page": the dot sits on the section last jumped to, the first until then.
    const tabs = [...document.querySelectorAll('.tabs a')];
    const mark = () => { const at = tabs.find((a) => a.hash === location.hash) || tabs[0]; for (const a of tabs) a === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); };
    if (tabs.length) { mark(); addEventListener('hashchange', mark); }
    // Choosing a section on a phone closes the list, so the section isn't pushed down by it.
    for (const a of document.querySelectorAll('.on-page a')) a.addEventListener('click', () => { a.closest('details').open = false; });
    search();
  };

  // Search (Q-DS7). The index is one file, fetched the first time it opens. A result matches every word typed: in its name
  // first, then in a heading, which it lands on, then in its one line.
  const search = () => {
    const box = document.querySelector('dialog.search'), open = document.querySelector('[data-search="open"]');
    const input = box.querySelector('input'), say = box.querySelector('.search-say'), out = box.querySelector('.search-results');
    const LIMIT = 5;
    let index = null;
    const line = (href, name, note) => { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'); a.href = box.dataset.root + href; b.textContent = name; s.textContent = note; a.append(b, s); li.append(a); return li; };
    /** How well a name holds the words: 0 not at all, up to 4 for the name itself. */
    const rank = (name, words) => { const n = name.toLowerCase(), all = words.join(' '); return !words.every((w) => n.includes(w)) ? 0 : n === all ? 4 : n.startsWith(all) ? 3 : n.split(/[^a-z0-9]+/).some((p) => p.startsWith(words[0])) ? 2 : 1; };
    const pageHits = (list, words) => list.flatMap((e) => {
      const named = rank(e.t, words);
      if (named) return [[named + 2, e.p, e.t, e.s]];
      const at = (e.h || []).find(([, t]) => rank(t, words));
      if (at) return [[2, `${e.p}#${at[0]}`, e.t, at[1]]];
      return words.every((w) => `${e.t} ${e.s}`.toLowerCase().includes(w)) ? [[1, e.p, e.t, e.s]] : [];
    });
    const draw = () => {
      const typed = input.value.trim(), words = typed.toLowerCase().split(/\s+/).filter(Boolean);
      out.replaceChildren();
      if (!index) return;
      if (!words.length) { say.textContent = say.dataset.start; return; }
      const groups = [['components', pageHits(index.components, words)], ['pages', pageHits(index.pages, words)], ['tokens', index.tokens.flatMap(([n, v, p]) => { const r = rank(n, words); return r ? [[r, p, n, v]] : []; })]];
      // The group whose best result is nearest what was typed leads.
      groups.sort((a, b) => Math.max(0, ...b[1].map((h) => h[0])) - Math.max(0, ...a[1].map((h) => h[0])));
      let total = 0;
      for (const [name, hits] of groups) {
        if (!hits.length) continue;
        total += hits.length;
        const h = document.createElement('h2'), n = document.createElement('span'), ul = document.createElement('ul');
        h.textContent = out.dataset[name]; n.textContent = String(hits.length); h.append(n);
        const rows = hits.sort((a, b) => b[0] - a[0] || a[2].length - b[2].length).map(([, p, t, s]) => line(p, t, s));
        ul.append(...rows.slice(0, LIMIT));
        out.append(h, ul);
      }
      say.textContent = total ? `${total} ${total === 1 ? say.dataset.one : say.dataset.found}` : `${say.dataset.none} "${typed}". ${say.dataset.hint}`;
      out.parentElement.classList.toggle('found', total > 0);
    };
    const show = async () => {
      if (box.open || root.classList.contains('menu-open')) return;
      box.showModal(); input.select(); draw();
      if (index) return;
      say.textContent = say.dataset.loading;
      try { const r = await fetch(`${box.dataset.root}search.json`); if (!r.ok) throw 0; index = await r.json(); draw(); } catch { say.textContent = say.dataset.failed; }
    };
    open.addEventListener('click', show);
    box.querySelector('[data-search="close"]').addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('a')) box.close(); });
    input.addEventListener('input', draw);
    // In a search field the browser keeps the first Escape to empty it.
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); box.close(); } else if (e.key === 'Enter') { const first = out.querySelector('a'); if (first) { e.preventDefault(); first.click(); } } });
    document.addEventListener('keydown', (e) => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, textarea, select, [contenteditable]')) { e.preventDefault(); show(); } });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
