/**
 * A SLOT'S TEXT MOVED OUT TO A TEXT PROPERTY, CARRIED ACROSS AN UPDATE (#3225, owner decision Q-BN2.2 A).
 *
 * Banner's body was a native slot whose default content was one text layer, `placeholder`. Text a designer or an agent
 * typed into a placed instance's slot did not persist for agents, so the sentence moved out: a text part beside the
 * slot, driven by the `body text` property, and the slot stays for rich content behind the `rich body` toggle, off by
 * default and empty. The update changes every member that way, and Figma carries nothing from the old slot to the new
 * property by itself: an instance whose slot held edited text would show the property's default and keep its own text
 * in a hidden slot. So the update carries each placed instance across itself, in two steps around the set's update,
 * as `slot-migration.ts` does for repeating rows:
 *
 *   capture  BEFORE the set is touched, every instance of one of its members in the file is read: its slot (the entry's
 *            `slot`, by layer name) and what that slot holds. Four cases, one per instance:
 *              · the one default text with the default characters: nothing to carry, and the instance is left out;
 *              · the one default text with EDITED characters: `move`, the characters to write into the property;
 *              · anything else (a list, a link, several layers, a renamed layer): `rich`, the content stays in the slot,
 *                which is shown, and the sentence is hidden;
 *              · nothing at all (a designer emptied the body): `empty`, the sentence is hidden so the body stays empty.
 *   fill     AFTER the set is updated, each captured instance gets its properties written with `setProperties` (the
 *            text, or the two toggles), and a `move` instance's slot is cleared of anything the old default left in it.
 *            Read back after: every value written.
 *
 * NOTHING IS SILENT. An instance inside another instance follows the component that holds it and is named, not
 * written; a value the host refuses or does not keep is a miss naming the instance.
 *
 * MEASURED ON THE SHIM, NOT ON A REAL HOST: `setProperties` on a placed instance after its set changed. The first run on
 * the master file is that probe, as it was for `slot-migration.ts`.
 */
import { instancesInFile } from './live-instances';
import { followsHolder } from './slot-holder';
import type { ComponentRename } from '@prism3/engine'; import { layerPart } from '@prism3/engine/components'; import { failureDetail } from './host-detail';   // #4253
import { changedLine, refusedLine, type LoadFaces } from './slot-carry';

type SlotTextEntry = Extract<ComponentRename, { kind: 'slot-text' }>;
type Val = string | boolean;
/** The structural reads this module makes on the host. `figma`'s own nodes satisfy it. */
export type TextMigNode = {
  id?: string; name?: string; type?: string; characters?: string; parent?: TextMigNode | null; children?: readonly TextMigNode[];
  componentProperties?: Record<string, { type?: string; value?: unknown }>;
  getMainComponentAsync?(): Promise<TextMigNode | null>;
  getInstancesAsync?(): Promise<readonly TextMigNode[]>;
  setProperties?(p: Record<string, Val>): void;
  remove?(): void;
};

/** What one placed instance's slot held, and what the update does with it. */
export type SlotTextCase =
  | { kind: 'move'; characters: string }
  | { kind: 'rich'; layers: string[] }
  | { kind: 'empty' };
export type SlotTextCapture = { id: string; name: string; page: string; member: string; case: SlotTextCase; nested?: true;
  /** #5893: read back from an unfinished run, and its text property has been typed into since. Read each time. */ changed?: true;
  /** #5893: read back from an unfinished run, and its slot has been edited since, so `case` is what it holds now and this
   *  is what was saved. Read each time. */ was?: SlotTextCase;
  /** #5890: changed while the update was running. */ meanwhile?: true };
export type SlotTextMigration = { slot: string; property: string; show: string; hide: string; instances: SlotTextCapture[] };

