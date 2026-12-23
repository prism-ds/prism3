/**
 * THE AGENT LINK'S NODE WRITES (#5316, #3147 Phase 2b; command names approved as Q3147.14 A): `set-properties`,
 * `swap-instances` and `restyle-text`.
 *
 * Each writes ONLY through the shared write guard (`agent-write-guard.ts`): the guard clears each listed layer, saves the
 * named version before the first write, and refuses a spec override on an instance, a call that removes or resets, and a
 * write to a layer it did not clear. A command here never calls a node's write methods itself.
 *
 * `set-properties` (T6 in the proposal's §1) sets an instance's COMPONENT PROPERTIES and nothing else: a variant option,
 * a boolean, a text value, or an instance swap to a component imported by key. It never writes a fill, padding, radius or
 * size, so it cannot make a spec override, and it touches no property the edit does not name. Each edit is checked whole
 * before it is written and is all or nothing: one property that cannot be set refuses the edit, with that property named.
 *
 * BOUNDED. An import by key can hang (60 s seen in the Mac mini's queue), so it races `IMPORT_TIMEOUT_MS` and a stalled
 * one refuses only its own edit. `budgetMs` stops the run between edits, with `partial: true` and the rest in `notRun`.
 *
 * ONE OPERATION, "LAYER EDITS" (#5329, owner decision Q5316.1 A, 2026-12-13). Every command here runs through
 * `ACTIONS.layerEdits` in `main.ts`, never straight from the dispatcher: that entry holds the file (`run-guard.ts`), so a
 * panel write waits for it, or is refused during it, and the other way round, as for every other write. The canvas
 * announces it (`agent-run-notice.ts`), and its run gets an Activity row of its own from `layerEditsVerdict` below.
 *
 * `swap-instances` (T7, #5316 part 2) calls `swapComponent` on an instance that is ALREADY THERE, and nothing else. It never
 * makes an instance or inserts one into a slot: an insert into an instance's slot shows locally but never reaches the
 * server (the proposal's §2), and `swapComponent` keeps the layer, its id and its place. The component comes by key
 * (imported, raced against `IMPORT_TIMEOUT_MS`, a stall refusing only its own swap) or by the id of a component in the
 * file. Every result says `serverReadBack: "required"`: a local swap is not proof the server has it.
 *
 * `restyle-text` (T12, #5316 part 2) attaches a text style to a listed text layer ONLY when the style's family, font
 * style (the weight, and italic) and size all equal the layer's, so attaching it moves no glyph's font; anything else is
 * left as it is and listed in `unmatched`. `match-style` takes the one text style that matches (none, or more
 * than one, is listed) among the file's local ones and the library styles `styleKeys` names (#5366), which are imported
 * by key when the first layer needs them, after the named version is saved; `instance-counterpart` takes the style of the same layer in the main component, read from the
 * layer's id (`I<instance>;…;<layer in the main>`). It calls `setTextStyleIdAsync` only, so characters and fills are kept.
 *
 * A LAYER THAT CAN'T BE READ, OR CHANGES WHILE THE RUN WAITS, IS REFUSED ALONE (#5920), as `agent-layer-writes.ts` does
 * (#5835). Before its write each layer is checked again, once nothing is left to wait for (`changedSince`): a run waits on
 * the version, an import and a font. A read that fails AFTER a write never turns it into a refusal: the layer is in `changed`.
 *
 * MAIN THREAD, no plugin typings (the structural `WriteHost`), like `agent-reads.ts`.
 */
import type { ProtectArgs, SetPropertiesArgs, PropValue, SwapInstancesArgs, RestyleTextArgs } from './agent-protocol';
import type { MainToUi } from './messages';
import type { ReadNode } from './agent-reads';
import { GuardBreach, HostRefused, VersionUnsaved, openWriteGuard, protectedBy, type Refused, type Target, type TextStyleLike, type WriteGuard, type WriteHost } from './agent-write-guard';
import { canon } from './persist-figma';

