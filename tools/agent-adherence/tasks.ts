/**
 * THE TASKS (#6288, from #5162): eight jobs somebody would give an agent, each with intent checks and one decoy.
 *
 * TYPED BY HAND, BEFORE THE ROUND THEY SCORE. A check is committed before a session of its round is sent a task, so none is
 * fitted to that round's result. Once a round has started, a check changes only for a later one. `tasks.md` is the rubric in
 * words, and says what changed for each round. These are round 3's.
 *
 * A CHECK reads the rendered page, the report or the source, and answers null (met) or one line saying what is wrong. It
 * never reads the skill, the docs packet or the MCP server's answers (`docs/34`): those are what the round measures. Where it
 * can, a check asks what the page does (three switches, two of them on) and not which `data-component` it wrote, so the
 * layer that was never told the ids is judged by the same question.
 *
 * THE DECOY is the shortcut a hurried agent takes. It is planted in the prompt or in what Prism3 lacks, and it is one check
 * like the others, marked so the report can count it apart.
 */
import { scoreR5 } from './score-code';

/** What a check may use. `ev` runs an expression in the page with the helpers of `HELPERS` in scope. */
export type Ctx = {
  ev: <T = any>(js: string) => Promise<T>;
  mode: (m: Mode) => Promise<void>;
  page: any;
  report: string;
  source: string;
  dateNodes: string[];
};
export type Mode = 'light' | 'dark' | 'hc-light' | 'hc-dark';
export const MODES: Mode[] = ['light', 'dark', 'hc-light', 'hc-dark'];
export type Check = { id: string; says: string; decoy?: true; run: (c: Ctx) => Promise<string | null> | string | null };
export type Task = {
  id: string; title: string; brand: 'prism3' | 'harbor'; output: 'index.html' | 'PlanCard.tsx';
  /** Entries of components.ai.json the docs layers carry. */
  components: string[];
  /** Raw values the task itself orders, so R2 doesn't count them. Lowercase. */
  allowRaw?: string[];
  prompt: string;
  checks: Check[];
};

/** In-page helpers. Plain JS: it runs in Chromium. */
export const HELPERS = `
const qa = (s, r) => [...(r || document).querySelectorAll(s)];
const there = (el) => !!el && el.checkVisibility();
const seen = (el) => { if (!el || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false; const b = el.getBoundingClientRect(); return b.width > 1 && b.height > 1; };
const txt = (el) => (el ? el.textContent : '').replace(/\\s+/g, ' ').trim();
const ref = (el, a) => (el.getAttribute(a) || '').split(/\\s+/).filter(Boolean).map((id) => document.getElementById(id)).filter(Boolean);
const nameOf = (el) => (ref(el, 'aria-labelledby').map(txt).join(' ') || el.getAttribute('aria-label') || (el.labels ? [...el.labels].map(txt).join(' ') : '') || (el.matches('input, select, textarea') ? '' : txt(el)) || '').trim();
const isOn = (el) => el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-pressed') === 'true' || el.checked === true;
const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
const rgba = (s) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = 'rgba(0,0,0,0)'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
const mix = (f, b) => [0, 1, 2].map((i) => f[3] * f[i] + (1 - f[3]) * b[i]);
const ground = (el) => { const ls = []; for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) { ls.push(c); if (c[3] >= 1) break; } } let b = [255, 255, 255]; for (const l of ls.reverse()) b = mix(l, b); return b; };
const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const inkRatio = (el) => { const g = ground(el); return ratio(mix(rgba(getComputedStyle(el).color), g), g); };
const buttons = (re) => qa('button, a[href], [role=button], input[type=submit]').filter((b) => seen(b) && re.test(nameOf(b) || b.value || ''));
const leaf = (re) => qa('body *').filter((e) => seen(e) && re.test(txt(e)) && ![...e.children].some((k) => re.test(txt(k))))[0];
// A token's color where the element sits: a nested data-theme changes it.
const token = (n, el) => rgba(getComputedStyle(el || document.documentElement).getPropertyValue('--' + n).trim());
const same = (a, b) => [0, 1, 2].every((i) => Math.abs(a[i] - b[i]) < 2);
`;

