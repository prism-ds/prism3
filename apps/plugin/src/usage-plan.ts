/**
 * A COMPONENT'S USAGE, PLANNED AS SHEETS (#4488, Q4488.2 A; #7135): Overview, Variants and Guidance, in the drawings approved there
 * (comment 7970217852) and on #7135. Pure: `usage-sheet.ts` draws it and adds no word but what only the set knows, a size's height and how
 * many variants there are. Variants is there only where it has something to show.
 *
 * ONE SOURCE. The words are the engine's doc section model (`docSections`), which the Markdown page renders too. Where each
 * section went:
 *
 *   Overview                        About, When to use and When not to use, in the narrow column
 *   Last changed in                 the narrow column
 *   Anatomy                         Overview, the numbered example and a row for each part
 *   Styles                          Overview: At a glance as examples, Properties as rows. Variants: Sizes, and every value in every state
 *   Theming                         Overview: At a glance stands on a stage in Light and one in Dark (Q4488.4 A)
 *   In this family, Related         Overview, as rows whose names link to their sets
 *   Built from                      Overview, a row for each component inside it, with what it does here (#7135)
 *   Used in (from every def)        Overview, the components that hold this one, and a row for each family member held elsewhere (#7135)
 *   Usage guidelines                Guidance: How to use it and Right to left in the narrow column, then Do and Don't
 *   Accessibility, Content          Guidance, as rows
 *   What each text holds (Content)  Variants: How much text fits, measured on the set, and a row for each text (#7135)
 *   Building it in code             the docs site alone, as before (`PANEL_OMITS`)
 *
 * EVERY CUT IS TODAY'S (`doc-panel.ts`): two sentences for a purpose, all of Avoid when, one for a part and for a row of
 * Accessibility, and `PANEL_DO_ITEMS` Do and Don't items with a line that says how many there are.
 *
 * EXAMPLES ARE NAMED BY WHAT THEY ARE, never by a layer: `where` says which axis values one has, and the drawing finds the
 * set's variant. So a set with fewer sizes than its definition draws the ones it has.
 *
 * DRAFT, FOR THE OWNER: every word in `USAGE_WORDS`.
 */
import { RTL_STATES, docSections, type ComponentDef, type DocSection, componentDefs } from '@prism3/engine/components';
import { PANEL_DO_ITEMS, PANEL_FULL_ROWS, anatomyEntry, anatomyMarks, familyRef, firstSentences, lastChangedFor, nameInFamily, panelFamily, plain, type HasRtl, type LinkItem, type PanelReleases } from './doc-panel';
import type { PlaceId } from './brand-words';
import type { AnatomyMark } from './part-markers';
import { PAST, counted } from './agent-facts';
import { FIT_WIDTH, type UsageFit } from './text-fit';
import { fnv } from './style-guide';

