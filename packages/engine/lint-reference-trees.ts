/**
 * REFERENCE-TREE GATE (#4703) — the hand-built reference trees under `reference/` hold together: every file parses,
 * every alias lands, and each brand's two copies of its tokens (the Figma export and the DTCG tree) name the same
 * variables.
 *
 *   npx tsx packages/engine/lint-reference-trees.ts
 *
 * ── THE DEFECT ──────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * `CLAUDE.md` ("Working in `reference/`") lists three validations for these trees, plus the `variableId` linkage,
 * and until this gate nothing ran any of them: each rename phase of #4645 proved them with a scratch script that was
 * never committed. Reviewing #4702, one committed mutation changed a DTCG `variableId` and a raw-figma `alias.name`,
 * and every gate passed (`drift`, `lint-client-ids`, `ref-legacy-regression`, `lint-layout-claims`): the regression
 * gate reads color and radius values only.
 *
 * ── WHAT IT READS, AND WHY NOTHING ELSE ─────────────────────────────────────────────────────────────────────────
 *
 * The JSON files under `reference/`, with `fs` and `JSON.parse`, and nothing from the engine: not its reference
 * loaders, not `ref-legacy-regression.ts`, not `figma-names.ts`. Those are this gate's SUBJECT's consumers, and a
 * gate routed through them inherits whatever they tolerate (docs/34 shape 2). The duplication with the engine's own
 * readers is the gate; keep it.
 *
 * Brands are DISCOVERED, never named: every directory directly under `reference/` is a brand, so a renamed or
 * re-rooted brand is read under its new name with no edit here (docs/34 shape 9). Inside a brand:
 *
 *   `tokens/raw-figma/*.json`         the Figma export: `{ $collection, $mode, variables: [{ id, name, alias? }] }`
 *   `tokens/tokens/<mode>/*.json`     the DTCG tree: one wrapper key, tokens carry `$value` and
 *                                     `$extensions.figma.variableId`; `shared/` holds what every mode shares
 *   any other `*.json`                parsed only (component specs, say), and counted, so the reader sees how many
 *
 * ── WHAT FAILS, BY NAME ─────────────────────────────────────────────────────────────────────────────────────────
 *
 *   PARSE           a file is not valid JSON.
 *   NOT JSON        a tracked file under `reference/` is not a `.json` file, so nothing here validates it.
 *   SHAPE           a raw-figma file has no `variables` array, a variable has no `id` or `name`, or a DTCG file
 *                   does not have exactly one wrapper key, the same one as the rest of its brand.
 *   RAW ID          one `VariableID` carries two different names across a brand's raw-figma files.
 *   RAW NAME DUP    one name is held by more than one variable within one collection and one mode (raw
 *                   `$collection` + `$mode`, gathered across every raw-figma file of the brand, so splitting a
 *                   collection over two files hides nothing), which Figma does not allow. Names are compared the
 *                   way COMPOSITE PARTS and VARIABLEID NAME compare them: by segment, case-folded, numeric segments
 *                   by value, so `…/delay` and `…/Delay`, or `…/01` and `…/1`, are one name held twice. Without it
 *                   a second part variable under a composite, or a part renamed onto a sibling's name, would
 *                   collapse into one part.
 *   RAW MODE        a raw-figma file's `$collection` + `$mode` is not, exactly, a collection `name` + `mode` some DTCG
 *                   file of the brand declares in `$extensions.figma`, or a DTCG file declares a pair no raw-figma
 *                   file carries; or either side leaves one of the two unstated. Exact strings, no case-folding or
 *                   trimming: every mode-scoped arm (RAW NAME DUP, COMPOSITE PARTS, ALIAS AGREE) keys on the exact
 *                   mode, so a raw file in `Light` or `light ` was compared by none of them and passed (#4726). DTCG
 *                   files with no `$extensions.figma` (the style files) declare no pair and are not counted.
 *   RAW ALIAS ID    a raw-figma `alias.id` is not a `VariableID` in that brand.
 *   RAW ALIAS NAME  a raw-figma `alias.name` is not the name of the variable its `alias.id` points to.
 *   DTCG ALIAS      a DTCG `{...}` alias does not land on a token (a node with `$value`). It resolves from the root
 *                   or from inside the brand's wrapper key, the two spellings the trees use. A mode file resolves
 *                   against its mode plus `shared/`; a `shared/` file against `shared/` plus EACH mode in turn, so
 *                   an alias that only one mode can satisfy fails in the other.
 *   VARIABLEID      a DTCG `variableId` is not a `VariableID` in that brand's raw-figma files.
 *   VARIABLEID DUP  one `variableId` sits on two different DTCG paths.
 *   VARIABLEID NAME a DTCG token's path is not the name of the raw-figma variable its `variableId` points to. The
 *                   comparison is by segment, case-folded, numeric segments by value (`050` = `50`), and with or
 *                   without the wrapper key. This is the linkage check proper: an id moved to another real
 *                   variable still resolves, so existence alone would pass it (docs/34 shape 5).
 *   VARIABLEID MISSING  a DTCG token has no `variableId` and is neither a style (it carries no `styleId`) nor a
 *                   composite (no raw-figma variable is a part of it, see RAW ORPHAN). Deleting a token's
 *                   `variableId` fails here.
 *                   A path at which any token, in any mode, carries a `variableId` is never a composite, so a
 *                   lost id plus a stray raw variable under the token's name fails both arms instead of hiding.
 *   COMPOSITE PARTS a composite's `$value` keys (`duration`, `delay`, `timingFunction`, ...) are not exactly the last
 *                   name segments of its part variables in the same mode (raw `$mode` against the DTCG file's
 *                   `$extensions.figma.mode`), both ways: deleting one part variable fails here, by structure.
 *                   It also counts the variables behind each part key and fails a key held by more than one, so
 *                   it cannot collapse two parts into one even where RAW NAME DUP would not see them (the same
 *                   name in two collections of one mode). The two arms key a part by the same `norm`.
 *   RAW ORPHAN      a raw-figma variable is named by no DTCG token's `variableId` and is not a part of a composite:
 *                   a DTCG token with no `variableId` whose path is the variable's name minus its last segment
 *                   (a motion transition's `duration`, `timingFunction`, ...). Deleting a linked DTCG token, or its
 *                   `variableId`, fails here.
 *   ALIAS AGREE     for one variable in one mode, the DTCG token and the raw-figma variable alias different targets,
 *                   or one aliases and the other does not: a value changed in one tree only. The mode is the raw
 *                   file's `$mode` against the DTCG file's `$extensions.figma.mode`; a DTCG token with no raw
 *                   variable in its mode fails here too (MODE PAIR).
 *   UNREPRESENTED   a brand the walk did not reach, a tracked file it did not parse, or a brand that yielded no
 *                   raw-figma variable, no DTCG token, no linked `variableId`, no checked alias in either tree, or no
 *                   raw-figma collection/mode paired with a DTCG one.
 *                   The expectation is `git ls-files reference/`, enumerated apart from the walk, so a walk that
 *                   skips a brand fails here instead of passing on fewer files (docs/34 "did it look?").
 *
 * ── WHAT IT DOES NOT CHECK ──────────────────────────────────────────────────────────────────────────────────────
 *
 * Values. A color or a dimension changed consistently in both trees passes; `ref-legacy-regression.ts` holds the
 * values the engine reproduces, and a value nothing reproduces has no oracle outside the files.
 *
 * Reverse coverage is checked by structure, with no list of exceptions (VARIABLEID MISSING, RAW ORPHAN): a brand's
 * motion transitions are one composite token each in DTCG and several part variables in raw-figma, and text and
 * effect styles carry a `styleId` instead of a `variableId`. Both shapes are recognized from the files, so a
 * composite or a style added later needs no edit here. Which parts a composite has is checked (COMPOSITE PARTS, which
 * counts the variables behind each part, and RAW NAME DUP, both keyed by the same `norm`); a part is not linked by id, so its value and alias are not
 * compared with the composite's matching `$value` key: swapped part names, or a part aliasing a different duration,
 * pass (#4725).
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localeFreeCompare } from './locale-free-order';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const REF = 'reference';

const failures: string[] = [];
const fail = (arm: string, msg: string) => failures.push(`${arm}: ${msg}`);

type Json = unknown;
const isObj = (v: Json): v is Record<string, Json> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Every file under `dir`, relative to the repo root, sorted. */
function walk(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs, { withFileTypes: true })
    .sort((a, b) => localeFreeCompare(a.name, b.name))
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

