/**
 * The remap matcher (#5563): for a value in a design, which Prism3 role it should be.
 *
 *   npx tsx apps/plugin/test-remap-match.ts
 *
 * THE FILES ARE REAL ONES. Each brand is applied by the plugin's own Apply Theme (`runApplyTheme`) into `FileShim`, and the
 * matcher reads the variables, scopes, aliases and styles that leaves, not a list written here to suit it.
 *
 * HOW OFTEN THE FIRST SUGGESTION IS RIGHT. `SCREEN` is a written list of what a product screen uses each role for, and how
 * much. Its values are taken from each brand in each mode, then handed back with the role's name removed: as they are, and
 * knocked off by a few units, as a hand-kept file has them. The first suggestion is scored against the role the value came
 * from. `LEGACY` is the other direction: values real products carry, that no Prism3 brand produced, with the roles a person
 * would accept written beside each. The table is printed, and the totals are held to floors: a change that makes the
 * suggestions worse fails.
 *
 * INDEPENDENCE (docs/34). The right answers are the roles typed here. The matcher never sees them.
 *
 * Mutations this fails by name (each in `packages/engine/remap-match.ts`, then restored):
 *   · `modeIn` always the default → `modes/…`;
 *   · the scope check dropped → `use/…`;
 *   · `tierOf` always 0 → `shared/plain page roles come first`, `score/…`;
 *   · `Math.abs(x - y) > 5` dropped → `near/a see-through color …`;
 *   · `near !== 'off'` ignored → `settings/near off …`; the `shared === 'first'` clauses dropped → `settings/shared first …`;
 *   · the larger-of-two rule dropped → `near/14 px …`;
 *   · `deltaE2000` replaced by distance in RGB → `near/…` or `score/…`;
 *   · `exactOnly` never true → `near/an inverse role …`, `score/a color from an older product …`;
 *   · a color stored with its own opacity not read → `modes/a role stored as a color and an opacity …`;
 *   · `MARK` not asked of a frame → `real/…: a black band …`, `real/…: a frame is never offered …`; asked of a shape too →
 *     `real/a shape …`.
 */
import { EXAMPLE_BRANDS_JSON as brandsJson, MATCH_SETTINGS, matchPlaces, matchValue, type BrandInput, type FoundValue, type Match, type MatchSettings, type MatchTargets, type Modes } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { brandFamilyFaces } from './src/preload-fonts';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail?: unknown): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail === undefined ? '' : `\n      got: ${JSON.stringify(detail)}`}`); }
};
const section = (s: string): void => console.log(`\n${s}`);

/* ── a themed file, as the matcher's plain data ────────────────────────────────────────────────────────────────────── */
type File = { name: string; targets: MatchTargets; modes: (picks: Record<string, string>) => Modes; id: (tail: string) => string; tail: (id: string | null | undefined) => string };
const themed = async (name: string, input: BrandInput): Promise<File> => {
  const f = new FileShim();
  const plans = themePlans(input);
  (f as unknown as { faces: unknown }).faces = [...plans.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...brandFamilyFaces(plans.brandPlan, plans.textPlan)];
  await runApplyTheme(input, f as any);
  const root = plans.colorPlan.color.create[0].name.split('/')[0];
  const lh = (v: any): string | null => (!v || v.unit === 'AUTO' ? 'AUTO' : `${v.value}${v.unit === 'PERCENT' ? '%' : 'px'}`);
  const targets: MatchTargets = {
    root, variables: f.vars, collections: f.collections.map((c) => ({ id: c.id, defaultModeId: c.modes[0].modeId, modes: c.modes })),
    textStyles: f.styles.text.map((s) => ({ id: s.id, name: s.name, family: s.boundVariables?.fontFamily ?? s.fontName.family, style: s.fontName.style, size: s.boundVariables?.fontSize ?? s.fontSize, lineHeight: lh(s.lineHeight), letterSpacing: lh(s.letterSpacing) })),
    effectStyles: f.styles.effect.map((s) => ({ id: s.id, name: s.name, effects: s.effects.map((e: any) => ({
      type: e.type, color: e.boundVariables?.color ?? (e.color ? hex(e.color) : null), offsetX: e.offset?.x ?? null, offsetY: e.offset?.y ?? null, radius: e.boundVariables?.radius ?? e.radius, spread: e.spread ?? null })) })),
  };
  const names = new Map([...f.vars.map((v) => [v.id, v.name.split('/').slice(1).join('/')] as const), ...f.styles.text.map((s) => [s.id, s.name] as const), ...f.styles.effect.map((s) => [s.id, s.name] as const)]);
  return {
    name, targets,
    modes: (picks) => Object.fromEntries(Object.entries(picks).flatMap(([c, m]) => { const k = f.collections.find((x) => x.name === c); const id = k?.modes.find((x: any) => x.name === m)?.modeId; return k && id ? [[k.id, id]] : []; })),
    id: (tail) => { const hit = [...names].find(([, n]) => n === tail); if (!hit) throw new Error(`${name} has no ${tail}`); return hit[0]; },
    tail: (id) => names.get(id ?? '') ?? '',
  };
};
const hex = (c: { r: number; g: number; b: number; a?: number }): string => `#${[c.r, c.g, c.b, ...((c.a ?? 1) < 1 ? [c.a!] : [])].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;
/** This suite's own reading of a variable, so the matcher's is not the one that says what the right answer is. */
const valueOf = (f: File, id: string, modes: Modes): string | number => {
  const v = f.targets.variables.find((x) => x.id === id)!;
  const c = f.targets.collections.find((x) => x.id === v.variableCollectionId)!;
  const raw = v.valuesByMode[modes[c.id] ?? c.modes[0].modeId] as any;
  const plain = (x: any): any => (x?.type === 'VARIABLE_ALIAS' ? valueOf(f, x.id, modes) : x);
  if (raw?.opacity !== undefined) return `${String(plain(raw.color)).slice(0, 7)}${Math.round(2.55 * plain(raw.opacity)).toString(16).padStart(2, '0')}`;
  return raw?.type === 'VARIABLE_ALIAS' ? plain(raw) : typeof raw === 'object' ? hex(raw) : raw;
};

