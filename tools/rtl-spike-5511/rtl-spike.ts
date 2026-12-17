// THROWAWAY spike for #5511: RTL-ize projected Figma plans. Not shipped.
import { componentDefs } from '../../packages/engine/components/index';
import { figmaAnatomySet } from '../../packages/engine/anatomy-figma';
import { RTL_MIRRORED_GLYPHS } from '../../packages/engine/icon-set';
const defs = componentDefs as any[];
const byId = new Map(defs.map((d) => [d.id, d]));
const KEEP = ['rest', 'default', 'disabled'];
const reduced = (d: any) => {
  const sa = d.figmaProperties?.stateAxis; if (!sa) return d;
  const vals = sa.values.filter((v: string) => KEEP.includes(v)); 
  return { ...d, figmaProperties: { ...d.figmaProperties, stateAxis: { ...sa, values: vals.length ? vals : [sa.values[0]] } } };
};
const partOf = (d: any, name: string) => d.anatomy?.parts?.[name];
type Stat = { rowsReversed: number; padSwaps: number; alignSwaps: number; textAlign: number; pins: number; glyphFlips: number; slotPerGlyph: number; nestRetarget: number; edgeSwaps: number };
const zero = (): Stat => ({ rowsReversed: 0, padSwaps: 0, alignSwaps: 0, textAlign: 0, pins: 0, glyphFlips: 0, slotPerGlyph: 0, nestRetarget: 0, edgeSwaps: 0 });
const swapLR = (k: string) => k.replace(/Left|Right/g, (m) => (m === 'Left' ? 'Right' : 'Left'));
// mode 'contract': only what the `mirror` field says; mode 'structural': every horizontal row unless `never`.
const rtlize = (d: any, n: any, mode: string, rtlFamily: Set<string>, st: Stat): any => {
  const p = partOf(d, n.name); const m = p?.mirror;
  const horiz = n.layoutMode === 'HORIZONTAL' && (n.type === 'FRAME' || n.type === 'CONTENT_SLOT');
  const reverse = mode === 'contract' ? m === 'reverses' : horiz && m !== 'never';
  const out: any = { ...n, bound: { ...(n.bound ?? {}) } };
  if (reverse) {
    const flow = (n.children ?? []).filter((c: any) => !c.pin && !c.absoluteInset && !c.absoluteCenter);
    if (horiz && flow.length > 1) st.rowsReversed++;
    if (horiz && (n.primaryAxisAlignItems === 'MIN' || n.primaryAxisAlignItems === 'MAX')) { out.primaryAxisAlignItems = n.primaryAxisAlignItems === 'MIN' ? 'MAX' : 'MIN'; st.alignSwaps++; }
    const b = n.bound ?? {}; const nb: any = {};
    for (const [k, v] of Object.entries(b)) nb[/Left|Right/.test(k) ? swapLR(k) : k] = v;
    if (b.paddingLeft !== b.paddingRight) st.padSwaps++;
    if (Object.keys(b).some((k) => /(Left|Right)/.test(k) && !/^padding/.test(k))) st.edgeSwaps++;
    out.bound = nb;
    if (n.paddingPx && n.paddingPx.paddingLeft !== n.paddingPx.paddingRight) { st.padSwaps++; out.paddingPx = { ...n.paddingPx, paddingLeft: n.paddingPx.paddingRight, paddingRight: n.paddingPx.paddingLeft }; }
  }
  if (n.pin && (mode === 'structural' || m)) { out.pin = { ...n.pin, edge: n.pin.edge === 'MIN' ? 'MAX' : 'MIN' }; st.pins++; }
  if (n.type === 'TEXT' && n.textAlignHorizontal && n.textAlignHorizontal !== 'CENTER') { st.textAlign++; out.textAlignHorizontal = n.textAlignHorizontal === 'LEFT' ? 'RIGHT' : 'LEFT'; }
  if (m === 'mirrors' && (n.type === 'GLYPH' || n.glyphSvg)) { st.glyphFlips++; out.flipX = true; }
  if (m === 'per-glyph' && n.type === 'INSTANCE_SWAP') st.slotPerGlyph++;
  if (m === 'per-glyph' && n.type === 'GLYPH' && RTL_MIRRORED_GLYPHS.has(String(p?.glyph ?? ''))) { st.glyphFlips++; out.flipX = true; }
  if (n.type === 'NESTED_INSTANCE' && rtlFamily.has(n.nestTarget)) { out.nestTarget = n.nestTarget + '·rtl'; st.nestRetarget++; }
  out.children = (n.children ?? []).map((c: any) => rtlize(d, c, mode, rtlFamily, st));
  if (reverse && horiz) out.children = [...out.children].reverse();
  return out;
};
// Which defs NEED an RTL set (structural): any horizontal row with >1 in-flow child, an asymmetric L/R, a pin,
// a left/right-aligned text, a mirrored glyph, or a nested def that needs one (closure).
const intrinsic = (d: any, plans: any[]): string[] => {
  const why = new Set<string>();
  const walk = (n: any) => {
    const p = partOf(d, n.name);
    const flow = (n.children ?? []).filter((c: any) => !c.pin && !c.absoluteInset && !c.absoluteCenter && (c.visible !== false || c.visibleProp));
    if (n.layoutMode === 'HORIZONTAL' && flow.length > 1 && p?.mirror !== 'never') why.add('row');
    const b = n.bound ?? {};
    if (b.paddingLeft !== b.paddingRight) why.add('asym-padding');
    if (n.paddingPx && n.paddingPx.paddingLeft !== n.paddingPx.paddingRight) why.add('asym-padding');
    if (n.pin) why.add('pin');
    if (n.type === 'TEXT' && (n.textAlignHorizontal === 'LEFT' || n.textAlignHorizontal === 'RIGHT')) why.add('text-align');
    if (p?.mirror === 'mirrors') why.add('glyph');
    if (p?.mirror === 'per-glyph' && process.env.PG) why.add('per-glyph');
    if (p?.radiusEdges && 'start' in p.radiusEdges) why.add('radius-edges');
    if (process.env.ALIGN) {
      if (n.layoutMode === 'VERTICAL' && (n.counterAxisAlignItems === 'MIN' || n.counterAxisAlignItems === 'MAX') && flow.some((c: any) => c.layoutAlign !== 'STRETCH')) why.add('col-align');
      if (n.layoutMode === 'HORIZONTAL' && flow.length === 1 && n.primaryAxisAlignItems === 'MAX') why.add('end-align');
      if (n.type === 'TEXT' && n.textAlignHorizontal !== 'CENTER' && n.textAlignHorizontal !== 'RIGHT' && (n.layoutAlign === 'STRETCH' || n.layoutGrow || n.textAutoResize === 'HEIGHT' || n.textAutoResize === 'TRUNCATE')) why.add('fill-text');
    }
    for (const c of n.children ?? []) walk(c);
  };
  for (const pl of plans) walk(pl.root);
  return [...why];
};
const nestsOf = (plans: any[]) => { const s = new Set<string>(); const w = (n: any) => { if (n.nestTarget) s.add(n.nestTarget); if (n.nestPrefer) s.add(n.nestPrefer); for (const i of n.nestItemPrefer ?? []) s.add(i.prefer); (n.children ?? []).forEach(w); }; plans.forEach((p) => w(p.root)); return s; };
const rows: any[] = [];
const plansBy = new Map<string, any[]>(); const redBy = new Map<string, any[]>();
for (const d of defs) {
  try { plansBy.set(d.id, figmaAnatomySet(d)); redBy.set(d.id, figmaAnatomySet(reduced(d))); } catch (e: any) { rows.push({ id: d.id, err: String(e.message).slice(0, 80) }); }
}
const why = new Map<string, string[]>(); for (const [id, pl] of plansBy) why.set(id, intrinsic(byId.get(id), pl));
const family = new Set([...why].filter(([, w]) => w.length).map(([id]) => id));
let grew = true; while (grew) { grew = false; for (const [id, pl] of plansBy) if (!family.has(id) && [...nestsOf(pl)].some((t) => family.has(t))) { family.add(id); why.get(id)!.push('nests-rtl'); grew = true; } }
const hasMirror = (d: any) => Object.values(d.anatomy?.parts ?? {}).some((p: any) => p.mirror);
let ltrAll = 0, rtlAll = 0;
for (const [id, pl] of plansBy) { const r = redBy.get(id)!; const inF = family.has(id); ltrAll += pl.length; if (inF) rtlAll += r.length;
  rows.push({ id, ltr: pl.length, rtl: inF ? r.length : 0, why: why.get(id)!.join('+') || '-', mirrorField: hasMirror(byId.get(id)) ? 'y' : 'n', states: byId.get(id).figmaProperties?.stateAxis?.values?.length ?? 0 }); }
