/**
 * AN EMPTY HUGGING FRAME KEEPS THE SIZE IT HAD, MEASURED ON EVERY BUILT COMPONENT (#6198).
 *
 * Menu item's ten action variants built 124px tall in real Figma where 44 was meant (2026-12-23). Their trailing cell
 * hugs a shortcut that is hidden by default, and a frame with nothing visible to hug keeps `createFrame`'s 100×100. Every
 * offline suite passed, because the stand-in measured such a frame from its hidden children.
 *
 * The stand-in now has the host's rule (`ShimOpts.emptyHugHolds`). This suite builds every component through the real
 * executor into it, at the default brand's own px, and reads the boxes back:
 *
 *  ── every part ── a frame with nothing visible in it, holding 100 on an axis it hugs (a frame a switch hides, as that switch shows it), is named by
 *     component and layer path. Those in `RECORDED` are the ones that may, each with its reason; one no longer found is stale.
 *  ── menu item ── each variant is 44 tall as built, and again after its shortcut goes on and off. Menu read
 *     382 with three items at 124, so with them at 44 it is 142. Typed here from the issue.
 *  ── self-check ── the shape the issue was filed on, the shortcut hidden inside a cell that stays, still reads 124, and
 *     45 after its shortcut goes on and off. Those are the live file's numbers, so the rule can be seen to fail.
 *
 * INDEPENDENCE (docs/34). The sizes are what the stand-in lays out from the built layers. The rule was measured in Figma
 * and is typed in the stand-in; no definition field says a frame is empty.
 */
import { componentDefs, type ComponentDef } from '@prism3/engine/components';
import { file, kidsOf, named, projected, setOf, switchOf } from './layout-file';
import type { Node } from './component-shim';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

const DEFAULT = 100;   // `createFrame`'s size on the host
const H = (n: Node | undefined): number => Math.round((n?.height as number) * 10) / 10;

// ── EVERY PART ──
/** The parts that may hold the default size, by component and layer path, each with its reason. */
const RECORDED: Readonly<Record<string, string>> = {
  'banner/content/textColumn/↳ body content': 'the rich body slot, empty and off by default: 100 tall is the room a designer drops content into',
};
{
  const f = file();
  const missing: string[] = [];
  let members = 0, frames = 0;
  const found = new Map<string, { count: number; first: string }>();
  for (const d of projected) await f.add(d);
  for (const d of projected) {
    if (d.figmaProperties?.emitAsComponents) continue;
    const set = setOf(f.page, d.id);
    if (!set) { missing.push(d.id); continue; }
    for (const m of kidsOf(set)) {
      members++;
      const walk = (n: Node, path: string): void => {
        for (const c of kidsOf(n)) {
          if (c.type === 'INSTANCE') continue;
          const here = path ? `${path}/${String(c.name)}` : String(c.name);
          const layout = c.layoutMode === 'HORIZONTAL' || c.layoutMode === 'VERTICAL';
          if (layout) {
            frames++;
            // A frame its switch hides is judged as that switch shows it, with every other layer the same switch shows.
            const own = c.visible === false ? switchOf(c) : undefined;
            const empty = !kidsOf(c).some((k) => (k.visible !== false || (own !== undefined && switchOf(k) === own)) && k.layoutPositioning !== 'ABSOLUTE');
            const row = c.layoutMode === 'HORIZONTAL';
            const hugW = (row ? c.primaryAxisSizingMode : c.counterAxisSizingMode) !== 'FIXED';
            const hugH = (row ? c.counterAxisSizingMode : c.primaryAxisSizingMode) !== 'FIXED';
            const bv = c.boundVariables as Record<string, unknown>;
            const held = [hugW && !bv.width && c.width === DEFAULT ? 'wide' : '', hugH && !bv.height && c.height === DEFAULT ? 'tall' : ''].filter(Boolean);
            if (empty && held.length) {
              const key = `${d.id}/${here}`;
              const e = found.get(key);
              if (e) e.count++; else found.set(key, { count: 1, first: `${String(m.name)}, ${DEFAULT} ${held.join(' and ')}` });
            }
          }
          walk(c, here);
        }
      };
      walk(m, '');
    }
  }
  const bad = [...found].filter(([k]) => !(k in RECORDED)).map(([k, v]) => `${k} (${v.count} members; first: ${v.first})`);
  const stale = Object.keys(RECORDED).filter((k) => !found.has(k));
  ok(missing.length === 0 && members > 1000 && frames > 1000, `premise: every component is built and read back (${members} members, ${frames} auto-layout frames; missing: ${missing.join(', ') || 'none'})`);
  ok(bad.length === 0, `#6198 empty hug: no part holds ${DEFAULT}px because nothing in it is shown (${bad.length} — ${bad.join(' | ') || 'none'})`);
  ok(stale.length === 0, `#6198 empty hug: every recorded part is still found (stale: ${stale.join(', ') || 'none'})`);

  // ── MENU ──
  const menu = kidsOf(setOf(f.page, 'menu'))[0];
  ok(H(menu) === 142, `#6198 menu: the panel is 142 tall, the live file's 382 less the 80 each of its three items was too tall (${H(menu)})`);
}

// ── MENU ITEM, AND THE SELF-CHECK ──
const item = componentDefs.find((d) => d.id === 'menu-item')!;
const heights = async (d: ComponentDef): Promise<{ built: Set<number>; on: Set<number>; off: Set<number>; members: number }> => {
  const f = file();
  await f.add(d);
  const out = { built: new Set<number>(), on: new Set<number>(), off: new Set<number>(), members: 0 };
  // What the switch does on the host: every layer it is linked to shows, then hides.
  const cells = [d.figmaProperties!.booleans!.shortcut].flatMap((b) => (typeof b === 'string' ? b : b.part));
  for (const m of kidsOf(setOf(f.page, d.id))) {
    out.members++;
    out.built.add(H(m));
    for (const [seen, to] of [[out.on, true], [out.off, false]] as const) {
      for (const c of cells) { const n = named(m, c); if (n) n.visible = to; }
      seen.add(H(m));
    }
  }
  return out;
};
{
  const h = await heights(item);
  const say = (s: Set<number>): string => [...s].join(', ');
  ok(h.members === 15 && say(h.built) === '44', `#6198 menu item: all ${h.members} variants are 44 tall as built (${say(h.built)})`);
  ok(say(h.off) === '44', `#6198 menu item: 44 again once the shortcut has gone on and off (${say(h.off)}; with it on, ${say(h.on)})`);

  const P = item.anatomy!.parts;
  const row = P.row as unknown as { children: string[] };
  const old = { ...item,
    anatomy: { ...item.anatomy!, parts: { ...P, row: { ...row, children: row.children.filter((c) => c !== 'chevronGlyph') }, trailCell: { ...P.trailCell, optional: undefined, children: ['shortcut', 'chevronGlyph'] } } },
    figmaProperties: { ...item.figmaProperties!, booleans: { ...item.figmaProperties!.booleans!, shortcut: { part: 'shortcut', default: false } } },
  } as unknown as ComponentDef;
  const was = await heights(old);
  ok(was.built.has(124) && was.off.has(45), `#6198 self-check: the shape the issue was filed on reads what the real file did, 124 as built and 45 after the shortcut goes on and off (${say(was.built)}; ${say(was.off)})`);
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ empty hug: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