const listed = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** A value or an axis as words: `focus-visible` → `focus visible`, `iconPosition` → `icon position`, `true` → `on`. */
export const words = (s: string): string => (s === 'true' ? 'on' : s === 'false' ? 'off' : s).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ').toLowerCase();
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** DRAFT wording. */
export const USAGE_WORDS = {
  sheets: { overview: 'Overview', variants: 'Variants', guidance: 'Guidance' },
  about: 'About', use: 'When to use', avoid: 'When not to use', changed: 'Last changed',
  examples: 'Examples',
  how: 'How to use it', rtl: 'Right to left',
  glance: 'At a glance', anatomy: 'Anatomy', sizes: 'Sizes', states: 'States', properties: 'Properties', family: 'In this family', built: 'Built from', used: 'Used in', related: 'Related',
  doDont: 'Do and Don’t', accessibility: 'Accessibility', content: 'Content',
  glanceLine: (axis: string | undefined, modes: readonly string[], inverse: boolean): string => {
    const on = [...(modes.length ? [`in ${listed(modes.map(cap))}`] : []), ...(inverse ? ['on the inverse surface'] : [])];
    return `${axis ? cap(axis) : 'The default'}${on.length ? `, ${on.join(' and ')}` : ''}.`;
  },
  anatomyLine: 'Each part’s number is on the example.',
  sizesLine: 'Chosen once, when placed.',
  statesLine: (look: string | undefined, inverse: boolean, codeOnly: readonly string[]): string => `${look ? `Each ${look} in each state` : 'Each state'}${inverse ? ', on both surfaces' : ''}.${codeOnly.length ? ` ${cap(listed(codeOnly))} ${codeOnly.length > 1 ? 'exist' : 'exists'} in code only.` : ''}`,
  parts: 'Optional parts', allOn: 'all on',
  partsLine: (off: boolean, on: boolean, several: boolean): string => `${off ? `Each part that is off by default, switched on by itself${several ? ', then all of them' : ''}. Their names are tinted.` : ''}${on ? `${off ? ' ' : ''}Each part that is on by default, switched off.` : ''}`,
  tinted: 'A tinted name is a part that is off by default.',
  movedTo: (where: string): string => `Shown on ${where}, the nearest to the default that has every one.`,
  nearLine: 'No one variant comes in all of these, so each name says what else is different.',
  smaller: (percent: number): string => `Drawn at ${percent}% of its size.`,
  inOrder: (sizes: readonly string[]): string[] => inOrder(sizes),
  inSet: 'In this set',
  /** `of`: the properties, each with how many values it has. */
  variants: (n: number, of: readonly string[]): string => `${n} variant${n === 1 ? '' : 's'}${of.length ? `: ${of.join(', ')}` : ''}.`,
  more: (n: number, set: string): string => `${n} more in ${set}.`,
  /** DRAFT (#7135, Q7185.1 A): the properties no table on the sheet shows. */
  notShown: (props: readonly string[]): string => `Not shown here: ${props.join(', ')}.`,
  rtlLine: (set: string, states: readonly string[], others: boolean): string => `The ${set} set.${states.length && others ? ` It has ${listed(states)}; the other states look as they do left to right.` : ''}`,
  rtlInside: (set: string, states: readonly string[]): string => `The ${set} set, in ${listed(states)}. The other states look as they do left to right.`,
  fits: 'How much text fits',
  /** `on`: how wide the examples are, and how many items share that. */
  fitsLine: (on: readonly { wide: number; items: number }[]): string => {
    if (!on.length) return 'What a longer text does.';
    const wide = [...new Set(on.map((x) => x.wide))], items = Math.max(...on.map((x) => x.items));
    return `About how many characters fit on one line${wide.length > 1 ? '' : wide[0] === FIT_WIDTH ? `, ${FIT_WIDTH} wide, a small phone’s width` : `, ${wide[0]} wide, ${wide[0] < FIT_WIDTH ? 'the widest it gets' : 'as it’s built'}`}.${items > 1 ? ` Each of the ${items} holds as much.` : ''} Measured with the same sample sentence each time.`;
  },
  fitsIn: (chars: number): string => `about ${chars} character${chars === 1 ? '' : 's'}`,
  noRtlSet: 'It has no set of its own. What changes is on Guidance.',
  propertiesLine: 'What an instance can change.',
  noProperty: 'Not a property in Figma.',
  labelDims: 'In code, a disabled one’s label dims too.',
  only: ', the only one',
  runtime: 'Changes while in use.', placed: 'Chosen once, when placed.',
  linksLine: 'A name links to its set, where there is one.',
  builtLine: 'Each part inside it, and what it does here. A name links to its set, where there is one.',
  usedLine: 'Components that hold this one. A name links to its set, where there is one.',
  usedCount: (n: number): string => `${n} ${n === 1 ? 'component' : 'components'}`,
  accessibilityLine: 'What the built component has to do.',
  contentLine: 'The words inside it.',
  itself: 'This component',
  default: ' (default)',
  shown: (changes: string): string => `Shown on ${changes}`,
  text: (value: string): string => `Text, default ${value}`,
  swap: 'Another component can take its place',
  andSwap: ', and another component can take its place',
  counts: (d: number, all: number, dn: number, allDont: number): string => `Showing ${d} of ${all} Do items and ${dn} of ${allDont} Don’t items.`,
  everyItem: 'What to do with it, and what to avoid.',
} as const;