const pageOf = (n: TextMigNode): string => {
  let p = n.parent;
  try { while (p && p.type !== 'PAGE') p = p.parent; } catch { return ''; }
  return String(p?.name ?? '');
};
/** The first layer under `n` (itself excluded) that `pred` accepts, not looking inside nested instances. */
const findOwn = (n: TextMigNode, pred: (x: TextMigNode) => boolean): TextMigNode | undefined => {
  for (const k of n.children ?? []) {
    if (pred(k)) return k;
    if (k.type === 'INSTANCE') continue;
    const f = findOwn(k, pred);
    if (f) return f;
  }
  return undefined;
};
const slotOf = (n: TextMigNode, name: string): TextMigNode | undefined => findOwn(n, (x) => x.type === 'SLOT' && layerPart(x) === name);

/** The instances of a set's members in the file, each once. */
const instancesOf = async (set: TextMigNode, breathe?: () => Promise<void>): Promise<TextMigNode[]> => {
  const out: TextMigNode[] = [];
  const seen = new Set<string>();
  let k = 0;
  for (const m of set.children ?? []) {
    if (breathe && ++k % 24 === 0) await breathe();
    const list = await instancesInFile(m);
    for (const i of list) { const id = String(i.id); if (!seen.has(id)) { seen.add(id); out.push(i); } }
  }
  return out;
};

/** Whether `set` still holds the old shape: a member whose slot (the entry's `slot`) holds the entry's `text` layer. */
export const holdsSlotText = (set: TextMigNode, entry: SlotTextEntry): boolean =>
  (set.children ?? []).some((m) => { const s = slotOf(m, entry.slot); return !!s && (s.children ?? []).some((c) => c.type === 'TEXT' && c.name === entry.text); });

/**
 * Every placed instance of `set` whose slot needs carrying, read as it stands, before the set changes. An instance
 * still showing the default text unedited is left out: after the update it shows the same characters in the property.
 */
export const captureSlotText = async (set: TextMigNode, entry: SlotTextEntry, breathe?: () => Promise<void>): Promise<{ migration: SlotTextMigration; live: Map<string, TextMigNode> }> => {
  const instances: SlotTextCapture[] = [];
  const live = new Map<string, TextMigNode>();
  for (const inst of await instancesOf(set, breathe)) {
    const slot = slotOf(inst, entry.slot);
    if (!slot) continue;
    const member = await inst.getMainComponentAsync?.();
    const kids = [...(slot.children ?? [])];
    // The default characters are the MEMBER's own, read off the main component as it stands before the update.
    const mainText = member ? slotOf(member, entry.slot)?.children?.find((c) => c.type === 'TEXT' && c.name === entry.text) : undefined;
    let c: SlotTextCase | null;
    if (!kids.length) c = { kind: 'empty' };
    else if (kids.length === 1 && kids[0].type === 'TEXT' && kids[0].name === entry.text) {
      const chars = String(kids[0].characters ?? '');
      c = mainText && chars === String(mainText.characters ?? '') ? null : { kind: 'move', characters: chars };
    } else c = { kind: 'rich', layers: kids.map((k) => String(k.name ?? k.type ?? '')) };
    if (!c) continue;
    const cap: SlotTextCapture = { id: String(inst.id), name: String(inst.name ?? ''), page: pageOf(inst), member: String(member?.name ?? ''), case: c };
    if (await followsHolder(inst)) cap.nested = true;
    instances.push(cap);
    if (!cap.nested) live.set(cap.id, inst);
  }
  return { migration: { slot: entry.slot, property: entry.property, show: entry.show, hide: entry.hide, instances }, live };
};

/** #3761: the instances read back from a capture kept on the set (`slot-carry.ts`), found among the set's by id. */
export const keptTextLive = async (set: TextMigNode, kept: readonly SlotTextCapture[], breathe?: () => Promise<void>): Promise<Map<string, TextMigNode>> => {
  const out = new Map<string, TextMigNode>();
  const want = new Set(kept.filter((c) => !c.nested).map((c) => c.id));
  if (!want.size) return out;
  for (const inst of await instancesOf(set, breathe)) if (want.has(String(inst.id))) out.set(String(inst.id), inst);
  return out;
};