const brands = brandsJson as unknown as Record<string, BrandInput>;
const files = await Promise.all(Object.entries(brands).map(([k, b]) => themed(k, b)));
const prism3 = files.find((f) => f.name === 'prism3')!;
const harbor = files.find((f) => f.name === 'harbor')!;
const LIGHT = harbor.modes({ color: 'light' });
const color = (value: string, use: FoundValue['use'], was?: string): FoundValue => ({ category: 'color', use, value, ...(was ? { was: { id: 'old', name: was } } : {}) });
const size = (category: 'space' | 'radius' | 'stroke-width', use: FoundValue['use'], value: number): FoundValue => ({ category, use, value });
const first = (f: File, m: Match): string => f.tail(m.candidates[0]?.id);
ok(files.length >= 3 && files.every((f) => f.targets.variables.length > 500 && f.targets.textStyles!.length > 20 && f.targets.effectStyles!.length > 5), `premise: ${files.length} brands, each a themed file with its variables and styles`, files.map((f) => [f.name, f.targets.variables.length, f.targets.textStyles!.length, f.targets.effectStyles!.length]));

section('use — only what the layer can take is offered');
for (const [use, scope] of [['text', 'TEXT_FILL'], ['stroke', 'STROKE_COLOR'], ['frame', 'FRAME_FILL'], ['icon', 'SHAPE_FILL']] as const) {
  const m = matchValue(color(valueOf(harbor, harbor.id('color/text/primary'), LIGHT) as string, use), LIGHT, harbor.targets);
  const scopes = m.candidates.map((c) => harbor.targets.variables.find((v) => v.id === c.id)!.scopes);
  ok(scopes.length > 0 && scopes.every((s) => s.includes(scope)), `use/a color on ${use} is offered ${scope} roles only (${scopes.length})`, m.candidates.slice(0, 5));
}
{
  const gap = matchValue(size('space', 'gap', 16), LIGHT, harbor.targets);
  ok(gap.state === 'exact' && harbor.tail(gap.pick) === 'space/200', 'use/16 px between layers is space/200, not a radius, a size or a primitive', gap);
  const foreign = matchValue(color('#ffffff', 'text'), LIGHT, { ...harbor.targets, root: 'other' });
  ok(foreign.state === 'none', 'use/a variable under another root is never offered', foreign.candidates.slice(0, 3));
  const bound = matchValue({ ...color('#ffffff', 'text'), was: { id: harbor.id('color/text/on-brand'), name: 'x' } }, LIGHT, harbor.targets);
  ok(bound.state === 'bound' && bound.pick === null, 'use/a layer already on a role is left on it', bound);
}

