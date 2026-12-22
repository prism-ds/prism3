/**
 * THE PANEL DRAWS NO `⚠`, `✓` OR `✗` (#5827, owner decision 2026-12-22): a warning, a success or a failure is Studio's
 * drawn icon. `watchMarks` watches every page a browser suite opens on a built bundle, from boot, and calls `onMark` for
 * each of the characters that reaches the page as text, as a field's value or in a name a person is told (a label, a
 * tooltip). So every message any case posts is held, not only the ones section 5827 of `test-chrome.mjs` plants.
 *
 * EXPECTED is this file's own literals, never `MARKS` in `src/shell/dom.ts`, and the exceptions are listed here by hook,
 * each with its reason. Section 5827 draws each exception, so one nothing uses fails there.
 */
export const KEPT = {
  'report-text': 'Report a problem shows the exact text its Copy button copies, and copied text keeps the characters',
  'op-publish-text': 'the publish description is the exact text its Copy button copies into Figma',
};

const WATCH = (kept) => {
  const MARK = /[\u26a0\u2713\u2717]/;
  const NAMES = ['aria-label', 'aria-valuetext', 'aria-description', 'title', 'placeholder', 'alt'];
  const said = new Set();
  const tell = (el, how, text) => {
    // `KEPT`'s hooks, and the scripts and styles no one reads. The app is what is held, so a page without one is not.
    if (!el || el.closest('script, style, noscript') || kept.some((k) => el.closest(`[data-p3="${k}"]`)) || !document.getElementById('app')) return;
    const at = el.closest('[data-p3]')?.getAttribute('data-p3') ?? el.className ?? el.tagName;
    const line = `${how} in ${at}: ${JSON.stringify(text.trim().slice(0, 80))}`;
    if (!said.has(line)) { said.add(line); window.__p3Mark(line); }
  };
  const named = (el) => {
    for (const a of NAMES) { const v = el.getAttribute(a); if (v && MARK.test(v)) tell(el, a, v); }
    if (typeof el.value === 'string' && MARK.test(el.value)) tell(el, 'value', el.value);
  };
  const look = (n) => {
    if (n.nodeType === 3) { if (MARK.test(n.data)) tell(n.parentElement, 'text', n.data); return; }
    if (n.nodeType !== 1) return;
    named(n);
    for (const el of n.querySelectorAll('[aria-label], [aria-valuetext], [aria-description], [title], [placeholder], [alt], input, textarea')) named(el);
    if (!MARK.test(n.textContent)) return;
    const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (MARK.test(walk.currentNode.data)) tell(walk.currentNode.parentElement, 'text', walk.currentNode.data);
  };
  new MutationObserver((rs) => { for (const r of rs) { if (r.type === 'childList') r.addedNodes.forEach(look); else look(r.target); } })
    .observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: NAMES });
};

/** Watch every page of `ctx` (a context, or a page opened alone), before it loads. */
export const watchMarks = async (ctx, onMark) => {
  await ctx.exposeBinding('__p3Mark', ({ page }, line) => onMark(line, page));
  await ctx.addInitScript(WATCH, Object.keys(KEPT));
};