const valueOf = (inst: TextMigNode, name: string): unknown => Object.entries(inst.componentProperties ?? {}).find(([k]) => k.split('#')[0] === name)?.[1]?.value;
/**
 * #5893: WHAT A SAVED INSTANCE'S SLOT HOLDS NOW, where that isn't what was saved. Its old text can still be in the slot,
 * and `show` puts the slot back on the canvas, so a person may have worked there since. What they left is carried, as a
 * first read carries it: a lone body text by its words, and anything else, or any content they have shown, in place. An
 * empty slot is the update's own doing, so the saved case stands, as it does once the property holds the saved text: that
 * fill ran, and the slot is the person's. `names`: the slot's layer name, now and before.
 */
export const slotSince = (inst: TextMigNode, entry: SlotTextEntry, names: readonly string[], saved: SlotTextCase): SlotTextCase | undefined => {
  const slot = names.map((x) => slotOf(inst, x)).find(Boolean);
  const kids = [...(slot?.children ?? [])];
  if (!kids.length || (saved.kind === 'move' && valueOf(inst, entry.property) === saved.characters)) return undefined;
  const text = kids.length === 1 && kids[0].type === 'TEXT' && kids[0].name === entry.text ? String(kids[0].characters ?? '') : undefined;
  if (text !== undefined && valueOf(inst, entry.show) !== true) return saved.kind === 'move' && saved.characters === text ? undefined : { kind: 'move', characters: text };
  return { kind: 'rich', layers: text !== undefined ? [text] : kids.map((k) => String(k.name ?? k.type ?? '')) };
};

// ---- the words (DRAFT, for the owner: #3225) -------------------------------------------------------------------

/** What an instance's body held, as a line names it. DRAFT. */
const savedBody = (k: SlotTextCase): string => k.kind === 'move' ? JSON.stringify(k.characters) : k.kind === 'rich' ? `its own content (${k.layers.join(', ')})` : 'an empty body';

/** One instance's line: what the update does with its body. DRAFT. */
export const slotTextLine = (set: string, entry: Pick<SlotTextMigration, 'property' | 'show' | 'hide'>, c: SlotTextCapture): string => {
  const where = `${set} instance "${c.name}"${c.page ? ` on ${c.page}` : ''}`;
  if (c.nested) return `${where}: inside another instance, so it follows the component that holds it and is not changed here.`;
  if (c.changed || c.was) return changedLine(where, savedBody(c.was ?? c.case));
  if (c.case.kind === 'move') return `${where}: its text moves into "${entry.property}" (${JSON.stringify(c.case.characters)}).`;
  if (c.case.kind === 'rich') return `${where}: its content stays in the slot, which is shown ("${entry.show}" on, "${entry.hide}" off): ${c.case.layers.join(', ')}.`;
  return `${where}: its body was emptied, so "${entry.hide}" is turned off and it stays empty.`;
};

/** The set's summary line, then one line per instance, every one listed. DRAFT. */
export const slotTextLines = (set: string, m: SlotTextMigration): string[] => {
  const head = `${set}: the body’s text moves out of the "${m.slot}" slot into "${m.property}".`;
  if (!m.instances.length) return [`${head} No instance in this file changed its body, so none needs carrying.`];
  return [`${head} ${m.instances.length} instance${m.instances.length === 1 ? '' : 's'} in this file changed ${m.instances.length === 1 ? 'its' : 'their'} body and ${m.instances.length === 1 ? 'is' : 'are'} carried across.`, ...m.instances.map((c) => slotTextLine(set, m, c))];
};

// ---- the fill -------------------------------------------------------------------------------------------------

/** `pending`: the instances the fill could not write, whose capture stays kept on the set for the next run: the set's
 *  properties not there yet (#3761), or a value Figma refused (#5892), each a line in `refused`. `left` (#5893): a line for
 *  each instance typed into since. */
export type SlotTextOutcome = { instances: number; moved: number; rich: number; emptied: number; misses: string[]; pending: string[]; refused: string[]; left: string[]; /** #5922: a line for each instance left to the component that holds it. */ follows: string[] };