export interface UsageNote { title: string; text: string[]; /** Each text is a point of its own. */ list?: true; /** Its text is counted from the set, as it is drawn. */ inSet?: true; /** A brand's words can stand here (#7135). */ place?: PlaceId }
/** One example: the axis values it has, by the names the set's variants carry, and its caption. */
export interface UsageExample { where: Record<string, string>; caption: string }
/** A stage of examples: pinned to a mode, or the inverse one. */
export interface UsageStage { mode?: string; inverse?: true; examples: UsageExample[]; /** Shown where the set has none of them. */ otherwise?: UsageExample }
/** A property of the set, by the name its variants carry, and the values shown. `sizes`: each name says how tall it is, and which is the default.
 *  `inside`: the property is a part's inside it, which the set shows as its own (Checkbox's box), and this is that component's id. */
export interface UsageAxis { prop: string; values: readonly string[]; sizes?: { default: string }; inside?: string; /** What each value stands for, where it is a case and not a value of the property. */ cases?: Readonly<Record<string, UsageCase>> }
/** One example that isn't a plain value: its name, the values it has beside the table's, and what is switched on or off on the copy. */
export interface UsageCase { name: string; where?: Record<string, string>; on?: Record<string, boolean>; /** Off until somebody switches it on. */ tint?: true; /** The text, by its property, that says as much of the sample sentence as fits. */ says?: string }
/** A table of variants: the properties across and down, the outermost first. What doesn't fit across goes down (`variant-table.ts`). */
export interface UsageTable { cols: UsageAxis[]; rows: UsageAxis[]; /** What every example has. */ where?: Record<string, string>; /** Its examples say how much text fits (`text-fit.ts`), at the size they're built. */ fit?: true }
/** Examples the set itself says (`other-variants.ts`): every part it switches, or each value of one property. */
export type UsageSpread = { parts: true; size?: string } | { prop: string }
/** A row: its name, linked to a def's set where it names one, and its text, or a line of names each linked to theirs. */
export interface UsageRow { name: string; def?: string; text?: string; links?: LinkItem[] }
export interface UsageSection { id: string; title: string; line: string; stages?: UsageStage[]; table?: UsageTable; spread?: UsageSpread; /** The text measured on the set, where its words set the width. */ fit?: UsageFit; /** Drawn from the component's right-to-left set, and only where the file has it. */ rtl?: true; marks?: AnatomyMark[]; doDont?: { do: string[]; dont: string[] }; rows: UsageRow[] }
export interface UsageSheet { id: 'overview' | 'variants' | 'guidance'; notes: UsageNote[]; /** An empty place over the sections, hidden until somebody writes in it. */ place?: PlaceId; sections: UsageSection[] }
export interface UsagePlan { def: string; title: string; lede: string; sheets: UsageSheet[]; hash: string }
/** Raise when the sheets' drawing moves without the plan moving, so every drawn one reads as due. 2: no number on the Anatomy
 *  crosses words, a control or another number, and none points at empty space (#6847). */
export const USAGE_FORMAT = 2;

/** The axes At a glance passes over: each has a stage or a section of its own, or changes nothing worth a look. */
const NOT_THE_LOOK = ['size', 'surface', 'width', 'inset'];
const SIZE_ORDER = ['x-small', 'small', 'medium', 'large', 'x-large'];
const inOrder = (values: readonly string[]): string[] => [...values].sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b));

type DocAxis = Extract<DocSection, { id: 'styles' }>['axes'][number];
type Figma = NonNullable<ComponentDef['figmaProperties']>;
const axesOf = (def: ComponentDef): { name: string; shown: string; values: readonly string[] }[] =>
  (def.figmaProperties?.variantAxes ?? []).map((name) => ({ name, shown: (def.figmaProperties?.variantAxisNames as Record<string, string> | undefined)?.[name] ?? name, values: (def.variants as Record<string, readonly string[]>)[name] ?? [] }));

/** THE PART INSIDE A SET THAT HAS ITS STATES (#7135, Q3 C): Checkbox's row has none, but the box in it does, and the row shows that
 *  property as its own. Only for a component that says it has states: Pagination's don't belong to it but to its items. The first such part, its states, and the first look it has, where the row shows that too. */
