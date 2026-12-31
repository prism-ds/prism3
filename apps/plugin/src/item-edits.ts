/**
 * WHAT LIST ITEM'S, BANNER'S AND TOAST'S UPDATE WOULD LOSE (#2456, #6701). Their text layer goes, and a nested Title takes its
 * place. What somebody typed or restyled on that layer goes with it wherever one is placed, and no update of the set or panel
 * around it can keep it.
 *
 * What Prism3 draws itself is read where it stands: an item inside the List set, the usage panels' template, a spec panel or a
 * usage panel; and the banners and toasts a spec or usage panel shows, the one place Prism3 puts either. EVERY OTHER COPY IS A
 * PERSON'S, on a page or in a component of their own, and is read too (#6701). #2456 left those out on 2026-12-26 because nobody
 * had placed one; a file can have since. While any of these holds an edit that would go, the component waits as it is, and
 * the check and the result name what it waits for. It is held rather than carried over because an edit can be any mix of words,
 * color, style and part of a line, and a Title may not take all of it back.
 *
 * A DUPLICATE OF A PANEL COUNTS TOO, the one copy that does: the line says to copy what is needed, and duplicating the sheet is
 * how most people would. Everywhere else a duplicate is the designer's and its tag reads as none (`tagIsOwn`).
 */
import { DOC_PANEL_KEY, DOC_PANEL_NS, findDocBlock, panelUnedited, UNPRINTED, type PanelApi, type PNode } from './doc-panel';
import { inFile } from './live-instances';
import { SPEC_PANEL_KEY, SPEC_PANEL_NS, tagIsOwn } from './spec-tag';
import { WHY, type Reason } from './update-reasons';

type Root = Pick<PanelApi, 'root'>;

/** The components that wait, each with the text layer that goes. */
const GOES: Readonly<Record<string, string>> = { 'list-item': 'label', banner: 'title', toast: 'message' };
type Planned = { name?: string; type?: string; children?: readonly unknown[] };
const plansText = (n: Planned, name: string): boolean => (n.type === 'TEXT' && n.name === name) || (n.children ?? []).some((c) => plansText(c as Planned, name));
/** Whether an update to `plans` takes that layer away: one that keeps it loses nothing on it. */
export const waitsOnEdits = (t: { def: string; plans: readonly { root: unknown }[] } | undefined): boolean => !!t && t.def in GOES && !t.plans.some((p) => plansText(p.root as Planned, GOES[t.def]));

/** The text layer that goes under `n`: never one inside a component it nests, so none once it holds a Title. */
const ownText = (n: PNode | null | undefined, name = 'label'): PNode | undefined => {
  for (const c of n?.children ?? []) {
    if (c.type === 'TEXT' && c.name === name) return c;
    const d = c.type === 'INSTANCE' ? undefined : ownText(c, name);
    if (d) return d;
  }
  return undefined;
};

const instances = (n: PNode): PNode[] => (n.children ?? []).flatMap((c) => [...(c.type === 'INSTANCE' ? [c] : []), ...instances(c)]);
type Item = { getMainComponentAsync?(): Promise<{ id?: string } | null>; findAll?(f: (n: PNode) => boolean): readonly PNode[] };
/** The layers under `n` whose instance lists something set on them. Each instance lists its own, and an outer one those inside it. */
const setOn = (n: PNode): Set<string> => new Set(instances(n).flatMap((i) => (Array.isArray(i.overrides) ? i.overrides as { id: string; overriddenFields: string[] }[] : []))
  .flatMap((o) => (o.overriddenFields.some((f) => !UNPRINTED.has(f)) ? [String(o.id)] : [])));
/** Whether an item, or a banner, under `n` has words of its own, or a text something was set on. `own` holds each variant's text by the variant's id. */
const itemEdited = async (n: PNode, own: ReadonlyMap<string, PNode>): Promise<boolean> => {
  const changed = setOn(n);
  for (const i of instances(n) as (PNode & Item)[]) {
    const from = own.get(String((await i.getMainComponentAsync?.().catch(() => null))?.id ?? ''));
    const text = from && i.findAll?.((x) => x.type === 'TEXT' && x.name === from.name)[0];
    if (text && (text.characters !== from.characters || changed.has(String(text.id)))) return true;
  }
  return false;
};