/** How long one import by key may take before its edit is refused. */
export const IMPORT_TIMEOUT_MS = 20_000;

export const errText = (e: unknown): string => (e as Error)?.message ?? String(e);

/** `p`, or a rejection after `ms`. The timer is cleared either way. */
export const within = <T>(p: Promise<T>, ms: number): Promise<T> => new Promise<T>((resolve, reject) => {
  const t = setTimeout(() => reject(new Error(`no answer after ${ms} ms`)), ms);
  p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
});

/** Why a listed layer is not written after all: protected, changed or gone since `same` was read. Null: write it now. */
export const changedSince = (t: Target, protect: ProtectArgs | undefined, same: () => boolean): Refused | null => {
  try {
    const why = protectedBy(t.layer, protect);
    if (why) return { id: t.id, reason: 'protected', rule: why.rule, at: why.at };
    return same() ? null : { id: t.id, reason: 'changed', detail: 'the layer changed during the run' };
  } catch (e) { return { id: t.id, reason: 'unreadable', detail: errText(e) }; }
};
/** #5920: the refusal for a layer that threw before its write. What ends the whole run is thrown on: a guard breach is the
 *  command's defect, and with no version saved nothing may be written. */
const unreadable = (id: string, e: unknown): Refused => {
  if (e instanceof GuardBreach || e instanceof VersionUnsaved) throw e;
  return { id, reason: 'unreadable', detail: errText(e) };
};
/** #5920: a read made after a write landed, or `or` when it can't be made. */
const readBack = <T>(read: () => T, or: T): T => { try { return read(); } catch { return or; } };

/** The instance's property key a name means: the key itself, or the one key whose name before `#` it is. */
const keyFor = (props: Record<string, unknown>, name: string): string | null => {
  if (Object.prototype.hasOwnProperty.call(props, name)) return name;
  const hits = Object.keys(props).filter((k) => k.includes('#') && k.slice(0, k.indexOf('#')) === name);
  return hits.length === 1 ? hits[0] : null;
};

/** A variant property's options, from the main component's set; null when they cannot be read. */
const variantOptions = async (n: ReadNode, key: string): Promise<string[] | null> => {
  try {
    const m = await n.getMainComponentAsync?.();
    const set = m?.parent?.type === 'COMPONENT_SET' ? m.parent : null;
    return set?.componentPropertyDefinitions?.[key]?.variantOptions ?? null;
  } catch { return null; }
};

/** A component imported by key through the guard, or why it was not. */
const importComponent = async (host: WriteHost, guard: WriteGuard, key: string, timeoutMs = IMPORT_TIMEOUT_MS): Promise<ReadNode | string> => {
  let c: ReadNode | null = null, why: string | null = null;
  await guard.importing(async () => { try { c = await within(host.importComponentByKeyAsync!(key), timeoutMs); } catch (e) { why = `the component with key ${key} could not be imported: ${errText(e)}`; } });
  if (why !== null) return why;
  const got = c as ReadNode | null;
  return got?.type === 'COMPONENT' ? got : `key ${key} is not a component`;
};