section('modes — compared in the layer\'s own mode and brand');
{
  const [light, dark] = ['light', 'dark'].map((color) => prism3.modes({ color, brand: 'prism3' }));
  const ink = valueOf(prism3, prism3.id('color/text/primary'), light) as string;
  const paper = valueOf(prism3, prism3.id('color/text/primary'), dark) as string;
  ok(first(prism3, matchValue(color(ink, 'text'), light, prism3.targets)) === 'color/text/primary' && first(prism3, matchValue(color(paper, 'text'), dark, prism3.targets)) === 'color/text/primary', 'modes/the dark screen\'s light text and the light screen\'s dark text are both text/primary', [ink, paper]);
  ok(first(prism3, matchValue(color(ink, 'text'), dark, prism3.targets)) !== 'color/text/primary', 'modes/the light screen\'s ink on a dark layer is not');
  const B = prism3.modes({ color: 'light', brand: 'brand-b' });
  const [a, b] = [light, B].map((m) => valueOf(prism3, prism3.id('color/interactive/primary/fill/rest'), m) as string);
  ok(a !== b && first(prism3, matchValue(color(b, 'button'), B, prism3.targets)) === 'color/interactive/primary/fill/rest' && first(prism3, matchValue(color(b, 'button'), light, prism3.targets)) !== 'color/interactive/primary/fill/rest', 'modes/a second brand\'s button color is the button role on that brand\'s layers, and not on the first\'s', [a, b]);
  const split = matchPlaces(color(ink, 'text'), [{ modes: light, layers: 3 }, { modes: dark, layers: 9 }, { modes: { ...light, elsewhere: 'x' }, layers: 2 }], prism3.targets);
  ok(split.length === 2 && split[0].layers === 9 && split[1].layers === 5 && first(prism3, split[1].match) === 'color/text/primary', 'modes/one value on light and dark layers is two answers, and layers that read alike share one', split.map((s) => [s.layers, first(prism3, s.match)]));
  const lost = matchValue(color(ink, 'text'), Object.fromEntries(Object.keys(light).map((c) => [c, 'gone'])), prism3.targets);
  ok(first(prism3, lost) === 'color/text/primary', 'modes/a mode the collection no longer has reads as its default');
}