const statesInside = (def: ComponentDef): { id: string; states: { name: string; values: readonly string[] }; look?: { shown: string; values: readonly string[] } } | undefined => {
  for (const p of Object.values(def.anatomy?.parts ?? {}) as { nests?: unknown; nesting?: { kind?: string; expose?: readonly string[] } }[]) {
    const shows = p.nesting?.kind === 'nest-exposed' ? p.nesting.expose ?? [] : [], inner = componentDefs.find((d) => d.id === p.nests), states = inner?.figmaProperties?.stateAxis;
    if (!inner || !states || states.values.length < 2 || !shows.includes(states.name)) continue;
    return { id: inner.id, states, look: axesOf(inner).find((a) => a.values.length > 1 && shows.includes(a.name) && !NOT_THE_LOOK.includes(a.name)) };
  }
  return undefined;
};

/** What an instance can change, as the properties panel lists it. */
const propertyRows = (def: ComponentDef, documented: readonly DocAxis[]): UsageRow[] => {
  const f = (def.figmaProperties ?? {}) as Partial<Figma>;
  /** A property's values, the first its default, and when it is chosen. `has`: the set carries it. */
  const axis = (id: string, shown: string, values: readonly string[], has: boolean): UsageRow => {
    const all = (id === 'size' ? inOrder(values) : values).map((v) => `${words(v)}${v === values[0] && values.length > 1 && words(v) !== 'default' ? USAGE_WORDS.default : ''}`).join(' · ');
    const kind = documented.find((a) => a.axis === id)?.kind;
    return { name: shown, text: `${all}${values.length > 1 ? '' : USAGE_WORDS.only}.${has ? '' : ` ${USAGE_WORDS.noProperty}`}${kind ? ` ${kind === 'runtime' ? USAGE_WORDS.runtime : USAGE_WORDS.placed}` : ''}` };
  };
  const name = (key: string, shown?: string): string => (shown ?? words(key)).replace(/^↳\s*/, '');
  const swaps = Object.entries(f.swaps ?? {}).map(([key, s]) => ({ key, part: typeof s === 'string' ? s : s.part, shown: typeof s === 'string' ? undefined : s.figmaName }));
  const swapped = new Set<string>();
  const onOff = (parts: readonly string[], on: boolean): string => {
    const s = swaps.find((x) => parts.includes(x.part));
    if (s) swapped.add(s.key);
    return `off${on ? '' : USAGE_WORDS.default} · on${on ? USAGE_WORDS.default : ''}${s ? USAGE_WORDS.andSwap : ''}`;
  };
  return [
    ...Object.entries(f.texts ?? {}).map(([k, t]): UsageRow => ({ name: name(k, t.figmaName), text: USAGE_WORDS.text(t.default) })),
    // Every one the docs have, so none is lost where the set doesn't carry it (Button's width, a field's style).
    ...axesOf(def).filter((a) => a.values.length).map((a) => axis(a.name, a.shown, a.values, true)),
    ...documented.filter((a) => !(f.variantAxes ?? []).includes(a.axis)).map((a) => axis(a.axis, words(a.axis), a.values, false)),
    ...(f.slotAxes ?? []).map((s): UsageRow => ({ name: name(s.name, s.figmaName), text: onOff([s.part], false) })),
    ...Object.entries(f.booleans ?? {}).map(([k, b]): UsageRow => { const o = typeof b === 'string' ? { part: b } : b; return { name: name(k, 'figmaName' in o ? o.figmaName : undefined), text: onOff(typeof o.part === 'string' ? [o.part] : o.part, !('default' in o) || o.default !== false) }; }),
    ...swaps.filter((s) => !swapped.has(s.key)).map((s): UsageRow => ({ name: name(s.key, s.shown), text: USAGE_WORDS.swap })),
  ];
};

/** HOW LONG EACH TEXT IS MEANT TO BE, and what a longer one does, where the definition says (`contentModel`, #822), and the one that is measured: the
 *  component's main text (#7259, Q1 B), the first that holds words, as its own sample does. A price, a percentage or a password's dots say nothing about a
 *  sentence. An empty field's words stand where its value does, so the value speaks for both. A component with no text of its own that holds several of
 *  one other, a set of tabs, has that one's. */