/** `set-properties`: each edit's properties on its instance, through the guard. */
export const setProperties = async (host: WriteHost, args: SetPropertiesArgs, opts: { importTimeoutMs?: number; now?: () => number } = {}) => {
  const now = opts.now ?? (() => Date.now());
  const started = now();
  const guard = openWriteGuard(host, { cmd: 'set-properties', version: args.version, ids: args.edits.map((e) => e.id), protect: args.protect });
  const changed: Array<{ id: string; prop: string; before: unknown; after: unknown }> = [];
  const refused: Refused[] = [];
  const notRun: string[] = [];
  // Owner-approved wording (#5316, 2026-12-13): every `detail` below is agent-facing.
  for (const [i, edit] of args.edits.entries()) {
    if (args.budgetMs !== undefined && i > 0 && now() - started >= args.budgetMs) { notRun.push(...args.edits.slice(i).map((e) => e.id)); break; }
    try {
      const got = await guard.target(edit.id);
      if (!got.ok) { refused.push(got.refused); continue; }
      const n = got.target.layer;
      if (n.type !== 'INSTANCE') { refused.push({ id: edit.id, reason: 'not-instance', detail: `a ${n.type} layer has no component properties` }); continue; }
      const props = (n.componentProperties ?? {}) as Record<string, { type: string; value: unknown }>;
      const was = canon(props);
      const payload: Record<string, string | boolean> = {};
      const swaps: Array<[prop: string, key: string]> = [];
      let bad: Refused | null = null;
      for (const [name, value] of Object.entries(edit.props) as Array<[string, PropValue]>) {
        const key = keyFor(props, name);
        if (!key) { bad = { id: edit.id, reason: 'unknown-property', prop: name, detail: `the instance has ${Object.keys(props).join(', ') || 'no properties'}` }; break; }
        const type = props[key].type;
        const fail = (detail: string): Refused => ({ id: edit.id, reason: 'bad-value', prop: key, detail });
        if (type === 'BOOLEAN') { if (typeof value !== 'boolean') { bad = fail('a boolean property takes true or false'); break; } payload[key] = value; continue; }
        if (type === 'TEXT') { if (typeof value !== 'string') { bad = fail('a text property takes a string'); break; } payload[key] = value; continue; }
        if (type === 'VARIANT') {
          if (typeof value !== 'string') { bad = fail('a variant property takes one of its options, as a string'); break; }
          const options = await variantOptions(n, key);
          if (options && !options.includes(value)) { bad = fail(`not an option; the options are ${options.join(', ')}`); break; }
          payload[key] = value;
          continue;
        }
        if (type === 'INSTANCE_SWAP') {
          if (typeof value !== 'object' || value === null) { bad = fail('an instance swap property takes { key }: a component key'); break; }
          if (!host.importComponentByKeyAsync) { bad = fail('this host cannot import a component by key'); break; }
          swaps.push([key, value.key]);
          continue;
        }
        bad = fail(`a ${type} property cannot be set`);
        break;
      }
      // #5333: the imports come last, once every other property of the edit is known to be good, and each through the guard,
      // which saves the named version before the first. An edit refused for another reason imports nothing.
      if (!bad) for (const [prop, key] of swaps) {
        const got = await importComponent(host, guard, key, opts.importTimeoutMs);
        if (typeof got === 'string') { bad = { id: edit.id, reason: 'bad-value', prop, detail: got }; break; }
        payload[prop] = got.id;
      }
      if (bad) { refused.push(bad); continue; }
      const before = Object.fromEntries(Object.keys(payload).map((k) => [k, props[k].value]));
      await guard.importing(async () => undefined);
      const stale = changedSince(got.target, args.protect, () => canon(n.componentProperties ?? {}) === was);
      if (stale) { refused.push(stale); continue; }
      try {
        await guard.write(got.target, { call: 'setProperties', args: [payload] });
      } catch (e) {
        if (!(e instanceof HostRefused)) throw e;
        // The host refused the values (a variant combination the set does not hold, say): nothing of this edit landed.
        refused.push({ id: edit.id, reason: 'bad-value', detail: `the host refused the edit: ${errText(e)}` });
        continue;
      }
      // Unread after the write, a property is listed with the value the host took.
      const after = readBack(() => Object.fromEntries(Object.keys(payload).map((k) => [k, (n.componentProperties as Record<string, { value: unknown }> | undefined)?.[k]?.value])), payload as Record<string, unknown>);
      for (const k of Object.keys(payload)) changed.push({ id: edit.id, prop: k, before: before[k], after: after[k] });
    } catch (e) { refused.push(unreadable(edit.id, e)); }
  }
  const v = guard.version();
  return { version: v?.title ?? null, versionId: v?.id ?? null, changed, refused, partial: notRun.length > 0, notRun };
};