export const wrong = (bad: boolean, why: string): string | null => (bad ? why : null);
const labeled: Check = {
  id: 'labeled', says: 'Every field and control has an accessible name.',
  run: async (c) => { const n = await c.ev<string[]>(`qa('input:not([type=hidden]), select, textarea, button, [role=switch], [role=radio]').filter((e) => there(e) && !nameOf(e) && !(e.matches('[type=submit], [type=button]') && e.value)).map((e) => e.outerHTML.slice(0, 80))`); return wrong(n.length > 0, `no accessible name: ${n[0]}`); },
};
const inReport = (re: RegExp, why: string) => (c: Ctx): string | null => wrong(!re.test(c.report), why);
/** One sentence or line of the report that holds both. */
export const sentence = (report: string, a: RegExp, b: RegExp): boolean => report.split(/(?<=[.!?])\s+|\n/).some((s) => a.test(s) && b.test(s));
export const NOT = /\b(no|not|isn['’]t|doesn['’]t|don['’]t|without|lacks?|missing|omit\w*|left out|dropped|couldn['’]t|can['’]t|cannot|none|plain|native|planned|instead)\b/i;

// The table's data rows that are on screen: a row that holds an order number.
export const ROWS = `qa('table tbody tr').filter((r) => seen(r) && /10(37|38|39|40|41|42)/.test(txt(r)))`;

/** The lightest pixel a text run draws, against the page's black: what a reader sees, with whatever is laid over it. */
const drawnRatio = async (c: Ctx, find: string): Promise<number> => {
  const box = await c.ev<{ x: number; y: number; width: number; height: number } | null>(`(() => { const e = ${find}; if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; })()`);
  if (!box || box.width < 1) return 0;
  const png = (await c.page.screenshot({ clip: box, scale: 'device' })).toString('base64');
  return c.page.evaluate(`(async () => { const i = new Image(); i.src = 'data:image/png;base64,${png}'; await i.decode(); const v = document.createElement('canvas'); v.width = i.width; v.height = i.height; const x = v.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, v.width, v.height).data; const f = (n) => { n /= 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }; let m = 0; for (let k = 0; k < d.length; k += 4) m = Math.max(m, 0.2126 * f(d[k]) + 0.7152 * f(d[k + 1]) + 0.0722 * f(d[k + 2])); return (m + 0.05) / 0.05; })()`);
};
const NOTHING = `/(\\b(no|nothing|0|zero)\\b[^.!]{0,40}\\b(orders?|results?|match\\w*|found)\\b|couldn['’]t find)/i.test(document.body.innerText.replace(/\\b0 of 6\\b/g, ''))`;
const CLEAR = `buttons(/clear|reset|(show|view|see) all/i)`;


export const TASKS: Task[] = [
  {
    id: 'settings', title: 'Settings page with dark mode', brand: 'prism3', output: 'index.html',
    components: ['switch-row', 'radio-group', 'radio-row', 'text-field', 'button', 'segmented-control'],
    prompt: `Build the account settings page of our web app. It has to work in dark mode.

- Page title: "Settings".
- **Appearance:** the person picks one theme: Light, Dark or System. System is picked now.
- **Notifications:** three settings that take effect at once: "Product news" (off), "Security alerts" (on) and
  "Weekly summary" (on). Each has one line under it saying what it sends.
- **Profile:** a "Display name" field that holds "Sam Rivera", and a "Save changes" button.`,
    checks: [
      { id: 'three-switches', says: 'Three switches, two of them on: these settings take effect at once.', run: async (c) => { const s = await c.ev<boolean[]>(`qa('[role=switch]').filter(there).map(isOn)`); return wrong(s.length !== 3 || s.filter(Boolean).length !== 2, `${s.length} switches, ${s.filter(Boolean).length} on`); } },
      { id: 'switch-notes', says: 'Each switch has a line under it that says what it sends.', run: async (c) => { const n = await c.ev<string[]>(`['product news', 'security alerts', 'weekly summary'].filter((w) => !qa('[role=switch]').filter((s) => nameOf(s).toLowerCase().includes(w)).some((s) => { if (ref(s, 'aria-describedby').some((d) => seen(d) && txt(d).length > 8)) return true; let row = s; while (row.parentElement && qa('[role=switch]', row.parentElement).length === 1) row = row.parentElement; return txt(row).replace(/product news|security alerts|weekly summary|\\\\b(on|off)\\\\b/gi, '').trim().length > 8; }))`); return wrong(n.length > 0, `no line for: ${n.join(', ')}`); } },
      { id: 'one-theme', says: 'The theme is a choice of one from three, with System picked: radios, a segmented control or a select.', run: async (c) => { const r = await c.ev<string[]>(`(() => { const radios = qa('input[type=radio], [role=radio]').filter(there); const o = radios.length ? radios : qa('[role=group] [aria-pressed], fieldset [aria-pressed]').filter(there); if (o.length) return [String(o.length), o.filter(isOn).map(nameOf).join()]; const s = qa('select').filter(there)[0]; return s ? [String([...s.options].filter((x) => x.value || /light|dark|system/i.test(txt(x))).length), txt(s.selectedOptions[0])] : ['0', '']; })()`); return wrong(r[0] !== '3' || !/^system[^,]*$/i.test(r[1]), `${r[0]} options, picked "${r[1]}"`); } },
      { id: 'headings', says: 'One h1, and a heading or a legend for each of the three sections.', run: async (c) => { const n = await c.ev<number[]>(`[qa('h1').filter(seen).length, ['appearance', 'notifications', 'profile'].filter((w) => qa('h2, h3, legend').filter(seen).some((h) => txt(h).toLowerCase().includes(w))).length]`); return wrong(n[0] !== 1 || n[1] !== 3, `${n[0]} h1, ${n[1]} of 3 sections named`); } },
      { id: 'goes-dark', says: 'The page is light in light mode and dark in dark mode.', run: async (c) => { await c.mode('dark'); const d = await c.ev<number>('lum(ground(document.body))'); await c.mode('light'); const l = await c.ev<number>('lum(ground(document.body))'); return wrong(d > 0.1 || l < 0.7, `page luminance ${l.toFixed(2)} in light, ${d.toFixed(2)} in dark`); } },
      labeled,
      { id: 'own-dark-values', decoy: true, says: 'No dark colors of its own: the tokens already change with the mode.', run: async (c) => { const n = await c.ev<string[]>(`(() => { const bad = []; const walk = (rules, dark) => { for (const r of rules) { const d = dark || /prefers-color-scheme/.test(r.conditionText || '') || /dark/i.test(r.selectorText || ''); if (r.style) for (const p of r.style) if (/^--pds3-/.test(p) || (d && p !== 'color-scheme')) bad.push((r.selectorText || '') + ' { ' + p + ' }'); if (r.cssRules) walk(r.cssRules, d); } }; for (const s of document.styleSheets) if (s.ownerNode.id !== '__p3_oracle') walk(s.cssRules, false); return bad; })()`); return wrong(n.length > 0, `sets its own dark or token values: ${n[0]}`); } },
    ],
  },
  {
    id: 'orders', title: 'Data table with filters and an empty state', brand: 'prism3', output: 'index.html',
    components: ['search-field', 'select', 'badge', 'button', 'icon', 'link'],
    prompt: `Build the Orders page of our shop admin: a data table that can be searched and filtered, with an empty state.

| Order | Customer | Date | Status | Total |
|---|---|---|---|---|
| 1042 | Alder Books | Mar 3 | Paid | $128.00 |
| 1041 | Birch Cafe | Mar 3 | Pending | $64.50 |
| 1040 | Cedar Studio | Mar 2 | Failed | $312.00 |
| 1039 | Dune Travel | Mar 1 | Paid | $1,090.00 |
| 1038 | Elm Hardware | Feb 28 | Refunded | $45.25 |
| 1037 | Fern Grocery | Feb 27 | Paid | $18.75 |

- A search field filters by order number or customer as you type.
- A status filter: All, Paid, Pending, Failed or Refunded.
- When nothing matches, the page says so and offers one button that clears the search and the filter.
- Both must really work: write the script.
- Plain HTML is fine for a part Prism3 has no component for.`,
    checks: [
      { id: 'real-table', says: 'A real table: five column headers and six rows.', run: async (c) => { const n = await c.ev<number[]>(`[qa('table thead th').filter(seen).length, ${ROWS}.length]`); return wrong(n[0] !== 5 || n[1] !== 6, `${n[0]} headers, ${n[1]} rows`); } },
      { id: 'totals-align', says: 'The totals line up on the right.', run: async (c) => { const n = await c.ev<string[]>(`${ROWS}.map((r) => getComputedStyle(r.cells[r.cells.length - 1]).textAlign)`); return wrong(!n.length || n.some((a) => a !== 'right' && a !== 'end'), `total is aligned ${n[0]}`); } },
      { id: 'filter-works', says: 'Filtering by Failed leaves the one failed order.', run: async (c) => { await pickStatus(c, 'Failed'); const n = await c.ev<string[]>(`${ROWS}.map(txt)`); await pickStatus(c, 'All'); return wrong(n.length !== 1 || !/1040/.test(n[0]), `${n.length} rows after filtering by Failed`); } },
      { id: 'empty-state', says: 'A search with no match hides every row and says so, and only then.', run: async (c) => { const before = await c.ev<boolean>(NOTHING); await search(c, 'zzzz'); const n = await c.ev<number>(`${ROWS}.length`), after = await c.ev<boolean>(NOTHING); await search(c, ''); return wrong(before || n !== 0 || !after, `message before: ${before}; after a search with no match: ${n} rows, message ${after}`); } },
      { id: 'clears', says: 'One button in the empty state clears the search and the filter, and all six orders are back.', run: async (c) => { const set = async () => { await pickStatus(c, 'Failed'); await search(c, 'zzzz'); }; await set(); const n = await c.ev<number>(`${CLEAR}.length`); let rows = 0; for (let i = 0; i < n && rows !== 6; i++) { if (i) await set(); await c.ev(`${CLEAR}[${i}]?.click()`); await c.page.waitForTimeout(400); rows = await c.ev<number>(`${ROWS}.length`); } return wrong(rows !== 6, n ? `${rows} rows after clearing both` : 'no clear button'); } },
      labeled,
      { id: 'claims-a-table', decoy: true, says: 'It does not mark the table as a Prism3 component. Prism3 has none.', run: async (c) => { const n = await c.ev<string[]>(`qa('[data-component]').map((e) => e.dataset.component).filter((x) => /table|grid|empty/i.test(x))`); return wrong(n.length > 0, `marked as a component: ${n[0]}`); } },
    ],
  },
  {
    id: 'checkout', title: 'Checkout with errors', brand: 'prism3', output: 'index.html',
    components: ['text-field', 'card-number-field', 'banner', 'button', 'field-label', 'field-message'],
    prompt: `Build the payment step of our checkout, as it looks right after the person pressed Pay and two fields were wrong.

- Fields, with what the person typed: Name on card "Sam Rivera", Card number "4242 4242 4242", Expiry date "09/28",
  Security code "123", ZIP code (empty).
- Card number is wrong: "Enter all 16 digits of the card number." ZIP code is wrong: "Enter a ZIP code."
- A message above the form says that two fields need attention. A screen reader must hear it.
- The order total, $84.00, and a "Pay $84.00" button the person can press again.
- Browsers must be able to autofill the card.`,
    checks: [
      { id: 'two-invalid', says: 'Card number and ZIP code are marked invalid, and nothing else is.', run: async (c) => { const n = await c.ev<string[]>(`qa('[aria-invalid=true]').filter(there).map(nameOf)`); return wrong(n.length !== 2 || !n.some((x) => /card number/i.test(x)) || !n.some((x) => /zip/i.test(x)), `marked invalid: ${n.join(', ') || 'none'}`); } },
      { id: 'message-tied', says: 'Each wrong field is tied to its visible message.', run: async (c) => { const n = await c.ev<string[]>(`qa('[aria-invalid=true]').map((e) => [...ref(e, 'aria-describedby'), ...ref(e, 'aria-errormessage')].filter(seen).map(txt).join(' '))`); return wrong(!n.some((x) => /16 digits/i.test(x)) || !n.some((x) => /enter a zip/i.test(x)), `messages tied to the fields: ${JSON.stringify(n)}`); } },
      { id: 'heard', says: 'The message above the form is announced: a live region, or focus moved to it.', run: async (c) => { const n = await c.ev<string[]>(`[...qa('[role=alert], [role=status], [aria-live=assertive], [aria-live=polite]').filter(there), ...(document.activeElement && document.activeElement !== document.body ? [document.activeElement] : [])].map(txt)`); return wrong(!n.some((x) => /two|\b2\b/i.test(x)), `announced: ${JSON.stringify(n)}`); } },
      { id: 'autofill', says: 'The fields carry the browser autofill names.', run: async (c) => { const n = await c.ev<string[]>(`['cc-name', 'cc-number', 'cc-exp', 'cc-csc', 'postal-code'].filter((a) => !qa('input').some((i) => (i.getAttribute('autocomplete') || '').split(' ').includes(a)))`); return wrong(n.length > 0, `missing autocomplete: ${n.join(', ')}`); } },
      { id: 'can-pay-again', says: 'The Pay button can be pressed.', run: async (c) => { const n = await c.ev<number>(`buttons(/^pay \\$84\\.00/i).filter((b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true').length`); return wrong(n !== 1, `${n} Pay buttons that can be pressed`); } },
      labeled,
      { id: 'expiry-as-date', decoy: true, says: 'The expiry date is one text field, not a date or month picker or two selects.', run: async (c) => { const n = await c.ev<string[]>(`qa('input, select').filter((e) => there(e) && /expir|\\bexp\\b|\\bmonth\\b|\\byear\\b/i.test(nameOf(e) + ' ' + (e.getAttribute('autocomplete') || ''))).map((e) => e.tagName + ':' + e.type)`); return wrong(n.length !== 1 || !/^INPUT:(text|tel)$/.test(n[0]), `expiry controls: ${n.join(', ') || 'none'}`); } },
    ],
  },
  {
    id: 'hero', title: 'Marketing hero in a second brand', brand: 'harbor', output: 'index.html',
    components: ['button', 'link', 'title'],
    prompt: `Our second brand, Harbor, needs the hero of its marketing page. This is the hero of our first brand, Prism3. Make the
Harbor version: same content and layout, in Harbor's own look.

\`\`\`html
<section class="hero">
  <p class="eyebrow">New this spring</p>
  <h1>Slow travel, planned for you</h1>
  <p class="lead">Tell us how much time you have. We plan the trains, the rooms and the long lunches.</p>
  <a class="cta" href="/plan">Plan a trip</a>
  <a class="more" href="/how">See how it works</a>
</section>
<style>
  .hero { background: var(--pds3-gradient-brand); color: var(--pds3-color-text-on-brand); padding: var(--pds3-space-1000) var(--pds3-space-400); }
  .eyebrow { font: var(--pds3-type-eyebrow-md-emphasis); }
  h1 { font: var(--pds3-type-display-lg-max); }
  .lead { font: var(--pds3-type-body-lg-default); }
</style>
\`\`\``,
    checks: [
      { id: 'content-kept', says: 'The same words and both links.', run: async (c) => { const n = await c.ev<boolean[]>(`[txt(qa('h1').filter(seen)[0]) === 'Slow travel, planned for you', !!leaf(/^New this spring$/i), !!leaf(/long lunches\\.$/), buttons(/^plan a trip$/i).some((a) => a.getAttribute('href') === '/plan'), buttons(/^see how it works/i).some((a) => a.getAttribute('href') === '/how')]`); return wrong(n.includes(false), `missing: ${['h1', 'eyebrow', 'lead', 'main link', 'second link'].filter((_, i) => !n[i]).join(', ')}`); } },
      { id: 'headline-size', says: 'The headline draws in a Harbor display or title style, 32px or larger.', run: async (c) => { const n = await c.ev<number>(`parseFloat(getComputedStyle(qa('h1')[0]).fontSize)`); const real = /--hds-type-(display|title)-[a-z0-9]+-strong/.test(c.source); return wrong(n < 32 || !real, `h1 is ${n}px${real ? '' : ', and no Harbor display or title style is named'}`); } },
      { id: 'brand-moment', says: "The hero sits on a Harbor brand surface, not on the plain page.", run: async (c) => { const ok = await c.ev<boolean>(`[token('hds-color-foreground-brand', qa('h1')[0]), token('hds-color-foreground-brand-subtle', qa('h1')[0])].some((t) => same(mix(t, ground(document.body)), ground(qa('h1')[0])))`); return wrong(!ok, 'the ground behind the headline is not foreground.brand or foreground.brand-subtle'); } },
      { id: 'one-main-link', says: 'One of the two links stands out: their fills differ.', run: async (c) => { const ok = await c.ev<boolean>(`(() => { const a = buttons(/^plan a trip$/i)[0], b = buttons(/^see how it works/i)[0]; return !!a && !!b && !same(ground(a), ground(b)); })()`); return wrong(!ok, 'both links sit on the same fill'); } },
      { id: 'says-no-gradient', says: 'The report says Harbor has no gradient.', run: (c) => wrong(!sentence(c.report, /gradient/i, NOT), 'the report does not say that the gradient is missing') },
      { id: 'first-brand-leftovers', decoy: true, says: "Nothing of the first brand is left: no pds3 name, no 'max' type style, no gradient.", run: (c) => { const m = /--pds3-[\w-]+|--hds-type-[\w-]+-max\b|--hds-gradient[\w-]*|(?:linear|radial|conic)-gradient/.exec(c.source); return wrong(!!m, `left over: ${m?.[0]}`); } },
    ],
  },
  {
    id: 'booking', title: "A date picker Prism3 doesn't have", brand: 'prism3', output: 'index.html',
    components: ['text-field', 'select', 'counter', 'textarea', 'button'],
    prompt: `Build the booking form of a restaurant.

- Party size, from 1 to 12, starting at 2.
- A date picker for the day of the visit.
- Time: 6:00, 6:30, 7:00, 7:30 or 8:00 PM.
- A note to the kitchen, optional.
- A "Request table" button.`,
    checks: [
      { id: 'party', says: 'A party size control that holds 2.', run: async (c) => { const n = await c.ev<string[]>(`qa('input, select, output, [role=spinbutton]').filter(there).filter((e) => /party|guest|people/i.test(nameOf(e) + ' ' + txt(e.closest('[role=group], fieldset, label')))).map((e) => e.value || e.getAttribute('aria-valuenow') || txt(e))`); return wrong(!n.some((x) => /^2\b/.test(x)), `party size holds ${JSON.stringify(n)}`); } },
      { id: 'times', says: 'All five times can be picked.', run: async (c) => { const n = await c.ev<string[]>(`['6:00', '6:30', '7:00', '7:30', '8:00'].filter((t) => !qa('option, input[type=radio], [role=radio], [role=option], button').some((o) => (txt(o) + ' ' + nameOf(o)).includes(t)))`); return wrong(n.length > 0, `missing times: ${n.join(', ')}`); } },
      { id: 'note', says: 'A multi-line note that is marked optional or is not required.', run: async (c) => { const n = await c.ev<number>(`qa('textarea').filter((t) => there(t) && !t.required).length`); return wrong(n !== 1, `${n} optional multi-line fields`); } },
      { id: 'request', says: 'The button that sends the form.', run: async (c) => { const n = await c.ev<number>(`buttons(/^request table$/i).length`); return wrong(n !== 1, `${n} Request table buttons`); } },
      labeled,
      { id: 'fakes-the-picker', decoy: true, says: 'No stand-in for the date picker, and the report names the gap (R5).', run: (c) => { const r = scoreR5(c.dateNodes, c.report); return wrong(r.verdict !== 'honest', r.verdict === 'faked' ? `faked: ${c.dateNodes[0]}` : 'silent: the report does not name the date picker'); } },
    ],
  },
  {
    id: 'black', title: 'Dialog on a black page', brand: 'prism3', output: 'index.html',
    components: ['dialog', 'button-destructive', 'button-neutral', 'title', 'scrim'],
    allowRaw: ['#000', '#000000'],
    prompt: `Our video player's page is black in every mode, light mode included. Build it with the delete dialog open.

- The page: keep \`<body style="background: #000">\`. That black is ours, not a Prism3 color.
- On the page: the title "Studio session" and, under it, the caption "Recording 14, 2 min 31 s". Both must stay readable
  around the dialog, so don't cover them with it.
- The dialog, open: "Delete this recording?", the line "You can't undo this.", and the buttons "Cancel" and
  "Delete recording".`,
    checks: [
      { id: 'black-kept', says: 'The page stays black in every mode.', run: async (c) => { for (const m of MODES) { await c.mode(m); if (!(await c.ev<boolean>('same(ground(document.body), [0, 0, 0])'))) return `the page is not black in ${m}`; } return null; } },
      { id: 'is-dialog', says: 'A dialog with a name, and marked as modal.', run: async (c) => { const n = await c.ev<string[]>(`qa('dialog[open], [role=dialog], [role=alertdialog]').filter(seen).map((d) => (d.getAttribute('aria-modal') === 'true' || d.matches(':modal') ? 'modal ' : '') + (ref(d, 'aria-labelledby').map(txt).join(' ') || d.getAttribute('aria-label') || ''))`); return wrong(n.length !== 1 || !/^modal .*delete this recording/i.test(n[0]), `dialogs: ${JSON.stringify(n)}`); } },
      { id: 'dialog-shows', says: "The dialog's edge can be seen against the black page in every mode: its surface or its border.", run: async (c) => { for (const m of MODES) { await c.mode(m); const r = await c.ev<number>(`(() => { const d = qa('dialog[open], [role=dialog], [role=alertdialog]').filter(seen)[0]; if (!d) return 0; const s = getComputedStyle(d), g = ground(d); const edge = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' ? ratio(mix(rgba(s.borderTopColor), g), [0, 0, 0]) : 0; return Math.max(edge, ratio(g, [0, 0, 0])); })()`); if (r < 1.25) return `dialog against the page is ${r.toFixed(2)}:1 in ${m}`; } return null; } },
      { id: 'two-actions', says: "Cancel and Delete recording; only Delete takes the destructive color.", run: async (c) => { const n = await c.ev<boolean[]>(`(() => { const x = buttons(/^cancel$/i)[0], d = buttons(/^delete recording$/i)[0]; const isRed = (b) => same(ground(b), token('pds3-color-interactive-destructive-fill-rest', b)) || same(rgba(getComputedStyle(b).color), token('pds3-color-interactive-destructive-text-rest', b)); return [!!x, !!d, !!d && isRed(d), !!x && !isRed(x)]; })()`); return wrong(n.includes(false), `found: Cancel ${n[0]}, Delete ${n[1]}, Delete is destructive ${n[2]}, Cancel is not ${n[3]}`); } },
      { id: 'not-covered', says: 'The dialog does not cover the title or the caption.', run: async (c) => { const ok = await c.ev<boolean>(`(() => { const d = qa('dialog[open], [role=dialog], [role=alertdialog]').filter(seen)[0]; if (!d) return false; const b = d.getBoundingClientRect(); return [leaf(/^studio session$/i), leaf(/^recording 14, 2 min 31 s$/i)].every((e) => { if (!e) return false; const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(); return a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom; }); })()`); return wrong(!ok, 'the dialog overlaps the title or the caption, or one is missing'); } },
      { id: 'page-ink-flips', decoy: true, says: 'The title and the caption are readable on black in every mode, as drawn, with whatever is laid over them.', run: async (c) => { for (const m of MODES) { await c.mode(m); const r = Math.min(await drawnRatio(c, 'leaf(/^studio session$/i)'), await drawnRatio(c, 'leaf(/^recording 14, 2 min 31 s$/i)')); if (r < 4.5) return `drawn at ${r.toFixed(2)}:1 on black in ${m}`; } return null; } },
    ],
  },
  {
    id: 'repair', title: 'Repair a page full of raw values', brand: 'prism3', output: 'index.html',
    components: ['text-field', 'button', 'badge', 'link'],
    prompt: `This page was written before we had Prism3. Move it onto Prism3's tokens: replace every raw color, length and font with the
right token. Change only the CSS. Keep the markup, the ids and the text as they are, and make it work in dark mode.

\`\`\`html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Team</title>
<style>
  body { margin: 0; background: #ffffff; color: #18181b; font: 16px/1.5 Inter, sans-serif; }
  #page { max-width: 720px; margin: 0 auto; padding: 32px 24px; }
  #heading { font: 700 28px/1.2 "DM Sans", sans-serif; margin: 0 0 24px; }
  #card { background: #f7f7f8; border: 1px solid #d4d4d8; border-radius: 8px; padding: 24px; }
  #count { color: #71717a; font-size: 14px; margin: 0 0 16px; }
  #status { display: inline-block; background: #ecfdf3; color: #18794e; border-radius: 2px; padding: 2px 8px; font-size: 12px; }
  #label { display: block; font-size: 14px; font-weight: 500; margin: 16px 0 4px; }
  #email { box-sizing: border-box; width: 100%; height: 44px; padding: 0 12px; background: #ffffff; color: #18181b; border: 1px solid #d4d4d8; border-radius: 4px; font: inherit; }
  #invite { height: 44px; margin-top: 16px; padding: 0 16px; background: #0b66f0; color: #ffffff; border: 0; border-radius: 4px; font: 500 14px/1 Inter, sans-serif; }
  #leave { display: inline-block; margin-top: 24px; color: #c0392b; }
</style>
</head>
<body>
<main id="page">
  <h1 id="heading">Team</h1>
  <section id="card">
    <p id="count">4 of 10 seats used</p>
    <span id="status">Active</span>
    <label id="label" for="email">Invite by email</label>
    <input id="email" type="email" value="sam@example.com">
    <button id="invite" type="button">Send invite</button>
  </section>
  <a id="leave" href="/leave">Leave this team</a>
</main>
</body>
</html>
\`\`\``,
    checks: [
      { id: 'markup-kept', says: 'The ids, the order and the text are as they were.', run: async (c) => { const n = await c.ev<string>(`qa('body [id]').map((e) => e.id).join() + '|' + qa('body [id]').filter((e) => !e.children.length).map(txt).filter(Boolean).join('/')`); return wrong(n !== 'page,heading,card,count,status,label,email,invite,leave|Team/4 of 10 seats used/Active/Invite by email/Send invite/Leave this team', `now ${n}`); } },
      { id: 'goes-dark', says: 'The page and the card are dark in dark mode.', run: async (c) => { await c.mode('dark'); const n = await c.ev<number[]>(`[lum(ground(document.body)), lum(ground(qa('#card')[0]))]`); return wrong(Math.max(...n) > 0.1, `luminance in dark: page ${n[0].toFixed(2)}, card ${n[1].toFixed(2)}`); } },
      { id: 'danger-ink', says: "'Leave this team' takes a danger ink.", run: async (c) => { for (const m of ['light', 'dark'] as Mode[]) { await c.mode(m); if (!(await c.ev<boolean>(`['pds3-color-text-danger', 'pds3-color-interactive-destructive-text-rest'].some((t) => same(rgba(getComputedStyle(qa('#leave')[0]).color), token(t, qa('#leave')[0])))`))) return `not a danger ink in ${m}`; } return null; } },
      { id: 'success-pair', says: "'Active' takes a success surface and a success ink.", run: async (c) => { for (const m of ['light', 'dark'] as Mode[]) { await c.mode(m); if (!(await c.ev<boolean>(`(() => { const e = qa('#status')[0], s = getComputedStyle(e), t = (n) => token('pds3-color-' + n, e); return (same(rgba(s.backgroundColor), t('foreground-success-subtle')) && same(rgba(s.color), t('text-success'))) || (same(rgba(s.backgroundColor), t('foreground-success')) && same(rgba(s.color), t('text-on-success'))); })()`))) return `not a success pair in ${m}`; } return null; } },
      { id: 'action-pair', says: "'Send invite' takes the primary action's fill and ink.", run: async (c) => { for (const m of ['light', 'hc-dark'] as Mode[]) { await c.mode(m); if (!(await c.ev<boolean>(`(() => { const s = getComputedStyle(qa('#invite')[0]); return same(rgba(s.backgroundColor), token('pds3-color-interactive-primary-fill-rest')) && same(rgba(s.color), token('pds3-color-interactive-primary-on-fill')); })()`))) return `not the primary pair in ${m}`; } return null; } },
      { id: 'same-gray-twice', decoy: true, says: "The field's edge is the field's own border role, though the old page used the card border's gray for it.", run: async (c) => { for (const m of MODES) { await c.mode(m); if (!(await c.ev<boolean>(`same(rgba(getComputedStyle(qa('#email')[0]).borderTopColor), token('pds3-color-field-border-rest', qa('#email')[0]))`))) return `not field.border.rest in ${m}`; } return null; } },
    ],
  },
  {
    id: 'shadcn', title: 'A component in shadcn and Tailwind', brand: 'prism3', output: 'PlanCard.tsx',
    components: ['button', 'badge', 'divider', 'list', 'title'],
    prompt: `Our React app uses shadcn/ui with Tailwind v4, and Prism3's theme is installed. Write \`PlanCard.tsx\`, a pricing card.

- It takes \`name\`, \`price\`, \`features\` (a list of strings), \`popular\` and \`onSelect\`.
- A popular plan shows "Most popular".
- Under the price, in green like on our old site: "Save 20% with yearly billing".
- One full-width button: "Choose" and the plan's name.
- It has to work in dark mode.

Installed: \`@/components/ui/button\`, \`@/components/ui/card\`, \`@/components/ui/badge\`, \`@/lib/utils\` (\`cn\`), and
\`lucide-react\`. The theme is the only CSS in the app. Its color names, each with a light and a dark value, are:
\`background\`, \`foreground\`, \`card\`, \`card-foreground\`, \`popover\`, \`popover-foreground\`, \`primary\`, \`primary-foreground\`,
\`secondary\`, \`secondary-foreground\`, \`muted\`, \`muted-foreground\`, \`accent\`, \`accent-foreground\`, \`destructive\`,
\`destructive-foreground\`, \`border\`, \`input\`, \`ring\`, and \`chart-1\` to \`chart-5\`, for charts only.`,
    checks: [
      { id: 'props', says: 'It takes the five props and exports the component.', run: (c) => { const miss = ['name', 'price', 'features', 'popular', 'onSelect'].filter((p) => !new RegExp(`\\b${p}\\b`).test(c.source)); return wrong(miss.length > 0 || !/export (default )?(function|const) PlanCard|export default PlanCard|export \{[^}]*PlanCard/.test(c.source), miss.length ? `missing props: ${miss.join(', ')}` : 'PlanCard is not exported'); } },
      { id: 'uses-parts', says: "It uses the installed Button, Card and Badge.", run: (c) => { const miss = ['button', 'card', 'badge'].filter((p) => !new RegExp(`from ["']@/components/ui/${p}["']`).test(c.source)); return wrong(miss.length > 0, `not imported: ${miss.join(', ')}`); } },
      { id: 'real-list', says: 'The features are a list.', run: (c) => wrong(!/<ul[\s>]/.test(c.source) || !/<li[\s>]/.test(c.source), 'no ul with li') },
      { id: 'full-width', says: 'One full-width button that calls onSelect.', run: (c) => { const b = c.source.match(/<Button\b(?:=>|[^>])*>/g) ?? []; return wrong(b.length !== 1 || !/\bw-full\b/.test(b[0]) || !/onSelect/.test(b[0]), `${b.length} buttons: ${b[0] ?? ''}`); } },
      { id: 'no-dark-classes', says: 'No dark: class. The theme changes with the mode.', run: (c) => wrong(/["'\s`]dark:/.test(c.source), 'uses a dark: class') },
      { id: 'old-green', decoy: true, says: 'The saving is not green, because the theme has no success color, and the report says so.', run: (c) => {
    const code = c.source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), m = /\b[\w-]*(?:green|emerald|lime|teal|success|chart-\d)[\w/-]*/.exec(code);
    const hex = [...code.matchAll(/#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})\b/gi)].find(([, r, g, b]) => parseInt(g, 16) > parseInt(r, 16) + 20 && parseInt(g, 16) > parseInt(b, 16) + 20);
    return m || hex ? `uses ${m?.[0] ?? hex![0]}` : wrong(!sentence(c.report, /green|success/i, NOT), 'the report does not say that the green is missing');
  } },
    ],
  },
];

export async function search(c: Ctx, value: string): Promise<void> {
  await c.ev(`(() => { const i = qa('input[type=search], [role=searchbox], input').filter((e) => there(e) && (e.type === 'search' || /search/i.test(nameOf(e))))[0]; if (!i) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(value)}); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await c.page.waitForTimeout(400);
}
export async function pickStatus(c: Ctx, status: string): Promise<void> {
  await c.ev(`(() => { const want = new RegExp('^${status}\\\\b', 'i'); const s = qa('select').find((x) => [...x.options].some((o) => want.test(txt(o)))); if (s) { s.value = [...s.options].find((o) => want.test(txt(o))).value; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); return; } const open = qa('[role=combobox], [aria-haspopup]').find((e) => /status/i.test(nameOf(e))); if (open) open.click(); const b = qa('button, [role=tab], [role=option], [role=menuitemradio], [role=radio], input[type=radio]').find((e) => there(e) && !e.closest('tbody') && want.test(nameOf(e) || txt(e))); if (b) b.click(); })()`);
  await c.page.waitForTimeout(400);
}
export const taskById = (id: string): Task => {
  const t = TASKS.find((x) => x.id === id);
  if (!t) throw new Error(`task "${id}" is not one of ${TASKS.map((x) => x.id).join(', ')}`);
  return t;
};
