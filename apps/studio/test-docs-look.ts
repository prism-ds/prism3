/**
 * The docs site wears the look the Figma docs sheets wear (#5983, Q-DS1 B).
 *
 *   npx tsx apps/studio/test-docs-look.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs/public/docs.css`, read as text. The oracles are
 * `docs-look.ts`, a table typed by hand that imports nothing and that the stylesheet can't read, and the values the Prism3
 * example brand emits (`packages/engine/out/prism3.tokens.json`), resolved here. `USES`, which part takes which role, is
 * typed here from the spec. The sheet side is `apps/plugin/test-docs-parts.ts`, over the same table.
 *
 * Mutations this fails by name: `--title` cut to 64 → `the site's title is the look's 72/76 at 700`; `--line` given the
 * secondary border's value → `--line is color.border.primary in light`; `.sec` ruled in `--quiet` → `every hairline is the
 * look's line`; the section label set in `--heading` → `.sec-h h2 is set in section`; a rule with a size of its own →
 * `every text takes a role`; the bold stand-in removed → `weight 700 has a stand-in the device already holds`;
 * `"Inter stand-in"` dropped from `--face` → `the stand-in is the face text takes while Inter loads`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLOR, TITLE_STEPS, TYPE, type TypeRole } from './docs-look';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
const css = readFileSync(join(REPO, 'docs/public/docs.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tree = JSON.parse(readFileSync(join(REPO, 'packages/engine/out/prism3.tokens.json'), 'utf8')) as Record<string, unknown>;

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

/** Every rule: its selector, its declarations, and the window it is for ('' for every one). */
type Rule = { media: string; selector: string; decls: [string, string][] };
const rules: Rule[] = [];
const read = (text: string, media: string): void => {
  for (let i = 0; i < text.length;) {
    const open = text.indexOf('{', i);
    if (open < 0) return;
    const head = text.slice(i, open).trim();
    let depth = 1, end = open + 1;
    for (; depth > 0 && end < text.length; end++) depth += text[end] === '{' ? 1 : text[end] === '}' ? -1 : 0;
    const body = text.slice(open + 1, end - 1);
    if (head.startsWith('@media')) read(body, head.slice(6).trim());
    else rules.push({ media, selector: head, decls: body.split(';').flatMap((d) => { const at = d.indexOf(':'); return at < 0 ? [] : [[d.slice(0, at).trim(), d.slice(at + 1).trim()] as [string, string]]; }) });
    i = end;
  }
};
read(css, '');
ok(rules.length >= 90, `docs.css parses into ${rules.length} rules (floor 90)`);
const declared = (name: string, media: string, selector: string): string | undefined => rules.filter((r) => r.media === media && r.selector === selector).flatMap((r) => r.decls).filter(([k]) => k === name).pop()?.[1];

// ── Text ─────────────────────────────────────────────────────────────────────────────────────────────
for (const [role, t] of Object.entries(TYPE)) {
  if (t.site === null) { ok(!css.includes(`--${role}:`), `no page draws a ${role} yet (when one does, give it its property in docs-look.ts)`); continue; }
  const face = role === 'code' ? '--face-code' : '--face';
  const want = `${t.weight} ${t.px}px/${t.line}px var(${face})`;
  ok(declared(t.site, '', ':root') === want, `the site's ${role} is the look's ${t.px}/${t.line} at ${t.weight}`, `${t.site} is ${declared(t.site, '', ':root')}`);
}
for (const [width, px, line] of TITLE_STEPS) ok(declared('--title', `(max-width: ${width}px)`, ':root') === `700 ${px}px/${line}px var(--face)`, `the title is ${px}/${line} on a window up to ${width}`, `got ${declared('--title', `(max-width: ${width}px)`, ':root')}`);
/** Which role each part of a page is set in, from the spec. */
const USES: [string, TypeRole][] = [
  ['body', 'body'], ['h1', 'title'], ['.rail .mark', 'brand'], ['.rail h2', 'note'], ['.rail li a', 'small'], ['.path', 'small'], ['.lede', 'lede'],
  ['.sec-h h2', 'section'], ['.sec-d', 'small'], ['.stacked .sec-h h2', 'heading'], ['.sec-b pre', 'code'], ['.tw table', 'small'], ['.tw th', 'note'], ['.rows span', 'small'], ['.foot', 'note'],
];
for (const [selector, role] of USES) ok(declared('font', '', selector) === `var(${TYPE[role].site})`, `${selector} is set in ${role}`, `its font is ${declared('font', '', selector)}`);
const roles = Object.values(TYPE).map((t) => `var(${t.site})`);
const loose = rules.flatMap((r) => r.decls.filter(([k, v]) => (k === 'font' && v !== 'inherit' && !roles.includes(v)) || (k === 'font-size' && v !== '0.875em')).map(([k, v]) => `${r.selector} { ${k}: ${v} }`));
ok(loose.length === 0, 'every text takes a role, and inline code is 0.875 of what it sits in', loose.join('; '));