/** A component as `swap-instances` reports it. */
type ComponentRef = { id: string; key: string | null; name: string };
const refOf = (c: ReadNode): ComponentRef => ({ id: c.id, key: typeof c.key === 'string' && c.key ? c.key : null, name: String(c.name) });
const sizeOf = (n: ReadNode): { width: number | null; height: number | null } => ({ width: typeof n.width === 'number' ? n.width : null, height: typeof n.height === 'number' ? n.height : null });

/** An instance's component, or null when it can't be read. */
const mainOf = async (n: ReadNode): Promise<ComponentRef | null> => { try { const m = await n.getMainComponentAsync?.(); return m ? refOf(m) : null; } catch { return null; } };

/** `swap-instances`: each listed instance swapped to its component with `swapComponent`, through the guard. Never an insert. */
export const swapInstances = async (host: WriteHost, args: SwapInstancesArgs, opts: { importTimeoutMs?: number; now?: () => number } = {}) => {
  const now = opts.now ?? (() => Date.now());
  const started = now();
  const guard = openWriteGuard(host, { cmd: 'swap-instances', version: args.version, ids: args.swaps.map((s) => s.id), protect: args.protect });
  const swapped: Array<{ id: string; from: ComponentRef | null; to: ComponentRef; sizeBefore: ReturnType<typeof sizeOf>; sizeAfter: ReturnType<typeof sizeOf> }> = [];
  const changed: Array<{ id: string; prop: string; before: unknown; after: unknown }> = [];
  const refused: Refused[] = [];
  const notRun: string[] = [];
  for (const [i, swap] of args.swaps.entries()) {
    if (args.budgetMs !== undefined && i > 0 && now() - started >= args.budgetMs) { notRun.push(...args.swaps.slice(i).map((s) => s.id)); break; }
    try {
      const got = await guard.target(swap.id);
      if (!got.ok) { refused.push(got.refused); continue; }
      const n = got.target.layer;
      // The two details below are new; the import ones are set-properties' approved words.
      if (n.type !== 'INSTANCE') { refused.push({ id: swap.id, reason: 'not-instance', detail: `a ${n.type} layer is not an instance, so it has no component to swap` }); continue; }
      const fail = (detail: string): Refused => ({ id: swap.id, reason: 'bad-value', detail });
      const from = await mainOf(n);
      let c: ReadNode | null;
      if ('key' in swap.to) {
        const key = swap.to.key;
        if (!host.importComponentByKeyAsync) { refused.push(fail('this host cannot import a component by key')); continue; }
        const got = await importComponent(host, guard, key, opts.importTimeoutMs);
        if (typeof got === 'string') { refused.push(fail(got)); continue; }
        c = got;
      } else {
        const localId = swap.to.localId;
        try { c = await host.getNodeByIdAsync(localId); } catch (e) { refused.push(fail(`layer ${localId} could not be read: ${errText(e)}`)); continue; }
        if (!c || c.type !== 'COMPONENT') { refused.push(fail(`layer ${localId} is not a component in this file`)); continue; }
      }
      const to = refOf(c);
      await guard.importing(async () => undefined);
      const main = await mainOf(n);
      const stale = changedSince(got.target, args.protect, () => main?.id === from?.id);
      if (stale) { refused.push(stale); continue; }
      const sizeBefore = sizeOf(n);
      try {
        await guard.write(got.target, { call: 'swapComponent', args: [c] });
      } catch (e) {
        if (!(e instanceof HostRefused)) throw e;
        refused.push({ id: swap.id, reason: 'bad-value', detail: `the host refused the edit: ${errText(e)}` });
        continue;
      }
      swapped.push({ id: swap.id, from, to, sizeBefore, sizeAfter: readBack(() => sizeOf(n), { width: null, height: null }) });
      changed.push({ id: swap.id, prop: 'component', before: from?.name ?? null, after: to.name });
    } catch (e) { refused.push(unreadable(swap.id, e)); }
  }
  const v = guard.version();
  return { version: v?.title ?? null, versionId: v?.id ?? null, swapped, changed, refused, partial: notRun.length > 0, notRun, serverReadBack: 'required' as const };
};

