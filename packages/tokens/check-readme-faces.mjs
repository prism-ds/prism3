/**
 * README FACES GATE (#4826) — does the README's face table name every face the shippable token CSS asks for, in every
 * mode, and no other?
 *
 *   node packages/tokens/check-readme-faces.mjs        (part of `npm run -w @prism3/tokens check:package`)
 *
 * The package ships no font files, so a client loads each face itself, from the list in `README.md` ("Load the faces
 * yourself"). #4818 wrote that list with two of the four faces the CSS asks for, and nothing read it against the CSS
 * (#4821 review, S1). This gate does.
 *
 * ── the two sides, read independently (docs/34) ────────────────────────────────────────────────
 *
 *   CSS     the house brand's shippable CSS, built here by `sd.ship.mjs`'s own `buildShip()` and read as text. In each
 *           block, each role `--pds3-core-font-family-<role>` is followed through its `var(--pds3-core-font-typeface-…)`
 *           to that typeface's declared stack, and the face is the stack's first family. Nothing here reads the engine
 *           input or the DTCG tree: what a client must load is what the CSS it installs asks for.
 *   README  the hand-written table under "Load the faces yourself": Face | Roles | Modes | Where to get it. Its Modes
 *           cell is `every mode`, `every mode but` a list, or a list; a mode is written in backticks.
 *
 * ── the arms ────────────────────────────────────────────────────────────────────────────────────
 *
 *   [ASKED]    every (face, role, mode) the CSS asks for is a row of the table, and the table claims no other.
 *   [REACH]    the role families are the only path to a face: no other declaration in the CSS references a typeface
 *              primitive. A new path would ask for a face this gate does not follow, so it fails here until it is read.
 *   [LINK]     the README's Google Fonts link fetches exactly the faces whose row says "Google Fonts".
 *   [SELF]     a face not on Google Fonts says so, says to self-host it, and names the family the CSS asks for, in
 *              backticks, exactly as the CSS spells it.
 *   [FLOOR]    the CSS has blocks and roles, and the table has rows, so two empty sides cannot agree.
 *
 * WHERE THE COVERAGE STOPS (docs/34 shape 17). Whether a face really is on Google Fonts is not checked: that needs the
 * network, and the claim is the README's. The face is the first family of each stack; the fallbacks after it are
 * `check-package.mjs`'s [FALLBACK] arm. Only the house brand ships CSS, so only its faces are held here.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildShip } from './sd.ship.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const README = resolve(here, 'README.md');

let failed = 0;
const fail = (msg, detail = []) => {
  failed++;
  console.error(`  ✗ ${msg}`);
  for (const d of detail.slice(0, 12)) console.error(`      ${d}`);
  if (detail.length > 12) console.error(`      … and ${detail.length - 12} more`);
};

// ── the CSS side ────────────────────────────────────────────────────────────────────────────────
/** A block's mode, by its selector, as the README names modes. */
const modeOf = (sel) => {
  if (/^:root, \[data-theme="light"\]$/.test(sel)) return 'light';
  if (sel === ':root:not([data-theme])') return 'dark (system)';
  const m = sel.match(/^\[data-theme="([\w-]+)"\]$/);
  return m ? m[1] : null;
};
/** Every rule that declares custom properties, with its innermost selector; an `@media` wrapper is entered. */
const blocks = (css) => {
  const out = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /([^{}]+)\{([^{}]*)\}/g;
  for (const m of text.matchAll(re)) out.push({ sel: m[1].trim().replace(/^@media[^{]*$/, '').trim(), body: m[2] });
  return out.filter((b) => /--pds3-/.test(b.body));
};
const decls = (body) => new Map([...body.matchAll(/(--pds3-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const firstFamily = (stack) => stack.split(',')[0].trim().replace(/^(['"])(.*)\1$/, '$2');

const cssFile = await buildShip();
const css = readFileSync(cssFile, 'utf8');
/** `${face}|${role}|${mode}` → true, for every face the CSS asks for. */
const asked = new Set();
const modes = [];
const strays = [];
/** Every face the CSS asks for, spelled as its stack spells it (quotes dropped). */
const faces = new Set();
for (const b of blocks(css)) {
  const mode = modeOf(b.sel);
  if (!mode) { fail(`[ASKED] a block the gate cannot name a mode for: ${b.sel}`); continue; }
  modes.push(mode);
  const d = decls(b.body);
  for (const [name, value] of d) {
    const refs = [...value.matchAll(/var\((--pds3-core-font-typeface-[\w-]+)\)/g)].map((m) => m[1]);
    const role = name.match(/^--pds3-core-font-family-([\w-]+)$/)?.[1];
    if (!role) {
      if (refs.length) strays.push(`${mode}: ${name} references ${refs.join(', ')}`);
      continue;
    }
    if (refs.length !== 1 || value !== `var(${refs[0]})`) { fail(`[ASKED] ${mode}: ${name} is not one typeface reference: ${value}`); continue; }
    const stack = d.get(refs[0]);
    if (!stack) { fail(`[ASKED] ${mode}: ${name} references ${refs[0]}, which the block does not declare`); continue; }
    const face = firstFamily(stack);
    faces.add(face);
    asked.add(`${face}|${role}|${mode}`);
  }
}
if (strays.length) fail('[REACH] a declaration other than a role family references a typeface primitive, so it asks for a face this gate does not follow', strays);
console.log(`readme faces (#4826): ${asked.size} (face, role, mode) asked for by ${modes.length} blocks of ${cssFile.slice(resolve(here, '../..').length + 1)}`);

// ── the README side ─────────────────────────────────────────────────────────────────────────────
const readme = readFileSync(README, 'utf8');
const at = readme.indexOf('**Load the faces yourself');
const section = at < 0 ? '' : readme.slice(at, readme.indexOf('\n### ', at) < 0 ? undefined : readme.indexOf('\n### ', at));
if (at < 0) fail('[FLOOR] README.md has no "Load the faces yourself" section');
const lines = section.split('\n');
const head = lines.findIndex((l) => /^\|\s*Face\s*\|\s*Roles\s*\|\s*Modes\s*\|\s*Where to get it\s*\|$/.test(l.trim()));
if (at >= 0 && head < 0) fail('[FLOOR] the section has no "| Face | Roles | Modes | Where to get it |" table');
const rows = [];
for (const l of head < 0 ? [] : lines.slice(head + 2)) {
  if (!l.trim().startsWith('|')) break;
  const [face, roles, modeCell, where] = l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  rows.push({ face, roles: roles.split(',').map((r) => r.trim()).filter(Boolean), modeCell, where });
}
const ticked = (s) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const claimed = new Set();
for (const r of rows) {
  let ms;
  if (r.modeCell === 'every mode') ms = modes;
  else if (r.modeCell.startsWith('every mode but ')) { const not = ticked(r.modeCell); ms = modes.filter((m) => !not.includes(m)); for (const n of not) if (!modes.includes(n)) fail(`[ASKED] the ${r.face} row excludes \`${n}\`, which is not a mode of the CSS`); }
  else { ms = ticked(r.modeCell); for (const n of ms) if (!modes.includes(n)) fail(`[ASKED] the ${r.face} row names \`${n}\`, which is not a mode of the CSS`); }
  if (!ms.length) fail(`[ASKED] the ${r.face} row names no mode: "${r.modeCell}"`);
  for (const role of r.roles) for (const m of ms) claimed.add(`${r.face}|${role}|${m}`);
}

// ── [FLOOR] ─────────────────────────────────────────────────────────────────────────────────────
if (!modes.length || !asked.size) fail(`[FLOOR] the CSS gave ${modes.length} blocks and ${asked.size} faces asked for`);
if (!rows.length) fail('[FLOOR] the README table has no rows');

// ── [ASKED] ─────────────────────────────────────────────────────────────────────────────────────
const say = (k) => { const [f, r, m] = k.split('|'); return `${f} for ${r} in ${m}`; };
const missing = [...asked].filter((k) => !claimed.has(k));
const extra = [...claimed].filter((k) => !asked.has(k));
if (missing.length) fail('[ASKED] the CSS asks for a face the README table does not name', missing.map((k) => `${say(k)}: not in README.md's face table`));
if (extra.length) fail('[ASKED] the README table names a face the CSS does not ask for', extra.map((k) => `${say(k)}: not asked for by the CSS`));

// ── [LINK] and [SELF] ───────────────────────────────────────────────────────────────────────────
const link = section.match(/href="https:\/\/fonts\.googleapis\.com\/css2\?([^"]+)"/)?.[1] ?? '';
const fetched = [...link.matchAll(/(?:^|&)family=([^:&]+)/g)].map((m) => decodeURIComponent(m[1].replace(/\+/g, ' ')));
const google = rows.filter((r) => r.where === 'Google Fonts').map((r) => r.face);
const notFetched = google.filter((f) => !fetched.includes(f));
const notListed = fetched.filter((f) => !google.includes(f));
if (!link && google.length) fail('[LINK] the table names Google Fonts faces, and the section has no fonts.googleapis.com link');
if (notFetched.length) fail('[LINK] a face the table says is on Google Fonts is not in the link', notFetched);
if (notListed.length) fail('[LINK] the link fetches a face the table does not say is on Google Fonts', notListed);
for (const r of rows.filter((x) => x.where !== 'Google Fonts')) {
  const why = [];
  if (!/^Not on Google Fonts\b/.test(r.where)) why.push('does not say "Google Fonts" or "Not on Google Fonts"');
  if (!/self-host/i.test(r.where)) why.push('does not say to self-host it');
  if (faces.has(r.face) && !ticked(r.where).includes(r.face)) why.push(`does not name the family the CSS asks for, \`${r.face}\``);
  if (why.length) fail(`[SELF] the ${r.face} row's "Where to get it" ${why.join('; ')}: "${r.where}"`);
}

if (failed) {
  console.error(`readme faces (#4826): ${failed} arm(s) failed`);
  process.exit(1);
}
console.log(`readme faces (#4826): OK — ${rows.length} faces in the README table, ${google.length} on the Google Fonts link, ${rows.length - google.length} self-hosted`);