const parsed = new Set<string>();
function readJson(rel: string): Json | undefined {
  try {
    const v = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
    parsed.add(rel);
    return v;
  } catch (e) {
    fail('PARSE', `${rel}: ${(e as Error).message}`);
    return undefined;
  }
}

/** Segment-wise, case-folded, numeric segments by value — the one tolerance between a raw name and a DTCG path. */
const norm = (segments: string[]) =>
  segments.map((s) => (/^\d+$/.test(s) ? String(Number(s)) : s.toLowerCase())).join('.');

interface Token {
  file: string;
  mode: string; // the directory under tokens/tokens
  figmaMode: string | undefined; // the file's $extensions.figma.mode
  path: string[];
  node: Record<string, Json>;
}

interface BrandReport {
  brand: string;
  rawFiles: number;
  rawVars: number;
  rawAliases: number;
  dtcgFiles: number;
  modes: string[];
  tokens: number;
  dtcgAliases: number;
  linked: number;
  agreed: number;
  styled: number;
  composites: number;
  parts: number;
  modePairs: number;
  otherFiles: number;
}

function checkBrand(brand: string): BrandReport {
  const base = path.join(REF, brand);
  const rawDir = path.join(base, 'tokens', 'raw-figma');
  const dtcgDir = path.join(base, 'tokens', 'tokens');
  const all = walk(base).filter((f) => f.endsWith('.json'));
  const rawFiles = all.filter((f) => f.startsWith(rawDir + path.sep));
  const dtcgFiles = all.filter((f) => f.startsWith(dtcgDir + path.sep));
  const other = all.filter((f) => !rawFiles.includes(f) && !dtcgFiles.includes(f));
  for (const f of other) readJson(f);

  // ── raw-figma ──
  const rawName = new Map<string, string>(); // VariableID → name
  const rawAlias = new Map<string, string | null>(); // `${id}|${$mode}` → alias target name, or null
  const rawEntries: { file: string; mode: string; id: string; name: string; alias: Record<string, Json> | undefined }[] = [];
  // `${$collection}|${$mode}` → normalized name → every (file, id, name) holding it, across all of the brand's raw files
  const holders = new Map<string, Map<string, { file: string; id: string; name: string }[]>>();
  const rawPairs = new Map<string, string[]>(); // `${$collection}|${$mode}` → the raw files carrying it
  for (const f of rawFiles) {
    const j = readJson(f);
    if (j === undefined) continue;
    if (!isObj(j) || !Array.isArray(j.variables)) {
      fail('SHAPE', `${f}: no \`variables\` array`);
      continue;
    }
    if (typeof j.$collection !== 'string' || typeof j.$mode !== 'string')
      fail('RAW MODE', `${f}: \`$collection\` and \`$mode\` must both be strings (${JSON.stringify(j.$collection)}, ${JSON.stringify(j.$mode)})`);
    const mode = String(j.$mode);
    const cm = `${String(j.$collection)}|${mode}`;
    rawPairs.set(cm, [...(rawPairs.get(cm) ?? []), f]);
    if (!holders.has(cm)) holders.set(cm, new Map());
    const byName = holders.get(cm)!;
    for (const v of j.variables) {
      if (!isObj(v) || typeof v.id !== 'string' || typeof v.name !== 'string') {
        fail('SHAPE', `${f}: a variable has no string \`id\` or \`name\``);
        continue;
      }
      const prior = rawName.get(v.id);
      if (prior !== undefined && prior !== v.name) fail('RAW ID', `${f}: ${v.id} is "${v.name}" here, "${prior}" elsewhere`);
      rawName.set(v.id, v.name);
      const alias = isObj(v.alias) ? v.alias : undefined;
      rawAlias.set(`${v.id}|${mode}`, alias && typeof alias.name === 'string' ? alias.name : null);
      rawEntries.push({ file: f, mode, id: v.id, name: v.name, alias });
      const key = norm(v.name.split('/'));
      byName.set(key, [...(byName.get(key) ?? []), { file: f, id: v.id, name: v.name }]);
    }
  }
  for (const [cm, byName] of [...holders].sort(([a], [b]) => localeFreeCompare(a, b))) {
    const [collection, mode] = cm.split('|');
    for (const [key, hs] of [...byName].sort(([a], [b]) => localeFreeCompare(a, b)))
      if (hs.length > 1)
        fail(
          'RAW NAME DUP',
          `${brand}: collection "${collection}", mode "${mode}": "${key}" is held by ${hs.length} variables (` +
            hs.map((h) => `"${h.name}" ${h.id} in ${h.file}`).join('; ') + ')',
        );
  }
  let rawAliases = 0;
  for (const e of rawEntries) {
    if (!e.alias) continue;
    rawAliases++;
    const target = rawName.get(String(e.alias.id));
    if (target === undefined) fail('RAW ALIAS ID', `${e.file}: "${e.name}" aliases ${String(e.alias.id)}, not a VariableID in ${brand}`);
    else if (target !== e.alias.name)
      fail('RAW ALIAS NAME', `${e.file}: "${e.name}" aliases ${String(e.alias.id)} as "${String(e.alias.name)}", but that variable is "${target}"`);
  }

  // ── DTCG ──
  const tokens: Token[] = [];
  const pathsByMode = new Map<string, Set<string>>();
  const dtcgPairs = new Map<string, string[]>(); // `${figma.collection.name}|${figma.mode}` → the DTCG files declaring it
  let wrapper: string | undefined;
  for (const f of dtcgFiles) {
    const mode = path.relative(dtcgDir, f).split(path.sep)[0];
    if (!pathsByMode.has(mode)) pathsByMode.set(mode, new Set());
    const j = readJson(f);
    if (j === undefined) continue;
    const keys = isObj(j) ? Object.keys(j).filter((k) => !k.startsWith('$')) : [];
    if (!isObj(j) || keys.length !== 1) {
      fail('SHAPE', `${f}: expected exactly one wrapper key, found ${keys.length}`);
      continue;
    }
    if (wrapper === undefined) wrapper = keys[0];
    else if (wrapper !== keys[0]) fail('SHAPE', `${f}: wrapper key "${keys[0]}", the rest of ${brand} uses "${wrapper}"`);
    const ext = isObj(j.$extensions) && isObj(j.$extensions.figma) ? j.$extensions.figma : {};
    const figmaMode = typeof ext.mode === 'string' ? ext.mode : undefined;
    if (isObj(j.$extensions) && 'figma' in j.$extensions) {
      const collection = isObj(ext.collection) && typeof ext.collection.name === 'string' ? ext.collection.name : undefined;
      if (collection === undefined || figmaMode === undefined)
        fail('RAW MODE', `${f}: \`$extensions.figma\` declares no string \`collection.name\` and \`mode\` to pair with a raw-figma file`);
      else dtcgPairs.set(`${collection}|${figmaMode}`, [...(dtcgPairs.get(`${collection}|${figmaMode}`) ?? []), f]);
    }
    const visit = (n: Json, p: string[]) => {
      if (!isObj(n)) return;
      if ('$value' in n) {
        tokens.push({ file: f, mode, figmaMode, path: p, node: n });
        pathsByMode.get(mode)!.add(p.join('.'));
        return;
      }
      for (const [k, v] of Object.entries(n)) if (!k.startsWith('$')) visit(v, [...p, k]);
    };
    visit(j, []);
  }

  // every raw-figma (collection, mode) is one a DTCG file declares, and every declared one has a raw-figma file:
  // exact strings, so `Light` or `light ` is a mode no mode-scoped arm would ever compare (#4726)
  let modePairs = 0;
  const declared = (pairs: Map<string, string[]>, collection: string) =>
    [...pairs.keys()].filter((k) => k.split('|')[0] === collection).map((k) => JSON.stringify(k.slice(collection.length + 1))).sort(localeFreeCompare);
  for (const [cm, files] of [...rawPairs].sort(([a], [b]) => localeFreeCompare(a, b))) {
    const [collection] = cm.split('|');
    const mode = cm.slice(collection.length + 1);
    if (dtcgPairs.has(cm)) modePairs++;
    else
      fail('RAW MODE', `${files.join(', ')}: collection "${collection}", mode ${JSON.stringify(mode)} is declared by no DTCG file ` +
        `(DTCG modes for "${collection}": ${declared(dtcgPairs, collection).join(', ') || 'none'})`);
  }
  for (const [cm, files] of [...dtcgPairs].sort(([a], [b]) => localeFreeCompare(a, b))) {
    const [collection] = cm.split('|');
    const mode = cm.slice(collection.length + 1);
    if (!rawPairs.has(cm))
      fail('RAW MODE', `${files.join(', ')}: collection "${collection}", mode ${JSON.stringify(mode)} has no raw-figma file ` +
        `(raw-figma modes for "${collection}": ${declared(rawPairs, collection).join(', ') || 'none'})`);
  }

  const modes = [...pathsByMode.keys()].sort(localeFreeCompare);
  const shared = pathsByMode.get('shared') ?? new Set<string>();
  const overlays = modes.filter((m) => m !== 'shared');
  const scopeOf = (mode: string): { label: string; paths: Set<string> }[] =>
    mode === 'shared'
      ? overlays.length
        ? overlays.map((o) => ({ label: `shared+${o}`, paths: new Set([...shared, ...pathsByMode.get(o)!]) }))
        : [{ label: 'shared', paths: shared }]
      : [{ label: `${mode}+shared`, paths: new Set([...pathsByMode.get(mode)!, ...shared]) }];

  const strings = (v: Json, out: string[] = []): string[] => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
    else if (isObj(v)) Object.values(v).forEach((x) => strings(x, out));
    return out;
  };

  // A composite is a token with no `variableId` whose path is the parent of at least one raw-figma variable's name,
  // and at which no token carries a `variableId` in any mode: a path linked elsewhere is a token that lost its id, and
  // a stray raw variable under its name must not turn it into a composite (that pair would hide both errors).
  const parentKeys = (name: string): string[] => {
    const parent = name.split('/').slice(0, -1);
    return parent.length ? [norm(parent), norm([wrapper ?? '', ...parent])] : [];
  };
  const rawParents = new Set([...rawName.values()].flatMap(parentKeys));
  const idOf = (t: Token): string | undefined => {
    const ext = isObj(t.node.$extensions) && isObj(t.node.$extensions.figma) ? t.node.$extensions.figma : undefined;
    return ext && typeof ext.variableId === 'string' && ext.variableId ? ext.variableId : undefined;
  };
  const styleOf = (t: Token): string | undefined => {
    const ext = isObj(t.node.$extensions) && isObj(t.node.$extensions.figma) ? t.node.$extensions.figma : undefined;
    return ext && typeof ext.styleId === 'string' && ext.styleId ? ext.styleId : undefined;
  };
  const linkedPaths = new Set(tokens.filter((t) => idOf(t)).map((t) => norm(t.path)));
  const compositePaths = new Set(
    tokens.filter((t) => !idOf(t) && !linkedPaths.has(norm(t.path)) && rawParents.has(norm(t.path))).map((t) => norm(t.path)),
  );
  // A composite's parts, by mode: the last name segment of every raw variable under its path, in that raw `$mode`,
  // with every variable behind each part key (more than one is a collapse, failed in COMPOSITE PARTS).
  const partsOf = (t: Token): Map<string, string[]> => {
    const out = new Map<string, string[]>();
    for (const e of rawEntries)
      if (e.mode === String(t.figmaMode) && parentKeys(e.name).includes(norm(t.path))) {
        const k = norm([e.name.split('/').at(-1)!]);
        out.set(k, [...(out.get(k) ?? []), `"${e.name}" ${e.id}`]);
      }
    return out;
  };

  let dtcgAliases = 0;
  let linked = 0;
  let agreed = 0;
  let styled = 0;
  let composites = 0;
  const pathOfId = new Map<string, string>();
  const usedIds = new Set<string>();
  const scopes = new Map(modes.map((m) => [m, scopeOf(m)]));
  for (const t of tokens) {
    const where = `${t.file}: ${t.path.join('.')}`;
    // aliases
    for (const s of strings(t.node.$value)) {
      for (const m of s.matchAll(/\{([^{}]+)\}/g)) {
        dtcgAliases++;
        const ref = m[1];
        for (const sc of scopes.get(t.mode)!) {
          if (!sc.paths.has(ref) && !sc.paths.has(`${wrapper}.${ref}`)) fail('DTCG ALIAS', `${where} → {${ref}} does not resolve in ${sc.label}`);
        }
      }
    }
    // linkage
    const id = idOf(t);
    if (!id) {
      if (styleOf(t)) styled++;
      else if (compositePaths.has(norm(t.path))) {
        composites++;
        // which parts exist is structure: the composite's `$value` keys and its parts' last segments, both ways
        const v = t.node.$value;
        const keys = new Set(isObj(v) ? Object.keys(v).map((k) => norm([k])) : []);
        const parts = partsOf(t);
        for (const k of [...keys].sort(localeFreeCompare))
          if (!parts.has(k)) fail('COMPOSITE PARTS', `${where}: $value key "${k}" has no raw-figma part variable in mode "${t.figmaMode}"`);
        for (const [k, held] of [...parts].sort(([a], [b]) => localeFreeCompare(a, b))) {
          if (!keys.has(k)) fail('COMPOSITE PARTS', `${where}: raw-figma part "${k}" (mode "${t.figmaMode}") is not a key of its $value`);
          if (held.length > 1)
            fail('COMPOSITE PARTS', `${where}: part "${k}" (mode "${t.figmaMode}") is held by ${held.length} raw-figma variables (${held.join(', ')})`);
        }
      }
      else fail('VARIABLEID MISSING', `${where}: no variableId, no styleId, and no raw-figma variable is a part of it`);
      continue;
    }
    usedIds.add(id);
    const pj = t.path.join('.');
    const prior = pathOfId.get(id);
    if (prior !== undefined && prior !== pj) fail('VARIABLEID DUP', `${where}: ${id} is also on ${prior}`);
    pathOfId.set(id, pj);
    const name = rawName.get(id);
    if (name === undefined) {
      fail('VARIABLEID', `${where}: ${id} is not a VariableID in ${brand}'s raw-figma files`);
      continue;
    }
    const tp = norm(t.path);
    const rn = norm(name.split('/'));
    if (tp !== rn && tp !== norm([wrapper ?? '', ...name.split('/')])) {
      fail('VARIABLEID NAME', `${where}: ${id} is "${name}" in raw-figma`);
      continue;
    }
    linked++;
    // the two trees alias the same thing, in the same mode
    const key = `${id}|${t.figmaMode}`;
    if (!rawAlias.has(key)) {
      fail('ALIAS AGREE', `${where}: MODE PAIR — no raw-figma variable ${id} in mode "${t.figmaMode}"`);
      continue;
    }
    const rawTarget = rawAlias.get(key)!;
    const v = t.node.$value;
    const dtcgTarget = typeof v === 'string' && /^\{[^{}]+\}$/.test(v) ? v.slice(1, -1) : null;
    const same =
      rawTarget === null || dtcgTarget === null
        ? rawTarget === dtcgTarget
        : norm(dtcgTarget.split('.')) === norm(rawTarget.split('/')) ||
          norm([wrapper ?? '', ...dtcgTarget.split('.')]) === norm(rawTarget.split('/')) ||
          norm(dtcgTarget.split('.')) === norm([wrapper ?? '', ...rawTarget.split('/')]);
    if (!same)
      fail('ALIAS AGREE', `${where}: DTCG ${dtcgTarget === null ? 'holds a value' : `aliases {${dtcgTarget}}`}, raw-figma ${rawTarget === null ? 'holds a value' : `aliases "${rawTarget}"`} (mode "${t.figmaMode}")`);
    else agreed++;
  }

  // every raw variable is linked by id, or is a part of a composite
  let parts = 0;
  for (const [id, name] of [...rawName].sort(([a], [b]) => localeFreeCompare(a, b))) {
    if (usedIds.has(id)) continue;
    if (parentKeys(name).some((k) => compositePaths.has(k))) parts++;
    else fail('RAW ORPHAN', `${brand}: "${name}" (${id}) is named by no DTCG variableId and is not a part of a composite token`);
  }

  const report: BrandReport = {
    brand,
    rawFiles: rawFiles.length,
    rawVars: rawName.size,
    rawAliases,
    dtcgFiles: dtcgFiles.length,
    modes,
    tokens: tokens.length,
    dtcgAliases,
    linked,
    agreed,
    styled,
    composites,
    parts,
    modePairs,
    otherFiles: other.length,
  };
  const empty = (
    [
      ['raw-figma variable', report.rawVars],
      ['raw-figma alias', report.rawAliases],
      ['DTCG token', report.tokens],
      ['DTCG alias', report.dtcgAliases],
      ['linked variableId', report.linked],
      ['raw-figma collection/mode paired with DTCG', report.modePairs],
    ] as const
  ).filter(([, n]) => n === 0);
  for (const [what] of empty) fail('UNREPRESENTED', `${brand}: no ${what} checked (looked in ${rawDir} and ${dtcgDir})`);
  return report;
}