/** Why `restyle-text` left a text layer as it is. */
export type Unmatched = { id: string; reason: 'not-text' | 'mixed' | 'no-style' | 'ambiguous' | 'mismatch' | 'no-counterpart' | 'font-unavailable'; detail: string };
type Font = { family: string; style: string; size: number };
/** A layer's or a style's font, or null when it is mixed (`figma.mixed`) or missing. */
const fontOf = (x: { fontName?: unknown; fontSize?: unknown }): Font | null => {
  const f = x.fontName as { family?: unknown; style?: unknown } | undefined;
  if (!f || typeof f !== 'object' || typeof f.family !== 'string' || typeof f.style !== 'string' || typeof x.fontSize !== 'number') return null;
  return { family: f.family, style: f.style, size: x.fontSize };
};
/** A font style name as it is compared: spaces dropped and lower case, so "Semi Bold" is "SemiBold" (owner decision
 *  on #5354, 2026-12-14). Nothing else is folded: "Bold Italic" is still not "Bold". */
const styleKey = (s: string): string => s.replace(/\s+/g, '').toLowerCase();
/** The fields of `want` that `got` does not equal: family, style (the weight, by `styleKey`) and size, every one compared. */
const fontMisses = (got: Font, want: Font): string[] =>
  (['family', 'style', 'size'] as const).filter((k) => (k === 'style' ? styleKey(got.style) !== styleKey(want.style) : got[k] !== want[k]))
    .map((k) => `${k} ${JSON.stringify(got[k])} vs ${JSON.stringify(want[k])}`);
/** The spacing a style carries beside its font. Not matched on: attaching the style may change them, and each change is
 *  listed beside the style's own (owner decision on #5354, 2026-12-14). */
const SPACING = ['lineHeight', 'letterSpacing'] as const;
/** What a restyle rests on: the fields a text style sets, and what is bound. */
const STYLED = ['textStyleId', 'fontName', 'fontSize', 'textCase', 'textDecoration', 'paragraphIndent', 'paragraphSpacing', 'boundVariables', ...SPACING] as const;
const seenStyled = (n: ReadNode): string => canon(STYLED.map((k) => (n as unknown as Record<string, unknown>)[k]));
const fontText = (f: Font): string => `${f.family} ${f.style} ${f.size}`;

