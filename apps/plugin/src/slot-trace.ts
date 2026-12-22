/**
 * TRACE BUILD ONLY (#5789): never merged, never shipped. During an update of Banner it reads the rich body slot of every member
 * before and after each step that can touch it, and prints one report to the plugin console when the run ends.
 *
 * IT ONLY READS. No node is written, nothing is awaited and no node is made here, so the update's own calls and their order are
 * unchanged (`test-slot-trace.ts` holds that against a log taken before the tracing went in). It can't rule out that the extra
 * reads change what live Figma does between two calls; the report's reader is told so.
 *
 * THE SLOT IS FOLLOWED THREE WAYS, because each can fail alone: `held` is the handle taken before the first write; `type` is a
 * fresh search of the member for a SLOT; `name` is a fresh search for the layer name the plan gives it.
 */
const DEF = 'banner', LAYER = 'body content';
type Any = any;
type Read = { id: string; type: string; name: string; parent: string; refs: string; kids: string; ok: boolean };
type Step = { text: string; turn: number; reads: string; plain: string };
/** `loose`: the last frame made for this member, searched too, because the slot is in it before it is in the member. */
type Mem = { name: string; root: Any; loose: Any; inside: boolean; held: Any; id0: string; first: string; last: string; steps: Step[]; marks: { what: string; at: number }[]; now: { held: Read; byType: Read; byName: Read } };

let on = true, sink: (s: string) => void = (s) => console.log(s);
let members: Mem[] = [], cur: Mem | null = null, setNode: Any = null, active = false;
let turn = 0, version = '', checks: string[] = [], setSteps: string[] = [], placedBefore: string[] = [], placedAfter: string[] = [];
let counts: Record<string, number> = {};
let quiet = 0;

const get = (f: () => unknown): string => { try { const v = f(); return v === undefined ? 'undefined' : v === null ? 'null' : String(v); } catch (e) { return `THROWS(${String((e as Error)?.message ?? e).slice(0, 60)})`; } };
const NONE: Read = { id: 'none', type: '-', name: '-', parent: '-', refs: '-', kids: '-', ok: false };
const read = (n: Any): Read => {
  if (!n) return NONE;
  const id = get(() => n.id);
  const gone = get(() => n.removed) === 'true' || id.startsWith('THROWS');
  if (gone) return { ...NONE, id: `${id} GONE` };
  const refs = get(() => {
    const r = n.componentPropertyReferences;
    if (!r) return r;
    return Object.keys(r).sort().map((k) => `${k === 'slotContentId' ? 'slot' : k}>${r[k]}`).join('+') || '{}';
  });
  return { id, type: get(() => n.type), name: get(() => n.name), parent: get(() => (n.parent ? `${n.parent.name}(${n.parent.id})` : null)), refs, kids: get(() => (n.children ?? []).length), ok: true };
};
/** The member's own layers, never an instance's insides. */
const search = (root: Any, test: (n: Any) => boolean): Any => {
  try {
    for (const c of root?.children ?? []) {
      if (test(c)) return c;
      if (c.type === 'INSTANCE') continue;
      const hit = search(c, test);
      if (hit) return hit;
    }
  } catch { /* a layer the host will not read: not found */ }
  return null;
};
const bySlot = (root: Any): Any => search(root, (n) => n.type === 'SLOT');
const byLayer = (root: Any): Any => search(root, (n) => n.name === LAYER);
const topOf = (n: Any): Any => { let u = n; try { while (u?.parent && u.parent.type !== 'COMPONENT_SET' && u.parent.type !== 'PAGE' && u.parent.type !== 'DOCUMENT' && u.type !== 'COMPONENT') u = u.parent; } catch { /* unreadable */ } return u; };