const textsOf = (def: ComponentDef): { rows: UsageRow[]; main?: Omit<UsageFit, 'size'> } => {
  const texts = def.figmaProperties?.texts ?? {}, all = Object.entries(def.contentModel ?? {}).flatMap(([key, c]) => (c.kind === 'text' || c.kind === 'richText' ? [{ key, c, t: texts[key] }] : []));
  const model = all.some((x) => x.key === 'value') ? all.filter((x) => x.key !== 'placeholder') : all, holdsWords = (x: (typeof all)[number]): boolean => !!x.t && !x.t.figmaOnly && /\p{L}/u.test(x.t.default);
  const nameOf = (x: (typeof all)[number]): string => words((x.t?.figmaName ?? x.key).replace(/^↳\s*/, '')), main = model.find(holdsWords) ?? all.find(holdsWords);
  const rows = model.map((x): UsageRow => {
    const b = x.c.budget, aim = !b ? '' : b.max === undefined ? `Aim for ${counted(b.target, b.unit)}${b.target === 1 ? '' : ' or fewer'}. ` : `Aim for about ${counted(b.target, b.unit)}, and ${b.max} at most. `;
    return { name: nameOf(x), text: `${aim}A longer one ${PAST[x.c.overflow]}${x.c.overflow === 'wrap' ? (b?.unit === 'sentences' ? ' to more lines' : ' to a second line') : ''}.` };
  });
  if (rows.length) return { rows, ...(main ? { main: { prop: main.t!.figmaName ?? main.key, name: nameOf(main) } } : {}) };
  const held = Object.entries(def.anatomy?.parts ?? {}).map(([part, p]) => ({ part: part.replace(/\d+$/, ''), nests: p.nests })), item = held.find((p, i) => p.nests && held.some((q, j) => j > i && q.part === p.part && q.nests === p.nests));
  const inner = item && componentDefs.find((d) => d.id === item.nests), its = inner && !inner.anatomy?.parts[item.part] && inner !== def ? textsOf(inner) : undefined, row = its?.rows.find((r) => r.name === its.main?.name);
  return its?.main && row ? { rows: [], main: { prop: its.main.prop, name: `${words(item!.part)} ${its.main.name}`, row: { ...row, name: `${words(item!.part)} ${row.name}` } } } : { rows: [] };
};

/** What `def` is built from, a row each (`composesWith` is every component its parts nest, #1700). One it holds more than once says what
 *  each does, and a line they share once. */
const builtRows = (def: ComponentDef, name: (id: string) => string): UsageRow[] => (def.composition?.composesWith ?? []).map((id) => ({
  name: name(id), def: id,
  text: [...new Set(Object.values(def.anatomy?.parts ?? {}).filter((p) => p.nests === id).map((p) => firstSentences(p.note ?? '', 1)))].join(' '),
}));

/**
 * The sheets for one def's family. `modes`: the file's Light and Dark, by name, where its color collection has them.
 * `names` gives a component id its display name. `rtl` says which components the file's brand has right to left (#5510).
 */