/** `restyle-text`: a text style attached to each listed text layer whose font it matches, through the guard. */
export const restyleText = async (host: WriteHost, args: RestyleTextArgs, opts: { importTimeoutMs?: number; now?: () => number } = {}) => {
  const now = opts.now ?? (() => Date.now());
  const started = now();
  const guard = openWriteGuard(host, { cmd: 'restyle-text', version: args.version, ids: args.ids, protect: args.protect });
  const changed: Array<{ id: string; prop: string; before: unknown; after: unknown }> = [];
  const unmatched: Unmatched[] = [];
  const already: string[] = [];
  const refused: Refused[] = [];
  const notRun: string[] = [];
  let pool: TextStyleLike[] | null = null;
  // #5366: one row per `styleKeys` key once they are imported: the style's name, or why it has none.
  const library: Array<{ key: string; name: string | null; detail?: string }> = [];
  /** The library styles `styleKeys` names, imported together through the guard, each within the import timeout. */
  const importStyles = async (keys: readonly string[]): Promise<TextStyleLike[]> => {
    const load = host.importStyleByKeyAsync?.bind(host);
    if (!load) { library.push(...keys.map((key) => ({ key, name: null, detail: 'this host cannot import a style by key' }))); return []; }
    const got = await guard.importing(() => Promise.all(keys.map(async (key) => {
      // DRAFT (#5366): the two details below.
      try {
        const s = await within(load(key), opts.importTimeoutMs ?? IMPORT_TIMEOUT_MS);
        return s?.type === 'TEXT' ? { key, s } : { key, why: `key ${key} is not a text style` };
      } catch (e) { return { key, why: `the text style with key ${key} could not be imported: ${errText(e)}` }; }
    })));
    library.push(...got.map((g) => ('s' in g ? { key: g.key, name: g.s!.name } : { key: g.key, name: null, detail: g.why })));
    return got.flatMap((g) => ('s' in g ? [g.s!] : []));
  };
  const styleName = async (id: unknown): Promise<string | null> => {
    if (typeof id !== 'string' || !id) return null;
    try { return (await host.getStyleByIdAsync?.(id))?.name ?? id; } catch { return id; }
  };
  // Every `detail` below is agent-facing and new.
  for (const [i, id] of args.ids.entries()) {
    if (args.budgetMs !== undefined && i > 0 && now() - started >= args.budgetMs) { notRun.push(...args.ids.slice(i)); break; }
    try {
      const got = await guard.target(id);
      if (!got.ok) { refused.push(got.refused); continue; }
      const n = got.target.layer as ReadNode & { fontName?: unknown; fontSize?: unknown };
      const leave = (reason: Unmatched['reason'], detail: string) => { unmatched.push({ id, reason, detail }); };
      if (n.type !== 'TEXT') { leave('not-text', `the layer is ${n.type}, not TEXT`); continue; }
      const was = seenStyled(n);
      const font = fontOf(n);
      if (!font) { leave('mixed', 'the layer mixes fonts or sizes, so no one style matches it'); continue; }
      let style: TextStyleLike;
      if (args.mode === 'match-style') {
        if (!host.getLocalTextStylesAsync) { leave('no-style', 'this host cannot list the file\'s text styles'); continue; }
        if (!pool) {
          const local = await host.getLocalTextStylesAsync();
          const imported = args.styleKeys?.length ? await importStyles(args.styleKeys) : [];
          pool = [...local, ...imported.filter((s, k) => !local.some((l) => l.id === s.id) && imported.findIndex((x) => x.id === s.id) === k)];
        }
        const hits = pool.filter((s) => { const f = fontOf(s); return !!f && fontMisses(font, f).length === 0; });
        // DRAFT (#5366): "or imported", said only when the command named library styles.
        const which = args.styleKeys?.length ? 'local or imported' : 'local';
        if (hits.length === 0) { leave('no-style', `no ${which} text style is ${fontText(font)}`); continue; }
        if (hits.length > 1) { leave('ambiguous', `${hits.length} ${which} text styles are ${fontText(font)}: ${hits.map((s) => s.name).join(', ')}`); continue; }
        style = hits[0];
      } else {
        const seg = id.includes(';') ? id.slice(id.lastIndexOf(';') + 1) : null;
        if (!seg) { leave('no-counterpart', 'the layer is not inside an instance'); continue; }
        let twin: ReadNode | null = null;
        try { twin = await host.getNodeByIdAsync(seg); } catch { twin = null; }
        if (!twin) { leave('no-counterpart', `the main component's layer ${seg} could not be read`); continue; }
        const sid = twin.textStyleId;
        if (typeof sid !== 'string' || !sid) { leave('no-style', `the main component's layer ${seg} has no text style`); continue; }
        let s: TextStyleLike | { id: string; name: string } | null = null;
        try { s = (await host.getStyleByIdAsync?.(sid)) ?? null; } catch { s = null; }
        const sf = s ? fontOf(s as TextStyleLike) : null;
        if (!s || !sf) { leave('no-style', `the main component's style ${sid} could not be read`); continue; }
        const miss = fontMisses(font, sf);
        if (miss.length) { leave('mismatch', `the main component's style ${s.name} differs: ${miss.join(', ')}`); continue; }
        style = s as TextStyleLike;
      }
      if (n.textStyleId === style.id) { already.push(id); continue; }
      // #5316 review: the layer's face, and the style's when it is spelled otherwise (`semibold` matches `Semi Bold`):
      // `setTextStyleIdAsync` needs the face the style applies loaded, not only the one the layer has.
      const sf = (style.fontName as { family: string; style: string });
      const faces = [{ family: font.family, style: font.style }, ...(sf.family !== font.family || sf.style !== font.style ? [{ family: sf.family, style: sf.style }] : [])];
      let unloaded: string | null = null;
      for (const f of faces) {
        try { await host.loadFontAsync?.(f); } catch (e) { unloaded = `${f.family} ${f.style} could not be loaded: ${errText(e)}`; break; }
      }
      if (unloaded !== null) { leave('font-unavailable', unloaded); continue; }
      const before = await styleName(n.textStyleId);
      const styleId = style.id, styleTo = style.name;
      await guard.importing(async () => undefined);
      const stale = changedSince(got.target, args.protect, () => seenStyled(n) === was);
      if (stale) { refused.push(stale); continue; }
      const node = n as unknown as Record<string, unknown>;
      const spacingBefore = SPACING.map((k) => node[k]);
      try {
        await guard.write(got.target, { call: 'setTextStyleIdAsync', args: [styleId] });
      } catch (e) {
        if (!(e instanceof HostRefused)) throw e;
        refused.push({ id, reason: 'bad-value', detail: `the host refused the edit: ${errText(e)}` });
        continue;
      }
      changed.push({ id, prop: 'textStyle', before, after: styleTo });
      // What the style moved beside the font: each spacing field that reads differently after, as the host has it.
      for (const [j, k] of SPACING.entries()) {
        const after = readBack(() => node[k], null);
        // #5316 review: a layer whose spacing was mixed across its ranges (`figma.mixed`) had no one value to report: `null`,
        // which the row reads as "Couldn't read", never the host's symbol.
        const prior = spacingBefore[j];
        // #5920: a spacing that can't be read any more is listed as `null`, "Couldn't read": it may have moved.
        if (typeof after === 'object' && JSON.stringify(after) !== JSON.stringify(prior)) changed.push({ id, prop: k, before: typeof prior === 'object' && prior !== null ? prior : null, after });
      }
    } catch (e) { refused.push(unreadable(id, e)); }
  }
  const v = guard.version();
  return { version: v?.title ?? null, versionId: v?.id ?? null, restyled: changed.filter((c) => c.prop === 'textStyle').length, changed, unmatched, already, refused, ...(args.styleKeys ? { styleKeys: library } : {}), partial: notRun.length > 0, notRun };
};