const look = (m: Mem): Mem['now'] => {
  const t = bySlot(m.root), l = byLayer(m.root);
  m.inside = !!(t || l);
  return { held: read(m.held), byType: read(t ?? bySlot(m.loose)), byName: read(l ?? byLayer(m.loose)) };
};
const short = (r: Read): string => (r.ok ? `${r.id} ${r.type} "${r.name}" in ${r.parent} refs[${r.refs}] kids ${r.kids}` : r.id);
const say = (n: Mem['now']): string => {
  const t = n.byType.id === n.held.id ? 'type:same' : `type:${short(n.byType)}`;
  const l = n.byName.id === n.held.id ? 'name:same' : `name:${short(n.byName)}`;
  return `held:${short(n.held)} | ${t} | ${l}`;
};
/** The first time each thing happens to a member's slot. The id marker is the one the trace is for. */
const mark = (m: Mem, n: Mem['now'], at: number): string[] => {
  const seen: [string, boolean][] = [
    ['ID CHANGED', (n.held.ok && n.held.id !== m.id0) || (n.byType.ok && n.byType.id !== m.id0) || (n.byName.ok && n.byName.id !== m.id0)],
    ['HELD REFERENCE GONE', !n.held.ok],
    ['NO LONGER A SLOT', n.held.ok && n.held.type !== 'SLOT'],
    ['LAYER RENAMED', n.held.ok && n.held.name !== LAYER],
    ['VISIBLE LINK LOST', n.held.ok && m.first.includes('visible>') && n.held.refs !== 'null' && !n.held.refs.includes('visible>')],
    ['NOT FOUND ANYWHERE', !n.byType.ok && !n.byName.ok],
    ['OUTSIDE THE MEMBER', !m.inside],
  ];
  const fresh = seen.filter(([w, yes]) => yes && !m.marks.some((x) => x.what === w)).map(([w]) => w);
  for (const what of fresh) m.marks.push({ what, at });
  return fresh;
};
const push = (m: Mem, text: string, now: Mem['now'], always: boolean): void => {
  m.now = now;
  const reads = say(now), moved = reads !== m.last;
  if (!always && !moved) { quiet++; return; }
  const at = m.steps.length + 1, marks = mark(m, now, at);
  m.steps.push({ text: `${marks.map((w) => (w === 'ID CHANGED' ? '*** ID CHANGED HERE *** ' : `[${w.toLowerCase()} from here] `)).join('')}${text}`, turn, reads: moved ? reads : '=', plain: '' });
  m.last = reads;
};
/** Something moved while no traced call ran: the host did it by itself, or an untraced write did. */
const between = (m: Mem, next: string): void => { const n = look(m); if (say(n) !== m.last) push(m, `[changed on its own, before: ${next}]`, n, true); };
const label = (n: Any): string => (n && typeof n === 'object' ? `${get(() => n.name)}(${get(() => n.id)})` : String(n));
const owner = (...ns: Any[]): Mem | null => {
  for (const n of ns) { if (!n || typeof n !== 'object') continue; const top = topOf(n), id = get(() => top?.id); const m = members.find((x) => get(() => x.root.id) === id); if (m) return m; }
  return cur;
};
const pageOf = (n: Any): string => get(() => { let u = n; while (u && u.type !== 'PAGE') u = u.parent; return u ? `page "${u.name}"` : 'no page'; });
const guard = (f: () => void): void => { try { f(); } catch (e) { setSteps.push(`the trace itself failed here: ${String((e as Error)?.message ?? e).slice(0, 120)}`); } };
const setState = (): string => get(() => `set ${setNode.id}, slot properties [${Object.keys(setNode.componentPropertyDefinitions ?? {}).filter((k) => setNode.componentPropertyDefinitions[k].type === 'SLOT').join(', ')}]`);