{
  const dark = prism3.modes({ color: 'dark', brand: 'prism3' });
  const wash = valueOf(prism3, prism3.id('color/foreground/danger-subtle'), dark) as string;
  ok(/^#[0-9a-f]{8}$/.test(wash) && matchValue(color(wash, 'frame'), dark, prism3.targets).candidates.some((c) => c.exact && prism3.tail(c.id) === 'color/foreground/danger-subtle'), `modes/a role stored as a color and an opacity is read as the see-through color it shows (${wash})`);
}

section('near — within ΔE 5 and 4 px, offered and not picked');
{
  const m = (v: FoundValue) => matchValue(v, LIGHT, harbor.targets);
  const gap14 = m(size('space', 'gap', 14));
  ok(gap14.state === 'near' && gap14.pick === null && first(harbor, gap14) === 'space/200' && gap14.candidates.some((c) => harbor.tail(c.id) === 'space/150'), 'near/14 px sits between 12 and 16: the larger first, the other offered', gap14.candidates.slice(0, 3));
  ok(m(size('space', 'gap', 104)).state === 'none' && m(size('space', 'gap', 100)).state === 'near', 'near/4 px off is offered, 8 px off is not');
  const ink = valueOf(harbor, harbor.id('color/text/primary'), LIGHT) as string;
  const nudged = `#${[1, 3, 5].map((i) => Math.min(255, parseInt(ink.slice(i, i + 2), 16) + 3).toString(16).padStart(2, '0')).join('')}`;
  const near = m(color(nudged, 'text'));
  ok(near.state === 'near' && near.pick === null && first(harbor, near) === 'color/text/primary' && near.candidates[0].difference > 0 && near.candidates.every((c) => c.difference <= 5), 'near/a text color a shade off is offered text/primary, with how far off it is', near.candidates.slice(0, 2));
  ok(m(color('#ff00ff', 'text')).state === 'none', 'near/a color nothing is close to has no match');
  ok(!m(color(`${ink}80`, 'text')).candidates.some((c) => harbor.tail(c.id) === 'color/text/primary'), 'near/a see-through color is not offered the solid one');
  const pill = m(size('radius', 'corner', 9999));
  ok(pill.state === 'near' && first(harbor, pill) === 'radius/capsule', 'near/a 9999 px corner is offered the capsule', pill);
}

section('shared — several roles with one value');
const tie = (() => { const v = valueOf(harbor, harbor.id('color/text/on-brand'), LIGHT) as string; return color(v, 'text'); })();
{
  const m = matchValue(tie, LIGHT, harbor.targets);
  ok(m.state === 'choose' && m.pick === null && m.candidates.length > 1, 'shared/roles that share a value are a choice, not a guess', m.candidates.slice(0, 4).map((c) => harbor.tail(c.id)));
  const ink = matchValue(color(valueOf(harbor, harbor.id('color/text/primary'), LIGHT) as string, 'text'), LIGHT, harbor.targets);
  ok(ink.state === 'exact' && harbor.tail(ink.pick) === 'color/text/primary' && ink.candidates.length > 1, 'shared/plain page roles come first: text/primary over the button text that shares its value', ink.candidates.slice(0, 4).map((c) => harbor.tail(c.id)));
}

section('real values — typed in from the review of #6069, on every brand');
for (const f of files) {
  const modes = f.modes({ color: 'light', brand: 'prism3' });
  const m = (v: FoundValue) => matchValue(v, modes, f.targets);
  const names = (x: Match) => x.candidates.map((c) => f.tail(c.id));
  const half = names(m(size('stroke-width', 'stroke', 0.5))), square = names(m(size('radius', 'corner', 0)));
  ok(half[0] === 'border-width/hairline' && square[0] === 'radius/none' && ![...half, ...square].some((n) => n.startsWith('motion/')), `real/${f.name}: a 0.5 px border is the hairline, and no length is offered a motion timing`, [half.slice(0, 3), square.slice(0, 4)]);
  const icon = names(m(color('#ffffff', 'icon')));
  ok(icon[0] === 'color/icon/on-brand', `real/${f.name}: a white icon is offered icon/on-brand before a page's or a card's ground`, icon.slice(0, 3));
  // The owner's answer for a black band (#5563, 2026-12-23): it stays on Skip, or gets a dark page role if one is close.
  const band = m(color('#000000', 'frame'));
  ok(band.state === 'none' && band.pick === null, `real/${f.name}: a black band on a light page has no suggestion, so it stays on Skip`, names(band).slice(0, 5));
  const dark = names(matchValue(color('#111111', 'frame'), f.modes({ color: 'dark', brand: 'prism3' }), f.targets));
  ok(dark[0] === 'color/background/primary', `real/${f.name}: the same band on a dark page is offered the page's own background`, dark.slice(0, 3));
  // Every role that draws on a surface, by the names a person reads; each is asked for by its own exact value.
  const marks = f.targets.variables.map((v) => f.tail(v.id)).filter((n) => /^color\/(inverse\/)?(icon\/|interactive\/[a-z]+\/(icon|indicator|on-fill)|disabled\/(icon|on-fill)$|field\/caret$)/.test(n));
  const slipped = marks.flatMap((n) => names(m(color(String(valueOf(f, f.id(n), modes)), 'frame'))).filter((x) => marks.includes(x)));
  ok(marks.length >= 60 && !slipped.length, `real/${f.name}: a frame is never offered an icon's, a selection mark's, a caret's or a button label's color, even its exact one (${marks.length} roles)`, [...new Set(slipped)].slice(0, 5));
  const style = f.targets.textStyles!.find((s) => s.name === 'body/md/default')!;
  const family = typeof style.family === 'string' ? style.family : valueOf(f, style.family.id, modes) as string;
  const text = names(m({ category: 'text', use: 'type', value: { family, style: 'Regular', size: 16, lineHeight: 'AUTO', letterSpacing: '0%' } }));
  ok(text[0] === 'body/md/default', `real/${f.name}: Regular 16 px with an automatic line height is body text, not a heading`, text.slice(0, 3));
}
{
  const dot = matchValue(color(valueOf(harbor, harbor.id('color/interactive/neutral/indicator/rest'), LIGHT) as string, 'shape'), LIGHT, harbor.targets);
  ok(dot.candidates.some((c) => c.exact && harbor.tail(c.id) === 'color/interactive/neutral/indicator/rest'), 'real/a shape, which a selection mark is drawn with, is still offered the mark\'s color', dot.candidates.slice(0, 3));
}
{
  const solid = matchValue(color('#FFFFFFFF', 'frame'), LIGHT, harbor.targets), short = matchValue(color('#ffffff', 'frame'), LIGHT, harbor.targets);
  ok(solid.candidates[0]?.exact && JSON.stringify(solid) === JSON.stringify(short), 'real/a solid color written with its opacity is the same color', solid.candidates[0]);
  const odd = ((): string => { try { return matchValue(color('GRADIENT', 'frame'), LIGHT, harbor.targets).state; } catch (e) { return `threw ${(e as Error).message}`; } })();
  ok(odd === 'none', 'real/a value that is not a color has no match, and does not throw', odd);
  // The high-contrast light ink: inverse roles and page roles both hold it. On a shape, because the page's are marks' and icons'.
  const both = files.map((f) => { const modes = f.modes({ color: 'hc-light', brand: 'prism3' }); return matchValue(color(valueOf(f, f.id('color/text/primary'), modes) as string, 'shape'), modes, f.targets).candidates.filter((c) => c.exact).map((c) => f.tail(c.id)); });
  const mixed = both.filter((n) => n.some((x) => /^color\/inverse\//.test(x)) && n.some((x) => !/^color\/inverse\//.test(x)));
  ok(mixed.length > 0 && mixed.every((n) => { const i = n.findIndex((x) => /^color\/inverse\//.test(x)); return n.slice(i).every((x) => /^color\/inverse\//.test(x)); }), `shared/inverse roles come after every other role with the same value (${mixed.length} brands hold both)`, both.map((n) => n.slice(0, 12)));
}

section('settings — each open question is one setting');
{
  const at = (v: FoundValue, s: Partial<MatchSettings>) => matchValue(v, LIGHT, harbor.targets, { ...MATCH_SETTINGS, ...s });
  ok(JSON.stringify(MATCH_SETTINGS) === JSON.stringify({ near: 'suggest', colorLimit: 5, sizeLimit: 4, shared: 'ask' }), 'settings/the defaults are the proposal\'s recommendations', MATCH_SETTINGS);
  const g14 = size('space', 'gap', 15);
  ok(at(g14, { near: 'off' }).state === 'none', 'settings/near off: exact matches only');
  ok(harbor.tail(at(g14, { near: 'match' }).pick) === 'space/200' && at(g14, { near: 'suggest' }).pick === null, 'settings/near match: picked without asking; suggest: not');
  ok(at(g14, { sizeLimit: 0.5 }).state === 'none' && at(size('space', 'gap', 104), { sizeLimit: 8 }).state === 'near', 'settings/the size limit moves what is near');
  const off = color('#8a8a8a', 'text');
  ok(at(off, { colorLimit: 0.1 }).state === 'none' && at(off, { colorLimit: 40 }).state === 'near', 'settings/the color limit moves what is near');
  const ask = at(tie, {}).candidates;
  ok(at(tie, { shared: 'first' }).pick === ask[0].id && at(tie, { shared: 'ask' }).pick === null, 'settings/shared first: the first in order is picked; ask: none is');
  const named = { ...tie, was: { id: 'old', name: 'Text / on danger' } };
  ok(harbor.tail(at(named, { shared: 'old-name' }).pick) === 'color/text/on-danger' && at(tie, { shared: 'old-name' }).pick === null && at(named, { shared: 'ask' }).pick === null, 'settings/shared old-name: the old name decides, and with none it asks', at(named, { shared: 'old-name' }));
}

section('text and shadows — whole styles');
{
  const f = harbor;
  const style = f.targets.textStyles!.find((s) => s.name === 'body/md/default')!;
  const read = (p: unknown, modes: Modes) => ((p as { type?: string })?.type === 'VARIABLE_ALIAS' ? valueOf(f, (p as { id: string }).id, modes) : p);
  const set = (modes: Modes) => ({ family: read(style.family, modes) as string, style: style.style as string, size: read(style.size, modes) as number, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing });
  const text = (value: ReturnType<typeof set>): FoundValue => ({ category: 'text', use: 'type', value });
  const top = (m: Match) => m.candidates.map((c) => f.tail(c.id));
  const exact = matchValue(text(set(LIGHT)), LIGHT, f.targets);
  ok(exact.candidates[0]?.exact && top(exact).includes('body/md/default'), 'text/body text is the body style', top(exact).slice(0, 4));
  const px = matchValue(text({ ...set(LIGHT), lineHeight: `${(parseFloat(style.lineHeight!) / 100) * set(LIGHT).size}px` }), LIGHT, f.targets);
  ok(px.candidates[0]?.exact === true, 'text/a line height in px matches the same one in percent', px.candidates[0]);
  const near = matchValue(text({ ...set(LIGHT), size: set(LIGHT).size + 1 }), LIGHT, f.targets);
  ok(near.state === 'near' && near.pick === null, 'text/a size 1 px off is near', near.candidates[0]);
  ok(matchValue(text({ ...set(LIGHT), family: 'Comic Neue' }), LIGHT, f.targets).state === 'none', 'text/another typeface has no match');
  for (const [mode, want] of [['light', 'shadow/md'], ['dark', 'shadow-dark/md'], ['hc-dark', 'shadow-hc-dark/md']] as const) {
    const modes = f.modes({ color: mode });
    const s = f.targets.effectStyles!.find((e) => e.name === want)!;
    const value = s.effects.map((e) => ({ ...e, color: read(e.color, modes) as string, radius: read(e.radius, modes) as number }));
    const m = matchValue({ category: 'effect', use: 'shadow', value }, modes, f.targets);
    ok(first(f, m) === want && m.state === 'exact', `shadow/${want} on a ${mode} layer`, m.candidates.slice(0, 3));
    if (mode === 'light') ok(first(f, matchValue({ category: 'effect', use: 'shadow', value: value.map((e) => ({ ...e, radius: e.radius + 2 })) }, modes, f.targets)) === want, 'shadow/a blur 2 px off is still near it');
  }
}

/* ── how often the first suggestion is right ───────────────────────────────────────────────────────────────────────── */

/** What a product screen uses, how much, and the name an older library might have had for it. */
const SCREEN: readonly [FoundValue['category'], FoundValue['use'], string, number, string][] = [
  ['color', 'text', 'color/text/primary', 12, 'Text/Default'], ['color', 'text', 'color/text/secondary', 7, 'Text/Muted'],
  ['color', 'text', 'color/text/danger', 1, 'Text/Error'], ['color', 'text', 'color/text/success', 1, 'Text/Success'], ['color', 'text', 'color/text/link/default', 2, 'Link/Text'],
  ['color', 'text', 'color/interactive/primary/on-fill', 3, 'Button/Primary on fill'],
  ['color', 'icon', 'color/icon/primary', 4, 'Icon/Default'], ['color', 'icon', 'color/icon/secondary', 3, 'Icon/Muted'], ['color', 'icon', 'color/icon/danger', 1, 'Icon/Error'],
  ['color', 'frame', 'color/background/primary', 4, 'Page/Default'], ['color', 'frame', 'color/background/secondary', 3, 'Page/Secondary'], ['color', 'frame', 'color/foreground/primary', 4, 'Card/Default'],
  ['color', 'frame', 'color/foreground/danger-subtle', 1, 'Fill/Error subtle'], ['color', 'frame', 'color/foreground/brand-subtle', 1, 'Fill/Brand subtle'],
  ['color', 'button', 'color/interactive/primary/fill/rest', 3, 'Button/Primary fill'], ['color', 'button', 'color/interactive/destructive/fill/rest', 1, 'Button/Danger fill'],
  ['color', 'stroke', 'color/border/primary', 3, 'Border/Default'], ['color', 'stroke', 'color/border/secondary', 4, 'Border/Muted'], ['color', 'stroke', 'color/field/border/rest', 2, 'Field/Border'], ['color', 'stroke', 'color/border/danger', 1, 'Border/Error'],
  ['space', 'gap', 'space/050', 2, ''], ['space', 'gap', 'space/100', 5, ''], ['space', 'gap', 'space/150', 3, ''], ['space', 'padding', 'space/200', 6, ''], ['space', 'padding', 'space/300', 4, ''], ['space', 'padding', 'space/400', 2, ''],
  ['radius', 'corner', 'radius/sm', 1, ''], ['radius', 'corner', 'radius/md', 3, ''], ['radius', 'corner', 'radius/lg', 2, ''], ['radius', 'corner', 'radius/capsule', 2, ''],
  ['stroke-width', 'stroke', 'border-width/hairline', 5, ''], ['stroke-width', 'stroke', 'border-width/thick', 1, ''],
];
/** The knocks a hand-kept file has: a few units on a channel, 1 px on a length. Written out, so every run is the same. */
const KNOCKS = [[3, 2, 4], [-3, 1, -2], [2, -4, 1], [-2, -2, 3], [4, 3, -3]];
const knock = (v: string | number, i: number): string | number => (typeof v === 'number' ? (v > 100 ? 100 * v : v < 3 ? v + 0.25 : v + (i % 2 ? 1 : -1))
  : `#${[0, 1, 2].map((k) => Math.min(255, Math.max(0, parseInt(v.slice(1 + 2 * k, 3 + 2 * k), 16) + KNOCKS[i % 5][k])).toString(16).padStart(2, '0')).join('')}${v.slice(7)}`);

type Tally = { layers: number; right: number; alike: number; top3: number; none: number };
const tally = (): Tally => ({ layers: 0, right: 0, alike: 0, top3: 0, none: 0 });
const score = (f: File, modes: Modes, messy: boolean, named: boolean, only?: 'color' | 'size'): Tally => {
  const t = tally();
  SCREEN.forEach(([category, use, role, layers, was], i) => {
    if (only && (category === 'color') !== (only === 'color')) return;
    const held = valueOf(f, f.id(role), modes);
    const m = matchValue({ category, use, value: messy ? knock(held, i) : held, ...(named && was ? { was: { id: 'old', name: was } } : {}) }, modes, f.targets);
    const tops = m.candidates.map((c) => f.tail(c.id));
    t.layers += layers;
    if (!tops.length) t.none += layers;
    if (tops[0] === role) t.right += layers;
    if (tops.length && valueOf(f, m.candidates[0].id, modes) === held) t.alike += layers;
    if (tops.slice(0, 3).includes(role)) t.top3 += layers;
  });
  return t;
};
const pct = (n: number, of: number): string => `${Math.round((100 * n) / of)}%`;
section('score — how often the first suggestion is the right role');
const places: [string, File, Modes][] = files.flatMap((f) => ['light', 'dark'].flatMap((mode): [string, File, Modes][] =>
  (f.name === 'prism3' ? ['prism3', 'brand-b'] : [f.name]).map((b) => [`${b}, ${mode}`, f, f.modes({ color: mode, brand: b })])));
const totals = new Map<string, Tally>();
console.log('  brand and mode         | as they are      | knocked off      | with the old name, knocked off');
for (const [label, f, modes] of places) {
  const cells = ([['clean', false, false], ['messy', true, false], ['named', true, true]] as const).map(([k, messy, named]) => {
    const s = score(f, modes, messy, named);
    const t = totals.get(k) ?? tally();
    for (const key of Object.keys(t) as (keyof Tally)[]) t[key] += s[key];
    totals.set(k, t);
    return `${pct(s.right, s.layers)}, top 3 ${pct(s.top3, s.layers)}`.padEnd(16);
  });
  console.log(`  ${label.padEnd(22)} | ${cells.join(' | ')}`);
}
for (const only of ['color', 'size'] as const) {
  const s = places.map(([, f, m]) => score(f, m, true, false, only)).reduce((a, b) => ({ layers: a.layers + b.layers, right: a.right + b.right, alike: a.alike + b.alike, top3: a.top3 + b.top3, none: a.none + b.none }));
  console.log(`  ${only === 'color' ? 'colors' : 'lengths'} alone, knocked off: ${pct(s.right, s.layers)} right, top 3 ${pct(s.top3, s.layers)}`);
}
for (const [k, t] of totals) console.log(`  all, ${k}: ${pct(t.right, t.layers)} the right role, ${pct(t.alike, t.layers)} the right value, ${pct(t.top3, t.layers)} in the first three, ${pct(t.none, t.layers)} no match`);
// `MISSES=1` lists each wrong first suggestion.
if (process.env.MISSES) for (const [label, f, modes] of places) SCREEN.forEach(([category, use, role], i) => { const m = matchValue({ category, use, value: knock(valueOf(f, f.id(role), modes), i) }, modes, f.targets); if (first(f, m) !== role) console.log(`   ${label}: ${use} ${role} → ${m.candidates.slice(0, 3).map((c) => `${f.tail(c.id)} ${c.difference.toFixed(1)}`).join(', ')}`); });

/** Values older products carry on a light screen, and the roles a person would accept for each. */
const LEGACY: readonly [string, FoundValue['use'], RegExp][] = [
  ['#111827', 'text', /text\/primary/], ['#1f2937', 'text', /text\/primary/], ['#333333', 'text', /text\/(primary|secondary)/], ['#212529', 'text', /text\/primary/], ['#000000de', 'text', /text\/primary/],
  ['#4b5563', 'text', /text\/secondary/], ['#666666', 'text', /text\/secondary/], ['#6b7280', 'text', /text\/secondary/], ['#6c757d', 'text', /text\/secondary/], ['#757575', 'text', /text\/secondary|placeholder/], ['#9ca3af', 'text', /text\/secondary|placeholder|disabled/],
  ['#dc2626', 'text', /danger|destructive/], ['#b91c1c', 'text', /danger|destructive/], ['#d32f2f', 'text', /danger|destructive/], ['#15803d', 'text', /success/], ['#2e7d32', 'text', /success/],
  ['#ffffff', 'frame', /(background|foreground)\//], ['#f9fafb', 'frame', /(background|foreground)\//], ['#f3f4f6', 'frame', /(background|foreground)\//], ['#f5f5f5', 'frame', /(background|foreground)\//], ['#fafafa', 'frame', /(background|foreground)\//], ['#fef2f2', 'frame', /danger-subtle/],
  ['#e5e7eb', 'stroke', /border\/(primary|secondary|tertiary)/], ['#d1d5db', 'stroke', /border\//], ['#cccccc', 'stroke', /border\//], ['#e0e0e0', 'stroke', /border\//], ['#dee2e6', 'stroke', /border\//],
  ['#374151', 'icon', /icon\/(primary|secondary)/], ['#6b7280', 'icon', /icon\/(secondary|tertiary)/], ['#ef4444', 'icon', /danger|destructive/],
];
const legacy = (f: File, colorLimit: number): { answered: number; right: number } => {
  const modes = f.modes({ color: 'light', brand: 'prism3' });
  const got = LEGACY.map(([value, use, want]) => {
    const name = first(f, matchValue(color(value, use), modes, f.targets, { ...MATCH_SETTINGS, colorLimit }));
    if (process.env.MISSES && name && (!want.test(name) || /inverse/.test(name))) console.log(`   ΔE ${colorLimit}, ${f.name}: ${use} ${value} → ${name}`);
    return { answered: name !== '', right: want.test(name) && !/inverse/.test(name) };
  });
  return { answered: got.filter((g) => g.answered).length, right: got.filter((g) => g.right).length };
};
console.log(`  ${LEGACY.length} colors from older products, on each of ${files.length} brands:`);
const older = [5, 8, 12].map((limit) => {
  const t = files.map((f) => legacy(f, limit)).reduce((a, b) => ({ answered: a.answered + b.answered, right: a.right + b.right }));
  console.log(`    within ΔE ${limit}: ${pct(t.answered, LEGACY.length * files.length)} get a suggestion, and ${pct(t.right, t.answered)} of those are a role a person would accept (${t.right} of ${t.answered})`);
  return t;
});
{
  const { clean, messy, named } = Object.fromEntries(totals) as Record<string, Tally>;
  const at = (n: number, t: Tally): number => n / t.layers;
  // Floors, a little under what was measured when they were written. Raise one when the matcher gets better.
  // 92% and 85% until #3928 and #6691, and the matcher didn't change. In light, a field's border and `border/tertiary` are now one
  // color (6 of 776 layers), so a plain page role comes first; and `background/secondary`, knocked off, lands midway to
  // `foreground/primary` (9 more). The right role is still in the first three as often as before.
  ok(at(clean.alike, clean) === 1, `score/as they are, the first suggestion always has the value (${pct(clean.alike, clean.layers)})`);
  ok(at(clean.right, clean) >= 0.91 && at(clean.top3, clean) >= 0.96, `score/as they are, the right role is first at least 91% of the time (${pct(clean.right, clean.layers)})`);
  ok(at(messy.right, messy) >= 0.84 && at(messy.top3, messy) >= 0.92, `score/knocked off, at least 84% (${pct(messy.right, messy.layers)})`);
  ok(at(named.right, named) >= 0.88 && named.right > messy.right, `score/the old name helps (${pct(named.right, named.layers)})`);
  ok(older[0].answered >= 33 && older[0].right / older[0].answered >= 0.95, `score/a color from an older product: at least 95% of the suggestions are acceptable (${older[0].right} of ${older[0].answered})`);
}
{
  const m = matchValue(color('#757575', 'text'), LIGHT, prism3.targets);
  ok(!m.candidates.some((c) => /inverse|hover|pressed/.test(prism3.tail(c.id))), 'near/an inverse role or a state is not offered for a color that is only close to it', m.candidates.slice(0, 3));
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