const some = (names: readonly string[]): string => `${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}`;
const framesOf = (api: Root, namespace: string, key: string): PNode[] =>
  (api.root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace, keys: [key] } }) as readonly PNode[]).filter((n) => !n.removed);

type Tag = { state?: string; id?: string };
/** A panel's tag, read on a duplicate of it as well; null where there is none. One Figma won't read throws: the panel was found
 *  by that key, so it is unread, not untagged. */
const tagOn = (n: PNode, ns: string, key: string): Tag | null => { const raw = n.getSharedPluginData?.(ns, key) || 'null'; try { return JSON.parse(raw) as Tag | null; } catch { return null; } };
/** A panel as the line names it. A duplicate has the name of the panel it copies, so it says it is one, and its page. */
const named = (n: PNode, tag: { id?: string }): string => {
  let p = n.parent as { type?: string; name?: string; parent?: unknown } | null | undefined;
  while (p && p.type !== 'PAGE') p = p.parent as typeof p;
  return `"${n.name}"${tagIsOwn(n, tag) ? '' : ` (a copy${p?.name ? `, on the page ${p.name}` : ''})`}`;
};

type Copy = PNode & { getMainComponentAsync?(): Promise<{ id?: string } | null> };
/** Whether the text that goes was changed on the placed copy `i`: its words aren't its variant's, or Figma lists something set on it, on
 *  `i` or on an instance `i` is inside. It is found by its id, which ends in the variant's own layer's, since a person can rename it. */
const copyEdited = (i: Copy, from: PNode): boolean => {
  const its = (id: unknown): boolean => String(id).endsWith(`;${String(from.id)}`);
  const find = (n: PNode): PNode | undefined => { for (const c of n.children ?? []) { const t = its(c.id) ? c : c.type === 'INSTANCE' ? undefined : find(c); if (t) return t; } return undefined; };
  const text = find(i) ?? ownText(i, String(from.name));
  if (!text) return false;
  if (text.characters !== from.characters) return true;
  for (let q: PNode | null | undefined = i; q; q = q.parent as PNode | null | undefined)
    if (q.type === 'INSTANCE' && Array.isArray(q.overrides) && (q.overrides as { id: string; overriddenFields: string[] }[]).some((o) => String(o.id) === String(text.id) && o.overriddenFields.some((f) => !UNPRINTED.has(f)))) return true;
  return false;
};
/** The pages with a person's own copies holding an edit that would go, each with how many where there are more. `read`: what Prism3
 *  drew and `editsHeld` has read by then, whose copies aren't a person's to name again. */
const copiesHeld = async (set: PNode, own: ReadonlyMap<string, PNode>, read: ReadonlySet<string>, unread: Reason[], breathe?: () => Promise<void>): Promise<string[]> => {
  const pages = new Map<string, number>();
  for (const m of set.children ?? []) {
    const from = own.get(String(m.id));
    if (!from) continue;
    let copies: Copy[] = [];
    try { copies = inFile(await (m as { getInstancesAsync?(): Promise<readonly Copy[]> }).getInstancesAsync?.()); } catch (e) { unread.push(WHY.unreadIn(`the copies of ${String(set.name)}: ${String(m.name)}`, e)); }
    for (const [k, i] of copies.entries()) {
      if (k % 50 === 49) await breathe?.();
      let page = 'this file';
      try {
        let drawn = false;
        for (let p = i.parent as PNode | null | undefined; p; p = p.parent as PNode | null | undefined) { if (read.has(String(p.id))) { drawn = true; break; } if (p.type === 'PAGE') page = `the page ${String(p.name)}`; }
        if (!drawn && copyEdited(i, from)) pages.set(page, (pages.get(page) ?? 0) + 1);
      } catch (e) { unread.push(WHY.unreadIn(`a copy of ${String(set.name)} on ${page}`, e)); }
    }
    await breathe?.();
  }
  return [...pages].map(([p, n]) => (n > 1 ? `${p} (${n})` : p));
};