/**
 * Write each captured instance's properties, after the set was updated. `live` is the capture's own node references;
 * `slotNow` is the slot's layer name after the update (its part may be renamed in the same update). Each instance is
 * read back after its write; a difference is a miss naming it.
 */
export const fillSlotText = async (setName: string, entry: SlotTextEntry, slotNow: string, live: Map<string, TextMigNode>, captured: SlotTextMigration, breathe?: () => Promise<void>, faces?: LoadFaces): Promise<SlotTextOutcome> => {
  const out: SlotTextOutcome = { instances: 0, moved: 0, rich: 0, emptied: 0, misses: [], pending: [], refused: [], left: [], follows: [] };
  let k = 0;
  for (const c of captured.instances) {
    if (c.nested) { out.follows.push(slotTextLine(setName, entry, c)); continue; }
    if (breathe && ++k % 24 === 0) await breathe();
    const inst = live.get(c.id);
    const where = `${setName} instance "${c.name}"`;
    if (!inst) { out.misses.push(`${where}: no longer in the file`); continue; }
    const on = c.page ? `${where} on ${c.page}` : where;
    if (c.changed || c.was) out.left.push(changedLine(on, savedBody(c.was ?? c.case), c.meanwhile));
    if (c.changed) continue;
    const refused = (): void => { if (!out.pending.includes(c.id)) out.pending.push(c.id); out.refused.push(refusedLine(on, savedBody(c.case))); };
    const keys = Object.keys(inst.componentProperties ?? {});
    const keyOf = (bare: string): string | undefined => keys.find((x) => x.split('#')[0] === bare);
    // #3697 H1: a set that stopped part-way is filled too, with no instance skipped. The properties are the SET's, added
    // after the member pass, so a stop after them reaches every instance and a stop inside the pass reaches none. In
    // the second case the slot is already renamed in every member, so the next run cannot read the text again: each
    // instance is a miss naming it, never silent, and is `pending`, so its capture stays kept on the set and the next
    // run carries it (#3761).
    const want: Record<string, Val> = {};
    let lacking = false;
    const need = (bare: string, v: Val): void => { const key = keyOf(bare); if (key) want[key] = v; else { lacking = true; out.misses.push(`${where}: has no "${bare}" property after the update`); } };
    if (c.case.kind === 'move') need(entry.property, c.case.characters);
    else if (c.case.kind === 'rich') { need(entry.show, true); need(entry.hide, false); }
    else need(entry.hide, false);
    if (lacking) out.pending.push(c.id);
    if (!Object.keys(want).length) continue;
    await faces?.(inst);
    try { inst.setProperties?.(want); } catch (err) { out.misses.push(`${where}: values -> REFUSED (${failureDetail(err)})`); refused(); continue; }
    // READ BACK every value written, before the old text goes: until the property holds it, the slot has the only other copy.
    const missed = out.misses.length;
    for (const [key, v] of Object.entries(want)) {
      const got = inst.componentProperties?.[key]?.value;
      if (got !== v) out.misses.push(`${where}: ${key.split('#')[0]} reads ${JSON.stringify(got)}, expected ${JSON.stringify(v)}`);
    }
    if (out.misses.length > missed) { refused(); continue; }
    // A moved body's old text, if the update left it in the (now hidden) slot, goes: the property holds it now. Only that
    // text, in a slot no one has shown: anything else there isn't what was carried, so it stays (#5893).
    if (c.case.kind === 'move' && valueOf(inst, entry.show) !== true) {
      const slot = slotOf(inst, slotNow);
      const { characters } = c.case;
      for (const x of [...(slot?.children ?? [])].filter((k) => k.type === 'TEXT' && k.name === entry.text && k.characters === characters)) { try { x.remove?.(); } catch (err) { out.misses.push(`${where}: the old text in the slot could not be cleared (${failureDetail(err)})`); } }
    }
    out.instances++;
    if (c.case.kind === 'move') out.moved++; else if (c.case.kind === 'rich') out.rich++; else out.emptied++;
  }
  return out;
};
