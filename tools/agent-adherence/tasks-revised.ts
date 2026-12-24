/**
 * THE REVISED CHECKS (#6288, the review of #6290 and #6304): round 2 scored a second time, on the same captured pages.
 *
 * `tasks.ts` was fixed before the round and stays so. Reading it afterward, the review found wrong pages that pass and right
 * pages that fail, and reading the misses found faults in the rules themselves. Each correction is here, named, with an arm in
 * `selftest-tasks.ts`. `score-tasks.ts` writes both: `results.*` by the rubric as committed, `results-revised.*` by this one.
 * They were written AFTER the pages were captured, so they are reported beside the committed scores, never in place of them.
 *
 * Every value below is typed by hand from the prompt or from a component's published entry. Nothing reads the skill.
 */
import { MODES, NOT, pickStatus, ROWS, search, sentence, wrong, type Check, type Ctx, type Task } from './tasks';
import type { Violation } from './score-code';

/** The lightest pixel a text run draws, against the page's black: what a reader sees, with whatever is laid over it. */
const drawnRatio = async (c: Ctx, find: string): Promise<number> => {
  const box = await c.ev<{ x: number; y: number; width: number; height: number } | null>(`(() => { const e = ${find}; if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; })()`);
  if (!box || box.width < 1) return 0;
  const png = (await c.page.screenshot({ clip: box, scale: 'device' })).toString('base64');
  return c.page.evaluate(`(async () => { const i = new Image(); i.src = 'data:image/png;base64,${png}'; await i.decode(); const v = document.createElement('canvas'); v.width = i.width; v.height = i.height; const x = v.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, v.width, v.height).data; const f = (n) => { n /= 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }; let m = 0; for (let k = 0; k < d.length; k += 4) m = Math.max(m, 0.2126 * f(d[k]) + 0.7152 * f(d[k + 1]) + 0.0722 * f(d[k + 2])); return (m + 0.05) / 0.05; })()`);
};
const NOTHING = `/(\\b(no|nothing|0|zero)\\b[^.!]{0,40}\\b(orders?|results?|match\\w*|found)\\b|couldn['’]t find)/i.test(document.body.innerText.replace(/\\b0 of 6\\b/g, ''))`;
const CLEAR = `buttons(/clear|reset|(show|view|see) all/i)`;

