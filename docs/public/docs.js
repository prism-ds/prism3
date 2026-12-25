// Every /docs page's behavior (#3176, #5983): the theme, the Menu drawer, "On this page", and a folder address with no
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

    // A table wider than its column scrolls inside itself, so it takes focus while it does, for the arrow keys.
    const reach = new ResizeObserver((seen) => { for (const { target } of seen) target.scrollWidth > target.clientWidth ? target.setAttribute('tabindex', '0') : target.removeAttribute('tabindex'); });
    for (const t of document.querySelectorAll('.tw')) reach.observe(t);

    // "On this page": the dot sits on the section last jumped to, the first until then.
    const tabs = [...document.querySelectorAll('.tabs a')];
    const mark = () => { const at = tabs.find((a) => a.hash === location.hash) || tabs[0]; for (const a of tabs) a === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); };
    if (tabs.length) { mark(); addEventListener('hashchange', mark); }
    // Choosing a section on a phone closes the list, so the section isn't pushed down by it.
    for (const a of document.querySelectorAll('.on-page a')) a.addEventListener('click', () => { a.closest('details').open = false; });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