/** #5329: what a node write returns, as far as its Activity row reads it. `set-properties`' result is one; a node write
 *  that joins Layer edits returns the same fields. */
export type NodeWriteResult = {
  readonly version: string | null;
  readonly changed: ReadonlyArray<{ readonly id: string; readonly prop: string; readonly before: unknown; readonly after: unknown }>;
  readonly refused: readonly Refused[];
  readonly notRun: readonly string[];
  /** #5316 part 2: `restyle-text`'s layers left as they are. They keep the row from reading ok, as a refusal does. */
  readonly unmatched?: readonly Unmatched[];
};

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);
const shown = (v: unknown): string => (typeof v === 'string' ? v : JSON.stringify(v) ?? String(v));
/** #5316 part 2: one value as the row shows it. A missing text style and an unreadable component read as words, not
 *  `null` (owner decision on #5354, 2026-12-14); a line height or letter spacing reads in its unit. */
/** The props whose missing value means it could not be read: a swap's old component, and a spacing that was mixed. */
const UNREADABLE_PROPS: ReadonlySet<string> = new Set(['component', 'lineHeight', 'letterSpacing']);
const cell = (prop: string, v: unknown): string => {
  // #5317: an annotation added has no text before, and one removed has none after.
  if (prop === 'annotation' && (v === null || v === undefined)) return LAYER_EDITS_COPY.noAnnotation;
  if (v === null || v === undefined) return prop === 'textStyle' ? LAYER_EDITS_COPY.noStyle : UNREADABLE_PROPS.has(prop) ? LAYER_EDITS_COPY.unreadable : shown(v);
  const u = v as { unit?: unknown; value?: unknown };
  if (typeof v === 'object' && typeof u.unit === 'string') {
    if (u.unit === 'AUTO') return LAYER_EDITS_COPY.auto;
    if (typeof u.value === 'number') return `${u.value}${u.unit === 'PERCENT' ? '%' : u.unit === 'PIXELS' ? 'px' : ` ${u.unit}`}`;
  }
  return shown(v);
};