export const planUsage = (def: ComponentDef, ctx: { modes?: readonly string[]; names?: (id: string) => string; releases?: PanelReleases; rtl?: HasRtl } = {}): UsagePlan => {
  const W = USAGE_WORDS, name = ctx.names ?? ((id: string) => id), modes = ctx.modes ?? [];
  const model = docSections(def).sections;
  const of = <I extends DocSection['id']>(id: I): Extract<DocSection, { id: I }> | undefined => model.find((s): s is Extract<DocSection, { id: I }> => s.id === id);
  const fam = panelFamily(def.id);
  const others = (fam && fam.lead === def.id ? fam.members.filter((m) => m !== def.id) : []).flatMap((m) => componentDefs.filter((d) => d.id === m));
  const overview: UsageSheet = { id: 'overview', notes: [], sections: [] }, variants: UsageSheet = { id: 'variants', notes: [], sections: [] }, guidance: UsageSheet = { id: 'guidance', notes: [], place: 'examples', sections: [] };
  const note = (s: UsageSheet, title: string, text: string[], list?: boolean, place?: PlaceId): void => { const t = text.map(plain).filter(Boolean); if (t.length) s.notes.push({ title, text: t, ...(list ? { list: true as const } : {}), ...(place ? { place } : {}) }); };
  const section = (s: UsageSheet, x: UsageSection): void => { if (x.rows.length || x.stages?.length || x.table || x.spread || x.fit || x.marks?.length || x.doDont) s.sections.push(x); };

  // THE NARROW COLUMN: what it is for, when to use it and when not, and its last change.
  const o = of('overview');
  const TITLES: Record<string, readonly [string, PlaceId]> = { Purpose: [W.about, 'about'], 'Use when': [W.use, 'use'], 'Avoid when': [W.avoid, 'avoid'] };
  if (o?.fields.length) for (const f of o.fields) {
    const full = PANEL_FULL_ROWS.includes(f.label), t = firstSentences(f.text[0], full ? Infinity : 2);
    // Avoid when is a list: each of its sentences names another component to use.
    const [title, place] = TITLES[f.label] ?? [f.label];
    note(overview, title, full ? sentences(t) : [t], full, place);
  } else if (o) note(overview, W.about, [firstSentences(o.description, 2)], false, 'about');
  const [first, ...items] = lastChangedFor(def.id, ctx.releases);
  if (first) note(overview, W.changed, [first.replace(/^Last changed in/, 'In'), ...items]);

  // AT A GLANCE: each value of the first axis that changes its look, on a stage in each mode and on the inverse one.
  const axes = axesOf(def), look = axes.find((a) => a.values.length > 1 && !NOT_THE_LOOK.includes(a.name));
  const inverse = axes.some((a) => a.name === 'surface' && a.values.includes('inverse'));
  const examples = (extra: Record<string, string>, caption: (v: string) => string): UsageExample[] => (look ? look.values.map((v) => ({ where: { ...extra, [look.shown]: v }, caption: caption(words(v)) })) : [{ where: extra, caption: caption('default') }]);
  section(overview, { id: 'glance', title: W.glance, line: W.glanceLine(look && words(look.shown), modes, inverse), rows: [], stages: [
    ...(modes.length ? modes.map((mode): UsageStage => ({ mode, examples: examples({}, (v) => `${v}, ${mode}`), otherwise: { where: {}, caption: mode } })) : [{ examples: examples({}, (v) => v), otherwise: { where: {}, caption: 'default' } }]),
    ...(inverse ? [{ inverse: true as const, examples: examples({ surface: 'inverse' }, (v) => `${v}, inverse`), otherwise: { where: { surface: 'inverse' }, caption: 'inverse' } }] : []),
  ] });

  const a = of('anatomy');
  if (a) {
    const marks = anatomyMarks(def, a.parts.map((p) => p.id));
    section(overview, { id: 'anatomy', title: W.anatomy, line: W.anatomyLine, marks, rows: marks.map((m) => {
      const e = anatomyEntry(def, m, (id) => a.parts.find((x) => x.id === id)?.caption ?? '');
      return { name: `${m.n}. ${e.label}${a.parts.find((x) => x.id === m.part)?.optional ? ' (optional)' : ''}`, text: firstSentences(e.caption, 1) };
    }) });
  }
  const size = axes.find((x) => x.name === 'size' && x.values.length > 1);
  if (size) section(variants, { id: 'sizes', title: W.sizes, line: W.sizesLine, rows: [], table: { cols: [{ prop: size.shown, values: inOrder(size.values), sizes: { default: size.values[0] } }], rows: [] } });
  const states = def.figmaProperties?.stateAxis, inside = states || !def.states.length ? undefined : statesInside(def);
  // States down, and each value across, once on each surface: the inverse one is the right half.
  const table = (values: readonly string[] | undefined): UsageTable => ({ cols: [...(inverse ? [{ prop: 'surface', values: ['default', 'inverse'] }] : []), ...(look ? [{ prop: look.shown, values: look.values }] : [])], rows: states && values?.length ? [{ prop: states.name, values }] : [] });
  const insideTable = (values?: readonly string[]): UsageTable => ({ cols: inside?.look ? [{ prop: inside.look.shown, values: inside.look.values, inside: inside.id }] : [], rows: inside && values ? [{ prop: inside.states.name, values, inside: inside.id }] : [] });
  if (states && states.values.length > 1) section(variants, { id: 'states', title: W.states, line: W.statesLine(look && words(look.shown), inverse, def.states.filter((s) => !states.values.includes(s)).map(words)), rows: [], table: table(states.values) });
  else if (inside) section(variants, { id: 'states', title: W.states, line: [W.statesLine(inside.look && words(inside.look.shown), false, def.states.filter((s) => !inside.states.values.includes(s)).map(words)), ...(def.tokens['disabled.label'] ? [W.labelDims] : [])].join(' '), rows: [], table: insideTable(inside.states.values) });
  // Where nothing in Figma has them, they are still named.
  else if (def.states.length) section(overview, { id: 'states', title: W.states, line: W.noProperty, rows: [{ name: W.states, text: def.states.map(words).join(' · ') }] });
  section(overview, { id: 'properties', title: W.properties, line: W.propertiesLine, rows: propertyRows(def, of('styles')?.axes ?? []) });
  if (others.length) section(overview, { id: 'family', title: W.family, line: W.linksLine, rows: [def, ...others].map((d) => ({ name: nameInFamily(name(d.id), fam!.page), def: d.id, text: d === def ? W.itself : firstSentences(d.summary, 1) })) });
  section(overview, { id: 'built', title: W.built, line: W.builtLine, rows: builtRows(def, name) });
  // The family's other members have no sheet of their own, so one that is held outside the family has a row here (Q7165.1 A).
  const holders = (id: string, but: readonly string[] = []): LinkItem[] => componentDefs.filter((d) => d.composition?.composesWith?.includes(id) && !but.includes(d.id)).map((d) => ({ name: name(d.id), def: d.id }));
  const users = holders(def.id);
  section(overview, { id: 'used', title: W.used, line: W.usedLine, rows: [...(users.length ? [{ name: W.usedCount(users.length), links: users }] : []),
    ...others.flatMap((m): UsageRow[] => { const links = holders(m.id, fam!.members); return links.length ? [{ name: name(m.id), def: m.id, links }] : []; })] });
  const r = of('related');
  if (r) {
    // By family, each once, in the first list that names it, as the panel lists them (#2970 Q5 A, #3552 Q-UG3 A).
    const seen = new Set<string>(), rows: UsageRow[] = [];
    for (const l of r.lists) {
      if (l.label === 'Built from') continue;   // a section of its own, above
      const links = l.ids.map((id) => familyRef(id, name)).filter((x) => !(fam && x.def === fam.lead) && !seen.has(x.def) && !!seen.add(x.def));
      if (links.length) rows.push({ name: l.label, links });
    }
    if (r.replaces.length) rows.push({ name: 'Replaces', links: r.replaces.map((x) => ({ name: plain(x) })) });
    section(overview, { id: 'related', title: W.related, line: W.linksLine, rows });
  }

  // THE OTHER VARIANTS (#7135 step 3): the parts that are switched, then each property no table above shows.
  const on = (vs: readonly string[]): boolean => vs.every((v) => /^(true|false)$/.test(v)), f = def.figmaProperties, stated = !!states && states.values.length > 1;
  if (f && (Object.keys(f.booleans ?? {}).length || f.slotAxes?.length || axes.some((x) => x.values.length > 1 && on(x.values)))) section(variants, { id: 'parts', title: W.parts, line: '', rows: [], spread: { parts: true, ...(size ? { size: size.shown } : {}) } });
  for (const x of axes) if (x.values.length > 1 && !on(x.values) && x !== size && !(stated && (x === look || x.name === 'surface' || x.shown === states.name))) {
    const kind = of('styles')?.axes.find((d) => d.axis === x.name)?.kind;
    section(variants, { id: `each-${x.name}`, title: cap(words(x.shown)), line: kind === 'runtime' ? W.runtime : W.placed, rows: [], spread: { prop: x.shown } });
  }

  // HOW MUCH TEXT FITS (#7135 step 4): measured on the set, then what the definition says of each text.
  const held = textsOf(def), fit = held.main ? { fit: { ...held.main, ...(size ? { size: size.shown } : {}) } } : {};
  section(variants, { id: 'fits', title: W.fits, line: '', rows: held.rows, ...fit });

  // RIGHT TO LEFT, AT THE END OF VARIANTS (#7135, Q7135.4 A): only for a brand with a right-to-left script (#5510).
  const turned = [def, ...others].filter((d) => ctx.rtl?.(d.id)), inRtl = (states ?? inside?.states)?.values.filter((v) => RTL_STATES.includes(v));
  if (turned.includes(def)) section(variants, { id: 'rtl', title: W.rtl, line: inside ? W.rtlInside(`rtl/${def.id}`, inRtl!.map(words)) : W.rtlLine(`rtl/${def.id}`, (inRtl ?? []).map(words), inRtl?.length !== states?.values.length), rows: [], rtl: true, table: inside ? insideTable(inRtl) : table(inRtl), spread: { parts: true } });
  if (variants.sections.length) {
    variants.notes.push({ title: W.inSet, text: [], inSet: true });
    if (!turned.length && ctx.rtl?.(def.id) === false && of('usage')?.rtl) note(variants, W.rtl, [W.noRtlSet]);
  }

  // GUIDANCE.
  const u = of('usage');
  if (u) {
    if (u.usage) note(guidance, W.how, [firstSentences(u.usage, 2)]);
    const sets = turned.map((d) => `\`rtl/${d.id}\``);
    note(guidance, W.rtl, [...(u.rtl ? [cap(u.rtl)] : []), ...(sets.length ? [`Use ${sets.join(' and ')} on right-to-left pages.`] : [])]);
    const of = [u, ...others.flatMap((d) => docSections(d).sections.flatMap((s) => (s.id === 'usage' ? [s] : [])))];
    const all = [...new Set(of.flatMap((x) => x.do.map(plain)))], allDont = [...new Set(of.flatMap((x) => x.dont.map(plain)))];
    const d = all.slice(0, PANEL_DO_ITEMS), dont = allDont.slice(0, PANEL_DO_ITEMS);
    if (d.length || dont.length) section(guidance, { id: 'do-dont', title: W.doDont, line: all.length > d.length || allDont.length > dont.length ? W.counts(d.length, all.length, dont.length, allDont.length) : W.everyItem, doDont: { do: d, dont }, rows: [] });
  }
  const x = of('accessibility');
  // A def with only its WCAG list or its motion still has the section: it lists the first.
  if (x) section(guidance, { id: 'accessibility', title: W.accessibility, line: W.accessibilityLine, rows: (x.fields.length ? x.fields : x.wcag.length ? [{ label: 'WCAG', text: x.wcag }] : x.motion.slice(0, 1)).map((f) => ({ name: f.label, text: firstSentences(f.text[0], 1) })) });
  const c = of('content');
  if (c && (c.guidelines || c.patterns.length)) guidance.sections.push({ id: 'content', title: W.content, line: c.guidelines ? firstSentences(c.guidelines, 2) : W.contentLine, rows: c.patterns.map((f) => ({ name: f.label, text: firstSentences(f.text[0], 2) })) });

  const body = { def: def.id, title: others.length ? fam!.page : def.name, lede: plain(def.summary), sheets: [overview, variants, guidance].filter((s) => s.notes.length || s.sections.length) };
  return { ...body, hash: `u${USAGE_FORMAT}:${fnv(JSON.stringify(body), false)}${fnv(JSON.stringify(body), true)}` };
};
/** Each sentence of a text on its own, never cut inside a quote (`firstSentences`). */
const sentences = (s: string): string[] => {
  const out: string[] = [];
  for (let rest = s; rest;) { const one = firstSentences(rest, 1); out.push(one); rest = rest.slice(one.length).trim(); }
  return out;
};
/** Every def a plan's rows link to. */
export const linkedDefs = (plan: UsagePlan): string[] => [...new Set(plan.sheets.flatMap((s) => s.sections).flatMap((s) => s.rows).flatMap((r) => [r.def, ...(r.links ?? []).map((l) => l.def)]).filter((d): d is string => !!d))];