// ── The stand-in for Inter (Q5983-F1 A) ──────────────────────────────────────────────────────────────
// Inter's own measurements, typed from its hhea table (units per em 2048, ascender 1984, descender 494).
const INTER = { ascent: (1984 / 2048) * 100, descent: (494 / 2048) * 100 };
ok((declared('--face', '', ':root') ?? '').startsWith('"Inter", "Inter stand-in", '), 'the stand-in is the face text takes while Inter loads', `--face is ${declared('--face', '', ':root')}`);
const standIns = rules.filter((r) => r.selector === '@font-face').map((r) => Object.fromEntries(r.decls)).filter((f) => f['font-family'] === '"Inter stand-in"');
/** The weights the site's text roles use, each of which needs a face of its own width. */
for (const weight of [...new Set(Object.values(TYPE).map((t) => t.weight))].sort()) {
  const f = standIns.find((x) => { const [lo, hi] = x['font-weight'].split(' ').map(Number); return weight >= lo && weight <= hi; });
  const size = parseFloat(f?.['size-adjust'] ?? '');
  const off = (key: string, want: number): boolean => !(Math.abs((parseFloat(f?.[key] ?? '') * size) / 100 - want) < 0.05);
  ok(!!f && /^local\(/.test(f.src) && !f.src.includes('url(') && (weight < 600) === !/Bold/.test(f.src), `weight ${weight} has a stand-in the device already holds`, f?.src ?? 'no face');
  ok(!!f && !off('ascent-override', INTER.ascent) && !off('descent-override', INTER.descent) && f['line-gap-override'] === '0%', `the stand-in at ${weight} stands as tall as Inter`, JSON.stringify(f ?? null));
}

// ── Color ────────────────────────────────────────────────────────────────────────────────────────────
type Token = { $value: unknown; $extensions?: { prism3?: { modes?: Record<string, { $value: unknown }> } } };
const root = Object.keys(tree).find((k) => !k.startsWith('$')) ?? '';
/** What the example brand emits for a token in a mode, aliases followed. */
const emitted = (path: string, mode: string): unknown => {
  const t = path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], tree[root]) as Token | undefined;
  const v = t?.$extensions?.prism3?.modes?.[mode]?.$value ?? t?.$value;
  return typeof v === 'string' && v.startsWith('{') ? emitted(v.slice(1, -1).split('.').slice(1).join('.'), mode) : v;
};
for (const [role, c] of Object.entries(COLOR)) {
  if (c.site === null) { ok(!css.includes(`--${role.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)}:`), `no page draws ${role} yet (when one does, give it its property in docs-look.ts)`); continue; }
  for (const [mode, selector] of [['light', ':root'], ['dark', ':root[data-theme="dark"]']] as const) {
    const got = declared(c.site, '', selector), want = emitted(c.token, mode);
    ok(typeof want === 'string' && got === want, `${c.site} is ${c.token} in ${mode}`, `docs.css says ${got}, the Prism3 example brand emits ${want}`);
  }
}
const known: string[] = Object.values(COLOR).flatMap((c) => (c.site ? [c.site] : []));
const literal = rules.filter((r) => !r.selector.startsWith(':root')).flatMap((r) => r.decls.filter(([, v]) => /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/i.test(v)).map(([k, v]) => `${r.selector} { ${k}: ${v} }`));
const strays = rules.filter((r) => r.selector === ':root' && !r.media).flatMap((r) => r.decls.filter(([k, v]) => k.startsWith('--') && v.startsWith('#') && !known.includes(k)).map(([k]) => k));
ok(literal.length === 0 && strays.length === 0, 'every color is one of the look\'s roles', [...literal, ...strays].join('; '));
const borders = rules.flatMap((r) => r.decls.filter(([k, v]) => /^border(-(top|right|bottom|left))?$/.test(k) && v !== '0').map(([k, v]) => [r.selector, k, v]));
const off = borders.filter(([, , v]) => v !== '1px solid var(--line)');
ok(borders.length >= 8 && off.length === 0, `every hairline is the look's line, one pixel wide (${borders.length}, floor 8)`, off.map(([s, k, v]) => `${s} { ${k}: ${v} }`).join('; '));

// ── What the spec takes from tokens ─────────────────────────────────────────────────────────────────
ok(declared('outline', '', ':focus-visible') === `${emitted('focus.ring.width', 'light')} solid var(--focus)` && declared('outline-offset', '', ':focus-visible') === emitted('focus.ring.offset', 'light'), 'the focus ring is focus.ring.width wide, focus.ring.offset away', `${declared('outline', '', ':focus-visible')}, ${declared('outline-offset', '', ':focus-visible')}`);
const lg = parseInt(String(emitted('breakpoint.lg', 'light')), 10);
const js = readFileSync(join(REPO, 'docs/public/docs.js'), 'utf8');
ok(css.includes(`(max-width: ${lg - 1}px)`) && js.includes(`(min-width: ${lg}px)`), `the rail folds into Menu under breakpoint.lg (${lg}), in the stylesheet and the script alike`);

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