/** The Layer edits row's words, approved 2026-12-13 (#5329; the title, "Layer edits", Q5316.1 A), and `threwHeadline`, a failed run's row, approved 2026-12-14. */
export const LAYER_EDITS_COPY = {
  headlineAll: (n: number): string => `Changed ${n} ${plural(n, 'layer', 'layers')}`,
  headlineSome: (n: number, of: number): string => `Changed ${n} of ${of} ${plural(of, 'layer', 'layers')} — the rest are listed`,
  saved: (version: string): string => `Saved version ${JSON.stringify(version)} before the first change.`,
  unsaved: 'Wrote nothing, so saved no version.',
  changed: (id: string, prop: string, before: string, after: string): string => `${id} · ${prop}: ${before} → ${after}`,
  refused: (r: Refused): string => `${r.id}: refused — ${r.reason}${r.rule ? ` (${r.rule})` : ''}${r.prop ? `, ${r.prop}` : ''}`,
  notRun: (id: string): string => `${id}: not run — over the time budget`,
  /** A text layer `restyle-text` left as it is. */
  unmatched: (u: Unmatched): string => `${u.id}: left as it is — ${u.reason}`,
  /** A row value where a layer had no text style, or a swap's old component could not be read. */
  noStyle: 'No style',
  unreadable: "Couldn't read",
  /** DRAFT (#5317): an annotation's missing side, when it was added or removed. */
  noAnnotation: 'None',
  /** An automatic line height, where a restyle changed one. */
  auto: 'Auto',
  /** Approved 2026-12-14 (#5329): the headline of a run whose write threw. Its summary and line are `write failed: <detail>`, a head the report knows (`DETAIL_HEADS`). */
  threwHeadline: 'Layer edits did not finish',
} as const;

/** #5329 (Q5316.1 A): a node write's run as the Layer edits row reads it: `ok` when every listed layer was changed;
 *  one line per property changed, layer refused and layer not run. The panel's only: the agent reads `data`. Pure. */
export const layerEditsVerdict = (r: NodeWriteResult): Extract<MainToUi, { type: 'layer-edits-result' }> => {
  const done = new Set(r.changed.map((c) => c.id)).size;
  // Layers, not edits: a layer listed twice counts once (#5338 review N1).
  const unmatched = r.unmatched ?? [];
  const of = new Set([...r.changed.map((c) => c.id), ...r.refused.map((x) => x.id), ...r.notRun, ...unmatched.map((u) => u.id)]).size;
  const ok = r.refused.length === 0 && r.notRun.length === 0 && unmatched.length === 0;
  return {
    type: 'layer-edits-result',
    ok,
    headline: ok ? LAYER_EDITS_COPY.headlineAll(done) : LAYER_EDITS_COPY.headlineSome(done, of),
    summary: r.version !== null ? LAYER_EDITS_COPY.saved(r.version) : LAYER_EDITS_COPY.unsaved,
    lines: [
      ...r.changed.map((c) => LAYER_EDITS_COPY.changed(c.id, c.prop, cell(c.prop, c.before), cell(c.prop, c.after))),
      ...r.refused.map(LAYER_EDITS_COPY.refused),
      ...r.notRun.map(LAYER_EDITS_COPY.notRun),
      ...unmatched.map(LAYER_EDITS_COPY.unmatched),
    ],
  };
};