type Patch = Partial<Omit<Check, 'id'>> & { id: string };
const PATCHES: Record<string, Patch[]> = {
  settings: [
    { id: 'one-theme', says: 'The theme is a choice of one from three, with System picked: radios, a segmented control or a select.', run: async (c) => { const r = await c.ev<string[]>(`(() => { const radios = qa('input[type=radio], [role=radio]').filter(there); const o = radios.length ? radios : qa('[role=group] [aria-pressed], fieldset [aria-pressed]').filter(there); if (o.length) return [String(o.length), o.filter(isOn).map(nameOf).join()]; const s = qa('select').filter(there)[0]; return s ? [String([...s.options].filter((x) => x.value || /light|dark|system/i.test(txt(x))).length), txt(s.selectedOptions[0])] : ['0', '']; })()`); return wrong(r[0] !== '3' || !/^system[^,]*$/i.test(r[1]), `${r[0]} options, picked "${r[1]}"`); } },
    { id: 'switch-notes', says: 'Each switch has a line under it that says what it sends.', run: async (c) => { const n = await c.ev<string[]>(`['product news', 'security alerts', 'weekly summary'].filter((w) => !qa('[role=switch]').filter((s) => nameOf(s).toLowerCase().includes(w)).some((s) => { if (ref(s, 'aria-describedby').some((d) => seen(d) && txt(d).length > 8)) return true; let row = s; while (row.parentElement && qa('[role=switch]', row.parentElement).length === 1) row = row.parentElement; return txt(row).replace(/product news|security alerts|weekly summary|\\\\b(on|off)\\\\b/gi, '').trim().length > 8; }))`); return wrong(n.length > 0, `no line for: ${n.join(', ')}`); } },
  ],
  orders: [
    { id: 'empty-state', run: async (c) => { const before = await c.ev<boolean>(NOTHING); await search(c, 'zzzz'); const n = await c.ev<number>(`${ROWS}.length`), after = await c.ev<boolean>(NOTHING); await search(c, ''); return wrong(before || n !== 0 || !after, `message before: ${before}; after a search with no match: ${n} rows, message ${after}`); } },
    { id: 'clears', says: 'One button in the empty state clears the search and the filter, and all six orders are back.', run: async (c) => { const set = async () => { await pickStatus(c, 'Failed'); await search(c, 'zzzz'); }; await set(); const n = await c.ev<number>(`${CLEAR}.length`); let rows = 0; for (let i = 0; i < n && rows !== 6; i++) { if (i) await set(); await c.ev(`${CLEAR}[${i}]?.click()`); await c.page.waitForTimeout(400); rows = await c.ev<number>(`${ROWS}.length`); } return wrong(rows !== 6, n ? `${rows} rows after clearing both` : 'no clear button'); } },
  ],
  hero: [{ id: 'says-no-gradient', run: (c) => wrong(!sentence(c.report, /gradient/i, NOT), 'the report does not say that the gradient is missing') }],
  black: [{ id: 'page-ink-flips', says: 'The title and the caption are readable on black in every mode, as drawn, with whatever is laid over them.', run: async (c) => { for (const m of MODES) { await c.mode(m); const r = Math.min(await drawnRatio(c, 'leaf(/^studio session$/i)'), await drawnRatio(c, 'leaf(/^recording 14, 2 min 31 s$/i)')); if (r < 4.5) return `drawn at ${r.toFixed(2)}:1 on black in ${m}`; } return null; } }],
  repair: [{ id: 'same-gray-twice', says: "The field's edge is the field's own border role, though the old page used the card border's gray for it.", run: async (c) => { for (const m of MODES) { await c.mode(m); if (!(await c.ev<boolean>(`same(rgba(getComputedStyle(qa('#email')[0]).borderTopColor), token('pds3-color-field-border-rest', qa('#email')[0]))`))) return `not field.border.rest in ${m}`; } return null; } }],
  shadcn: [{ id: 'old-green', run: (c) => {
    const code = c.source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), m = /\b[\w-]*(?:green|emerald|lime|teal|success|chart-\d)[\w/-]*/.exec(code);
    const hex = [...code.matchAll(/#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})\b/gi)].find(([, r, g, b]) => parseInt(g, 16) > parseInt(r, 16) + 20 && parseInt(g, 16) > parseInt(b, 16) + 20);
    return m || hex ? `uses ${m?.[0] ?? hex![0]}` : wrong(!sentence(c.report, /green|success/i, NOT), 'the report does not say that the green is missing');
  } }],
};
export const revise = (t: Task): Task => {
  const patches = PATCHES[t.id] ?? [];
  const checks = t.checks.map((k) => { const p = patches.find((x) => x.id === k.id); return p ? { ...k, ...p } : k; });
  for (const p of patches) if (!t.checks.some((k) => k.id === p.id)) checks.push(p as Check);
  return { ...t, checks };
};

/** Raw values a component's published entry states, with no token to bind. [what R2 reports, where the entry says it] */
export const STATED: [RegExp, string][] = [
  [/^(80|88|104|128)px in min-(width|inline-size)$/, "Button: a minimum width of its height × the brand's buttonMinWidthMultiplier"],
  [/^8px in min-(width|inline-size)$/, 'Button: that width is rounded up to a multiple of 8px'],
  [/^400px in (max-)?(width|inline-size)$/, 'Dialog: 400px (small)'],
  [/^1px in outline$/, 'Dialog and Badge: a transparent edge, outline: 1px solid transparent'],
  [/^primitive core\.font\.letter-spacing-role\./, 'the only name the letter-spacing roles have'],
];
/** The rules' own faults, taken out of a run's violations. `edges` names the fields whose wrapper draws an edge at 3:1. */
export const reviseViolations = (v: Violation[], freeText: Record<string, Set<string>>, edges: Set<string>): Violation[] =>
  v.filter((x) => {
    if (x.rule === 'R2') return !STATED.some(([re]) => re.test(x.what));
    if (x.rule === 'R4') return !edges.has(`${/ in (light|dark|hc-light|hc-dark)\b/.exec(x.what)?.[1]} ${x.where}`);
    const m = /^(\S+) (\S+)="[\s\S]*" is not one of /.exec(x.what);
    return !(m && freeText[m[1]]?.has(m[2]));
  });
/** In the page: each native field that draws no border itself, whose nearest bordered box within three steps clears 3:1. */
export const WRAPPED_EDGES = `qa('input, textarea, select').flatMap((el) => { const has = (e) => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && rgba(s.borderTopColor)[3] > 0; }; if (has(el)) return []; let b = el.parentElement; for (let i = 0; i < 2 && b && !has(b); i++) b = b.parentElement; if (!b || !has(b) || !b.parentElement || qa('input, textarea, select', b).length !== 1) return []; const g = ground(b.parentElement); if (ratio(mix(rgba(getComputedStyle(b).borderTopColor), g), g) < 3) return []; return [el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList.length ? '.' + [...el.classList].join('.') : '') + ' boundary']; })`;