export const slotTrace = {
  /** For the test: off, every call below does nothing but run `f`. */
  use: (o: { on?: boolean; sink?: (s: string) => void }): void => { if (o.on !== undefined) on = o.on; if (o.sink) sink = o.sink; },
  active: (): boolean => active,

  /** The check's reading, so a change between the check and the update shows. */
  checked: (when: string, set: Any): void => { if (!on || get(() => set?.name) !== DEF) return; guard(() => { checks.push(`${when}: ${(set.children ?? []).map((m: Any) => get(() => bySlot(m)?.id ?? 'none')).join(' ')}`); }); },

  begin: (set: Any, build: string): void => {
    if (!on || active || get(() => set?.name) !== DEF) return;
    guard(() => {
      setNode = set; version = build; turn = 0; quiet = 0; setSteps = []; counts = {}; cur = null;
      members = (set.children ?? []).map((root: Any): Mem => {
        const held = bySlot(root) ?? byLayer(root), now = { held: read(held), byType: read(bySlot(root)), byName: read(byLayer(root)) };
        return { name: get(() => root.name), root, loose: null, inside: true, held, id0: now.held.id, first: now.held.refs, last: say(now), steps: [], marks: [], now };
      });
      active = true;
      setSteps.push(`t0 start: ${setState()}, on ${pageOf(set)}`);
    });
  },
  member: (root: Any): void => { if (!active) return; const id = get(() => root?.id); cur = members.find((m) => get(() => m.root.id) === id) ?? null; },
  /** The host got the thread back: a timer ran. */
  turned: (why: string): void => { if (!active) return; turn++; guard(() => { for (const m of members) between(m, `after a timer (${why})`); }); },

  /** One changing call, run exactly once, with the slot read before and after. */
  call: <T>(verb: string, target: unknown, arg: unknown, f: () => T): T => {
    if (!active) return f();
    counts[verb] = (counts[verb] ?? 0) + 1;
    let m: Mem | null = null, text = verb;
    guard(() => {
      m = owner(target, arg);
      text = `${verb} ${label(target)}${arg === undefined ? '' : ` <- ${label(arg)}`}`;
      if (m) between(m, text);
    });
    try {
      const out = f();
      guard(() => { if (m && verb === 'createFrame') m.loose = out; });
      guard(() => { if (m) push(m, `${text}${verb === 'createSlot' || verb.startsWith('create') ? ` made ${label(out)} on ${pageOf(out)}` : ''}`, look(m), true); });
      return out;
    } catch (e) {
      guard(() => { if (m) push(m, `${text} THREW ${String((e as Error)?.message ?? e).slice(0, 90)}`, look(m), true); });
      throw e;
    }
  },
  /** A reference write: every one is read around, and it is printed when it is on the slot or when the slot moved. */
  refs: <T>(node: unknown, field: string, f: () => T): T => {
    if (!active) return f();
    counts.refWrite = (counts.refWrite ?? 0) + 1;
    let m: Mem | null = null, slot = false;
    guard(() => { m = owner(node); if (m) { between(m, `ref ${field}`); slot = get(() => (node as Any).type) === 'SLOT' || get(() => (node as Any).name) === LAYER; } });
    try { return f(); } finally { guard(() => { if (m) push(m, `write reference ${field} on ${label(node)}`, look(m), slot); }); }
  },
  /** A property of the set: added, edited, deleted; or the combine. Every member is read after it. */
  onSet: <T>(what: string, f: () => T): T => {
    if (!active) return f();
    const verb = what.split(' ')[0];
    counts[verb] = (counts[verb] ?? 0) + 1;
    guard(() => { for (const m of members) between(m, what); });
    try { return f(); } finally { guard(() => { setSteps.push(`t${turn} ${what}: ${setState()}`); for (const m of members) push(m, what, look(m), false); }); }
  },
  /** A stretch of plain writes that has just run: printed when it was on the slot, or when the slot moved. */
  step: (what: string | (() => string), node?: unknown): void => {
    if (!active) return;
    guard(() => {
      const m = node === undefined ? cur : owner(node);
      if (m) push(m, typeof what === 'string' ? what : what(), look(m), node !== undefined && (get(() => (node as Any).type) === 'SLOT' || get(() => (node as Any).name) === LAYER));
    });
  },
  /** A stage of the run that is over: every member is read, and a stage that moved a slot is printed on that member. */
  stage: (what: string): void => { if (!active) return; guard(() => { setSteps.push(`t${turn} ${what}: ${setState()}`); for (const m of members) push(m, `[stage] ${what}`, look(m), false); }); },

  /** The placed Banners' slots, read outside the update (`main.ts`), before it and after it. */
  placed: async (root: Any, when: 'before' | 'after'): Promise<void> => {
    if (!on) return;
    const out: string[] = [];
    try {
      const sets = root.findAllWithCriteria({ types: ['COMPONENT_SET'] }).filter((s: Any) => s.name === DEF);
      for (const s of sets) for (const m of s.children) for (const i of await m.getInstancesAsync()) {
        const r = read(bySlot(i) ?? byLayer(i));
        out.push(`${get(() => i.name)}(${get(() => i.id)}) of ${get(() => m.name)}: ${short(r)}`);
      }
    } catch (e) { out.push(`not read: ${String((e as Error)?.message ?? e).slice(0, 120)}`); }
    if (when === 'before') placedBefore = out; else placedAfter = out;
  },

  /** The report. Ids are told apart from the shape of a step, so members that went the same way take one line each. */
  report: (): string => {
    const tidy = (m: Mem): string[] => {
      const seen = new Map<string, string>();
      return m.steps.map((s) => `t${s.turn} ${s.text}\n     ${s.reads}`.replace(/\b(?:I?\d+:\d+(?:;\d+:\d+)*|N:\d+)/g, (id) => { if (!seen.has(id)) seen.set(id, `id${seen.size + 1}`); return seen.get(id)!; }).replace(/^t\d+/, 't'));
    };
    const lines: string[] = [], a = members[0], shape = a ? tidy(a) : [];
    lines.push(`Prism3 slot trace #5789 | ${version}`);
    const changed = members.filter((m) => m.marks.some((x) => x.what === 'ID CHANGED'));
    lines.push(`RESULT: the slot's id changed in ${changed.length} of ${members.length} members.`);
    for (const m of members) lines.push(`  ${m.name}: ${m.id0} -> held ${m.now.held.id}, by type ${m.now.byType.id}, by name ${m.now.byName.id}${m.marks.map((x) => ` | ${x.what} at step ${x.at}`).join('')}`);
    lines.push(`Calls: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}. Timers: ${turn}. Steps that changed nothing and are left out: ${quiet}.`);
    lines.push(`Never called: ${['createSlot', 'combine', 'swapComponent', 'remove', 'addProperty', 'editProperty', 'deleteProperty'].filter((k) => !counts[k]).join(', ') || 'none of the watched calls'}.`);
    lines.push('Slot ids at each check:', ...checks.map((c) => `  ${c}`));
    lines.push('Placed Banners before:', ...placedBefore.map((c) => `  ${c}`));
    lines.push('The set:', ...setSteps.map((s) => `  ${s}`));
    if (a) {
      lines.push(`MEMBER 1, every step: ${a.name}. "=" means the slot reads as it did at the step before.`);
      a.steps.forEach((s, i) => lines.push(` ${i + 1}. t${s.turn} ${s.text}`, ...(s.reads === '=' ? [] : [`      ${s.reads}`])));
    }
    members.slice(1).forEach((m, k) => {
      const mine = tidy(m), off = m.steps.map((_, i) => i).filter((i) => mine[i] !== shape[i]);
      const same = off.length === 0 && mine.length === shape.length;
      lines.push(`MEMBER ${k + 2}: ${m.name}: ${same ? `the same ${mine.length} steps as member 1` : `${mine.length} steps; differs from member 1 (${shape.length} steps) at ${off.length}`}`);
      for (const i of off.slice(0, 12)) lines.push(` ${i + 1}. t${m.steps[i].turn} ${m.steps[i].text}`, ...(m.steps[i].reads === '=' ? [] : [`      ${m.steps[i].reads}`]));
      if (off.length > 12) lines.push(` … and ${off.length - 12} more steps that differ`);
    });
    lines.push('END OF TRACE');
    return lines.join('\n');
  },
  /** Printed in parts, since a browser console folds a very long message. */
  end: (): void => {
    if (!active) return;
    guard(() => { for (const m of members) between(m, 'the end of the run'); });
    active = false;
    let text = '';
    try { text = slotTrace.report(); } catch (e) { text = `Prism3 slot trace #5789: the report failed: ${String((e as Error)?.message ?? e)}`; }
    const parts: string[] = [];
    for (const l of text.split('\n')) { if (!parts.length || parts[parts.length - 1].length + l.length > 7000) parts.push(l); else parts[parts.length - 1] += `\n${l}`; }
    parts.forEach((p, i) => sink(`[slot trace ${i + 1}/${parts.length}]\n${p}`));
  },
  /** One reading after the run, from `main.ts`: what the slots read once Figma has had time, and whether each old id still finds a layer. */
  late: async (find: (id: string) => Promise<unknown>, when: string): Promise<void> => {
    if (!on || !members.length) return;
    const out: string[] = [];
    for (const m of members) {
      const n = look(m);
      let old = 'nothing';
      try { const x = (await find(m.id0)) as Any; if (x) old = short(read(x)); } catch (e) { old = `THROWS(${String((e as Error)?.message ?? e).slice(0, 60)})`; }
      out.push(`  ${m.name}: held ${n.held.id}, by type ${n.byType.id}, by name ${n.byName.id}, refs[${n.byType.refs}]; ${m.id0} now finds ${old === short(n.held) ? 'the same layer' : old}`);
    }
    await slotTrace.placed(setNode?.parent?.parent, 'after');
    sink(`[slot trace, ${when}]\n${out.join('\n')}\nPlaced Banners now:\n${placedAfter.map((c) => `  ${c}`).join('\n')}\nEND OF LATE READING`);
  },
};