// ── the walk ──
const brands = fs
  .readdirSync(path.join(ROOT, REF), { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
  .sort(localeFreeCompare);
const reports = brands.map(checkBrand);

// ── the expectation, enumerated apart from the walk ──
const tracked = execFileSync('git', ['ls-files', '-z', '--', REF], { cwd: ROOT, encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
  .map((f) => f.split('/').join(path.sep));
const trackedBrands = [...new Set(tracked.filter((f) => f.split(path.sep).length > 2).map((f) => f.split(path.sep)[1]))].sort(localeFreeCompare);
const walked = new Set(reports.map((r) => r.brand));
for (const b of trackedBrands) if (!walked.has(b)) fail('UNREPRESENTED', `${REF}/${b}: tracked, and the walk never reached it`);
if (trackedBrands.length === 0) fail('UNREPRESENTED', `git ls-files names no file under ${REF}/`);
for (const f of tracked) {
  if (!f.endsWith('.json')) fail('NOT JSON', `${f}: nothing here validates it`);
  else if (!parsed.has(f) && !failures.some((x) => x.startsWith(`PARSE: ${f}:`))) fail('UNREPRESENTED', `${f}: tracked, and never parsed`);
}

// ── report ──
for (const r of reports) {
  console.log(
    `${r.brand}: ${r.rawFiles} raw-figma files, ${r.rawVars} variables, ${r.rawAliases} aliases checked; ` +
      `${r.dtcgFiles} DTCG files over ${r.modes.length} modes (${r.modes.join(', ')}), ${r.tokens} tokens, ${r.dtcgAliases} aliases resolved; ` +
      `${r.linked} variableIds linked by name, ${r.agreed} alias pairs agreeing; ` +
      `${r.styled} style tokens (styleId), ${r.composites} composite tokens over ${r.parts} raw part variables; ` +
      `${r.modePairs} collection/mode pairs matched; ` +
      `${r.otherFiles} other files parsed`,
  );
}
console.log(`${brands.length} brands walked, ${trackedBrands.length} tracked; ${parsed.size} files parsed, ${tracked.length} tracked.`);

if (failures.length) {
  console.error(`\nlint-reference-trees: FAIL — ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log('lint-reference-trees: PASS — every reference tree parses, resolves and links.');