const mode = process.argv[2] ?? 'table';
if (mode === 'table') { for (const r of rows) console.log(JSON.stringify(r)); console.log('defs', defs.length, 'projected', plansBy.size, 'family', family.size, 'LTR members', ltrAll, 'RTL members', rtlAll); }
else {
  for (const id of ['button', 'text-field', 'dialog']) for (const m of ['contract', 'structural']) {
    const d = byId.get(id); const st = zero(); const out = redBy.get(id)!.map((p) => ({ ...p, root: rtlize(d, p.root, m, family, st) }));
    // nested resolution, one library: each retargeted nest's coordinate must exist among the RTL target's reduced members
    let ok = 0, miss: string[] = []; const tg = new Map<string, number>(); const keys = new Set<string>();
    const coordOf = (pl: any) => ({ ...pl.coord, ...(pl.size ? { size: pl.size } : {}) });
    const chk = (n: any) => { for (const k of Object.keys(n.bound ?? {})) if (/Left|Right/.test(k)) keys.add(k);
      if (n.nestTarget?.endsWith('·rtl')) { const t = n.nestTarget.slice(0, -4); tg.set(t, (tg.get(t) ?? 0) + 1);
        const mem = redBy.get(t) ?? []; const axes = new Set(mem.flatMap((pl: any) => Object.keys(coordOf(pl))));
        const want = Object.entries(n.nestVariant ?? {}).filter(([k]) => axes.has(k));
        const hit = mem.some((pl: any) => want.every(([k, v]) => coordOf(pl)[k] === v));
        if (hit) ok++; else miss.push(`${n.name}->${t}${JSON.stringify(n.nestVariant)}`); }
      (n.children ?? []).forEach(chk); };
    out.forEach((p) => chk(p.root));
    console.log(id, m, 'LTR', plansBy.get(id)!.length, 'RTL', out.length, JSON.stringify(st), 'nestOK', ok, 'nestMiss', [...new Set(miss)].slice(0, 6), 'targets', JSON.stringify([...tg]), 'LRkeys', [...keys].join(','));
  }
}
if (mode === 'extra') {
  let neuRed = 0; const noMf: string[] = [];
  for (const [id, pl] of plansBy) { if (!family.has(id)) neuRed += redBy.get(id)!.length; else if (!hasMirror(byId.get(id))) noMf.push(id); }
  console.log('neutral reduced members', neuRed, '| in family but no mirror field:', noMf.length, noMf.join(' '));
}