/** Why the List item, Banner or Toast set `set` waits: one line for the sets whose items were edited and the placed copies, one for the panels. Empty when
 *  nothing would be lost. A usage panel's lines are typed by Prism3 on List item's layer, and its record can't say which layer
 *  was edited, so any edited one that still has them holds List item, one kept aside or duplicated too. A banner on a panel is
 *  read itself, since Prism3 types nothing on it. One that can't be read holds the set too, on a line of its own with the reason,
 *  and the rest are still read (#6758). DRAFT wording. */
export const editsHeld = async (api: Root, def: string, set: unknown, breathe?: () => Promise<void>): Promise<Reason[]> => {
  const own = new Map(((set as PNode).children ?? []).flatMap((m) => { const t = ownText(m, GOES[def]); return t ? [[String(m.id), t] as const] : []; }));
  if (!own.size) return [];
  const sets: string[] = [], panels: string[] = [], unread: Reason[] = [], drawn = new Set<string>();
  const edited = async (name: () => string, read: () => Promise<boolean>): Promise<boolean> => {
    try { return await read(); } catch (e) { unread.push(WHY.unreadIn(name(), e)); return false; }
  };
  const look = async (n: PNode, ns: string, key: string, read: (tag: Tag) => Promise<boolean>): Promise<void> => {
    let tag: Tag | null = null;
    if (await edited(() => named(n, tag ?? {}), async () => { drawn.add(String(n.id)); tag = tagOn(n, ns, key); if (!tag) drawn.delete(String(n.id)); return !!tag && read(tag); })) panels.push(named(n, tag!));
  };
  if (def !== 'list-item') {
    for (const [ns, key] of [[SPEC_PANEL_NS, SPEC_PANEL_KEY], [DOC_PANEL_NS, DOC_PANEL_KEY]]) for (const n of framesOf(api, ns, key)) {
      await look(n, ns, key, () => itemEdited(n, own));
      await breathe?.();
    }
    const on = [...panels, ...await copiesHeld(set as PNode, own, drawn, unread, breathe)];
    return [...unread, ...(on.length ? [def === 'toast' ? WHY.losesToasts(some(on)) : WHY.losesBanners(some(on))] : [])];
  }
  const list = (api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as readonly PNode[]).filter((s) => s.name === 'list');
  for (const s of [...list, findDocBlock(api)]) for (const m of s?.children ?? []) if (await edited(() => `${s!.name}: ${m.name}`, () => itemEdited(m, own))) sets.push(`${s!.name}: ${m.name}`);
  await breathe?.();
  for (const n of framesOf(api, SPEC_PANEL_NS, SPEC_PANEL_KEY)) await look(n, SPEC_PANEL_NS, SPEC_PANEL_KEY, () => itemEdited(n, own));
  for (const n of framesOf(api, DOC_PANEL_NS, DOC_PANEL_KEY)) {
    await look(n, DOC_PANEL_NS, DOC_PANEL_KEY, async (tag) => (instances(n).some((i) => /^item\d+$/.test(String(i.name)) && ownText(i)) && (tag.state === 'kept' || !(await panelUnedited(api, n))))
      // #6701: the panel's record leaves out what is inside its examples, and Prism3 types nothing there.
      || itemEdited({ children: instances(n).filter((i) => i.name === 'specimen').map((i) => ({ children: [i] })) } as unknown as PNode, own));
    await breathe?.();
  }
  for (const s of [...list, findDocBlock(api)]) if (s) drawn.add(String((s as PNode).id));
  sets.push(...await copiesHeld(set as PNode, own, drawn, unread, breathe));
  return [
    ...unread,
    ...(sets.length ? [WHY.losesItems(some(sets))] : []),
    ...(panels.length ? [WHY.losesLines(panels.length, some(panels))] : []),
  ];
};
