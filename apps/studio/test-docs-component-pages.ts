/**
 * The docs site's component pages say what the engine says about each component, whole, in the approved order (#5983).
 *
 *   npx tsx apps/studio/test-docs-component-pages.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs-components.mjs`, which draws a page from the
 * engine's markdown for the component. The oracle is the engine's other file, `components.ai.json`, read here: each string
 * a reader may see is looked for on the drawn page, letters and digits only, so how it is marked up can't matter. Which
 * components there are comes from a third place, the definitions (`componentDefs`), which the subject never reads: a
 * component `components.ai.json` lost fails the first check, and every one it holds is then looked for on the site. No count is typed. The
 * sections, their order, the groups and the building blocks are typed here, from the approved drawings. `test-docs-route.ts`
 * checks that every link resolves and that the site build writes what the dev server answers.
 *
 * Mutations this fails by name: the Avoid when line not drawn → `button's page says all the engine says`; the Do list cut
 * at the first item → the same; a section moved → `button's page has the approved sections, in order`; a building block
 * given an address → the module stops; a category left out of
 * CATEGORIES → the module stops; no mark measured → `each bare mark is left off the grounds it doesn't show on`; Shop Pay's lead drawn at the first member → `Shop Pay's first example is its purple button`; a mark rule gone from `docs.css`, the dark theme's included, or moved → `docs.css hides and shows the marked drawings`; the lead stage's `move` off → `each bare mark is left off`; an axis left out of the examples → `button is drawn at every value it has`; every value in a row drawn as its first → `button's drawings in a row differ from each other, but for the matches listed here`; the inverse row drawn with the ordinary members → `button's inverse drawings differ from its pale ones`; the italic rule as it was before #6609 → `radio-control's page keeps the * in every name that has one`; no break points in a table → `button's specs tables can break a long token name`; a component filtered out of the pages → `<id> has a page and a specs page, titled with its name`; `|` split inside a cell → `button's tables are whole`.
 */
import { readFileSync } from 'node:fs';
import { createServer, get } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from '@prism3/engine/components';
import { serveDocs } from './docs-route.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../packages/engine/out/components');
const DOCS = join(HERE, '../../docs/public');
const SECTIONS = ['Examples', 'When to use', 'Anatomy', 'Styles', 'Usage', 'Content', 'Accessibility', 'Props', 'Related', 'Specs'];
/** A component with nothing to vary has no Styles section. */
const NO_STYLES = ['scrim'];
const GROUPS: [string, string][] = [['form', 'Forms and actions'], ['navigation', 'Navigation'], ['overlay', 'Overlays'], ['feedback', 'Feedback'], ['foundations', 'Media and building blocks'], ['data', 'Lists'], ['layout', 'Layout']];
const BLOCKS: Record<string, string> = { '_accordion-indicator': 'AccordionIndicator', '_breadcrumb-separator': 'BreadcrumbSeparator', '_slider-thumb': 'SliderThumb' };
/** What the engine lists and the Figma set has no axis for, so there is no member to draw: a width set by hand on the instance,
 *  a color inherited from the parent, a style with one value, and a row's state, which its control shows. The surface has a
 *  ground of its own, checked apart. */
const FIELD_STYLE = ['text-field', 'textarea', 'select', 'password-field', 'search-field', 'card-number-field', 'code-input-cell', 'number-input'];
const NOT_PICTURED: Record<string, string[]> = {
  '*': ['surface'], icon: ['tone'], 'focus-ring': ['offset'], button: ['width'], 'button-destructive': ['width'], 'button-neutral': ['width'],
  'checkbox-row': ['state'], 'radio-row': ['state'], 'switch-row': ['state'], ...Object.fromEntries(FIELD_STYLE.map((f) => [f, ['style']])),
};
/** The drawings that are the same on purpose, by their row and the words under them (#6625 review, finding 2). Typed here, each
 *  with why, and never worked out from the drawings: a list read off them would agree with whatever they show. A row holds
 *  these matches and no other, so one that stops matching is taken off this list. */
const FIELD_MATCH = [['filled', 'read-only']]; // read-only keeps the editable field's edge and full-strength value
const MARK_MATCHES = [
  ['button / apple-pay-white', 'button / apple-pay-white-outline'], // one artwork: the outline is the wallet button's edge
  ['button / paypal-black', 'button / paypal-blue'], // one artwork: the ground under it is the wallet button's
  ['button / paypal-gold', 'button / paypal-silver', 'button / paypal-white'], // the same
];
const SAME_IN_ROW: Record<string, string[][]> = {
  'Icon: name': [['clear', 'close']], // the icon set draws `clear` as its `close`
  'ProviderLogo: name': MARK_MATCHES,
  'ProviderLogo: inverse': MARK_MATCHES,
  'FlushIconButton: size': [['medium', 'small']], // both take the small icon size
  'SegmentedControl.Segment: state': [['rest', 'hover', 'pressed']], // the selected segment is drawn, and it doesn't change
  'TextField: state': FIELD_MATCH, 'Textarea: state': FIELD_MATCH, 'Select: state': FIELD_MATCH,
  'PasswordField: state': FIELD_MATCH, 'SearchField: state': FIELD_MATCH, 'CardNumberField: state': FIELD_MATCH,
};
/** A provider's mark keeps its own colors, so its drawing on the inverse ground is the one on the pale ground. */
const SAME_ON_BOTH_GROUNDS = ['provider-logo'];
/** The stages' colors, typed from `docs.css`, so a change there is looked at again here. */
const GROUND = { light: { pale: '#f7f7f7', inverse: '#0d0d0e' }, dark: { pale: '#212223', inverse: '#f7f7f7' } };
const ratio = (a: string, b: string): number => {
  const lum = (hex: string): number => {
    const h = hex.slice(1), full = h.length === 3 ? [...h].map((x) => x + x).join('') : h;
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};
/** The marks in more than one color that are lost on a ground, and in which theme, read off the built pages by eye (#5983).
 *  A multi-color bare mark not listed here shows on the ground it is drawn on in both themes. */
const LOST: Record<string, string> = {
  'provider-logo button / google-pay-black on pale': 'light',
  'provider-logo button / paypal-gold on pale': 'dark',
  'provider-logo button / paypal-silver on pale': 'dark',
  'provider-logo button / paypal-white on pale': 'dark',
  'provider-logo logo / affirm on pale': 'dark',
  'provider-logo logo / amazon-pay on pale': 'dark',
  'provider-logo logo / discover on pale': 'dark',
  'provider-logo logo / paypal on pale': 'dark',
  'provider-logo logo / paypal-wordmark on pale': 'dark',
  'provider-logo button / google-pay-black on inverse': 'dark',
  'provider-logo logo / affirm on inverse': 'light',
  'provider-logo logo / amazon-pay on inverse': 'light',
  'provider-logo logo / discover on inverse': 'light',
};

const PATCH = 'padding: 8px; border-radius: 4px; color: var(--on-inverse); background: var(--inverse);';
const UNPATCH = 'padding: 0; color: inherit; background: none;';
/** What a dark theme does to the marked drawings, under the selector that chooses it. */
const darkRules = (at: string): string[] => [
  `${at} .sec-b .stage li.no-light { display: grid; }`,
  `${at} .sec-b .stage li.no-dark { display: none; }`,
  `${at} .stage li.flip-light .pic { ${UNPATCH} }`,
  `${at} .stage li.flip-dark .pic { ${PATCH} }`,
];
const MARK_RULES = [
  '.sec-b .stage li.no-light { display: none; }',
  `.stage li.flip-light .pic { ${PATCH} }`,
  ...darkRules(':root:not([data-theme="light"])').map((r) => `@media (prefers-color-scheme: dark) ${r}`),
  ...darkRules(':root[data-theme="dark"]'),
];
/** A drawing without the number the build puts on its ids, which differs between two drawings of one thing. */
const unnumbered = (html: string): string => html.replace(/( id="[^"]+)-\d+"/g, '$1"').replace(/(url\(#[^)]+)-\d+\)/g, '$1)');
/** Shown nowhere on the page, on purpose: the purpose line says again what the line under the title says. */
const NOT_DRAWN = ['ai.primaryPurpose'];

let failed = 0;
let executed = 0;
/** Names with a `*` in them, `control.size.*`, over every page: with none, that check would hold nothing. */
let starred = 0;
/** The rows of `SAME_IN_ROW` found on a page, so a row that is renamed or gone can't leave its entry unread. */
const matched = new Set<string>();
const onGround = { one: 0, wrong: [] as string[] };
const typed = new Set<string>();
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

type Component = {
  id: string; name: string; aliases: string[]; category: string; status: string; summary: string; description: string; inherits?: string; states: string[];
  props: { name: string; type: string; default?: unknown; required?: boolean; description?: string }[];
  variants: Record<string, { values: string[]; description?: string }>;
  accessibility: Record<string, string | string[]>; motion?: Record<string, string>; content: Record<string, string>; docs: Record<string, string | string[]>;
  ai: Record<string, string | string[]>; composition: Record<string, string[]>;
};
const all = Object.values(JSON.parse(readFileSync(join(OUT, 'components.ai.json'), 'utf8')).components as Record<string, Component>);
const paged = all.filter((c) => !(c.id in BLOCKS));
const nameOf = new Map(all.map((c) => [c.id, BLOCKS[c.id] ?? c.name]));

const server = createServer((q, r) => { if (!serveDocs(q, r)) { r.writeHead(418); r.end(); } });
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const port = (server.address() as AddressInfo).port;
const fetchText = (path: string): Promise<{ status: number; type: string; body: string }> => new Promise((done, fail) => get({ port, path, agent: false }, (r) => {
  const c: Buffer[] = []; r.on('data', (d) => c.push(d)); r.on('end', () => done({ status: r.statusCode ?? 0, type: String(r.headers['content-type']), body: Buffer.concat(c).toString('utf8') }));
}).on('error', fail));

const main = (html: string): string => (/<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? '').replace(/<nav class="tabs"[\s\S]*?<\/nav>|<details class="on-page">[\s\S]*?<\/details>/g, '');
const words = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
/** Letters and digits only. */
const bare = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** Every string in a value. */
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
const h2s = (html: string): string[] => [...html.matchAll(/<h2 id="[^"]+">([\s\S]*?)<\/h2>/g)].map((m) => words(m[1]).replace(/\s+/g, ' ').trim());
const ids = (html: string): string[] => [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
/** Each table's rows as cell counts, so a bar inside a cell can't make a column. */
const ragged = (html: string): number => [...html.matchAll(/<table>([\s\S]*?)<\/table>/g)].filter((t) => new Set([...t[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) => (r[1].match(/<t[hd]\b/g) ?? []).length)).size !== 1).length;

const defined = componentDefs.map((d) => d.id).filter((id) => !(id in BLOCKS)).sort();
const listed = paged.map((c) => c.id).sort();
ok(defined.length > 0 && JSON.stringify(listed) === JSON.stringify(defined), 'components.ai.json holds every component in the definitions, and no other, so each is looked for below',
  `missing: ${defined.filter((i) => !listed.includes(i)).join(', ')}; extra: ${listed.filter((i) => !defined.includes(i)).join(', ')}`);
try {
  for (const c of paged) {
    const r = await fetchText(`/docs/components/${c.id}.html`), s = await fetchText(`/docs/components/${c.id}-specs.html`), md = await fetchText(`/docs/components/${c.id}.md`);
    const page = main(r.body), said = bare(words(page));
    ok(r.status === 200 && s.status === 200 && r.type.startsWith('text/html') && page.includes(`<h1>${c.name}</h1>`) && main(s.body).includes(`<h1>${c.name} specs</h1>`), `${c.id} has a page and a specs page, titled with its name`, `${r.status}, ${s.status}`);
    const want = SECTIONS.filter((x) => x !== 'Styles' || Object.keys(c.variants).length > 0);
    ok(Object.keys(c.variants).length > 0 !== NO_STYLES.includes(c.id) && JSON.stringify(h2s(page)) === JSON.stringify(want), `${c.id}'s page has the approved sections, in order`, h2s(page).join(', '));

    const say: [string, string[]][] = [
      ['summary', [c.summary]], ['description', [c.description]], ['status', [c.status]], ['aliases', c.aliases], ['states', c.states],
      ['props', c.props.flatMap((p) => [p.name, p.type, String(p.default ?? ''), p.description ?? '', ...(p.required ? [`${p.description ?? ''} Required.`] : [])])],
      ['variants', Object.entries(c.variants).flatMap(([k, v]) => [k, v.description ?? '', ...v.values])],
      ...(['accessibility', 'motion', 'content', 'docs'] as const).flatMap((g) => Object.entries(c[g] ?? {}).map(([k, v]): [string, string[]] => [`${g}.${k}`, strings(v)])),
      ...Object.entries(c.ai).filter(([k]) => ['primaryPurpose', 'whenToUse', 'avoidWhen'].includes(k)).map(([k, v]): [string, string[]] => [`ai.${k}`, strings(v)]),
      ['composition.replacesPatterns', c.composition.replacesPatterns ?? []],
    ];
    const missing = say.filter(([k]) => !NOT_DRAWN.includes(k)).flatMap(([k, v]) => v.filter((x) => !said.includes(bare(x))).map((x) => `${k}: ${x.slice(0, 90)}`));
    ok(missing.length === 0, `${c.id}'s page says all the engine says`, missing.slice(0, 5).join('\n      '));

    // `bare` reads letters and digits, so a name's own star is looked for apart: `icon.size.*` (#6609).
    const named = say.flatMap(([k, v]) => (NOT_DRAWN.includes(k) ? [] : v.flatMap((x) => x.replace(/`/g, '').match(/\w[\w.-]*\.\*(?:\.[\w-]+)*/g) ?? [])));
    const text = page.replace(/<[^>]+>/g, '');
    starred += named.length;
    ok(named.every((n) => text.includes(n)), `${c.id}'s page keeps the * in every name that has one`, named.filter((n) => !text.includes(n)).join(', '));

    const links = new Map([...page.matchAll(/<a href="([\w-]+)\.html">([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]));
    const names = [...new Set([...(c.composition.composesWith ?? []), ...(c.composition.alternativeTo ?? []), ...((c.ai.commonPartners as string[] | undefined) ?? []), ...(c.inherits ? [c.inherits] : [])])];
    const unlinked = names.filter((n) => (n in BLOCKS ? links.has(n) || !words(page).includes(BLOCKS[n]) : links.get(n) !== nameOf.get(n)));
    ok(unlinked.length === 0, `${c.id} links the components it names, and names a building block without a link`, unlinked.join(', '));

    // The pictures (Q-DS2): every value the engine lists for the component, and every state its Figma set has, is drawn with
    // that value under it, and no picture is empty.
    const stages = [...page.matchAll(/<ul class="stage([^"]*)"[^>]*>([\s\S]*?)<\/ul>/g)].map((x) => ({ inverse: x[1].includes('inverse'), label: / aria-label="([^"]*)"/.exec(x[0])?.[1] ?? '', cells: [...x[2].matchAll(/<li(?: class="([^"]*)")?><span class="pic" aria-hidden="true">([\s\S]*?)<\/span><span>([^<]*)<\/span><\/li>/g)].map((y) => ({ marked: y[1] ?? '', html: y[2], value: y[3] })) }));
    const cells = stages.flatMap((x) => x.cells), values = new Set(cells.map((x) => x.value.split(' / ').pop()));
    const codeOnly = new Set([...(/^Code-only states, with no design-file variant: (.*)$/m.exec(readFileSync(join(OUT, `${c.id}.md`), 'utf8'))?.[1] ?? '').matchAll(/`([^`]+)`/g)].map((x) => x[1]));
    const listed = [...Object.entries(c.variants).filter(([k]) => !(NOT_PICTURED[c.id] ?? []).includes(k) && !NOT_PICTURED['*'].includes(k)).flatMap(([k, v]) => v.values.map((x) => [k, x])), ...(c.states.length > 1 && !(NOT_PICTURED[c.id] ?? []).includes('state') ? c.states.filter((x) => !codeOnly.has(x)).map((x) => ['state', x]) : [])];
    const undrawn = listed.filter(([, x]) => !values.has(String(x).split('/').pop() ?? '') && !(x === 'true' && values.has('with')) && !(x === 'false' && values.has('without')));
    ok(cells.length > 0 && cells.every((x) => /style="/.test(x.html)) && undrawn.length === 0, `${c.id} is drawn at every value it has (${cells.length} pictures)`, `not drawn: ${undrawn.map((x) => x.join('=')).slice(0, 8).join(', ')}`);
    ok((c.variants.surface?.values.includes('inverse') ?? false) === stages.some((x) => x.inverse && x.cells.every((y) => / inverse$|, inverse$/.test(y.value))) && page.includes("It isn't a coded component."), `${c.id} is shown on the inverse ground if it has one, and says it is a drawing`);

    // Where each drawing is marked as not showing (#5983). A one-color bare mark is worked out here from its own fill and the
    // stage's color; the rest are typed in LOST.
    for (const row of stages) for (const x of row.cells) {
      const fills = new Set([...x.html.matchAll(/ fill="(#[0-9a-fA-F]+)"/g)].map((f) => f[1].toLowerCase()));
      // A mark with a gradient is in more than one color, whatever its flat fills.
      const gradient = / fill="url\(/.test(x.html);
      // The clear edge every button keeps is no paint of its own.
      const own = x.html.replace(/inset 0 0 0 [^;,"]*var\(--pv-color-border-transparent\)/g, '');
      const bare = !/(background|box-shadow):(?!;|")/.test(own.replace(/box-shadow:(?=;|&quot;|")/g, '')) && /<svg/.test(x.html) && (fills.size > 0 || gradient);
      if (!bare) { if (x.marked) onGround.wrong.push(`${c.id} ${x.value}: paints its own ground, and is marked ${x.marked}`); continue; }
      const stageName = row.inverse ? 'inverse' : 'pale';
      const key = `${c.id} ${x.value} on ${stageName}`;
      const one = fills.size === 1 && !gradient;
      const want = one ? (['light', 'dark'] as const).filter((t) => ratio([...fills][0]!, GROUND[t][stageName]) < 1.5).join(' ') : LOST[key];
      if (one) onGround.one++;
      if (key in LOST) typed.add(key);
      // The provider marks are left to their other stage (`no-`); a set with no second stage keeps them, on a patch (`flip-`).
      const marked = (want ?? '').split(' ').filter(Boolean).map((t) => `${c.id === 'provider-logo' ? 'no' : 'flip'}-${t}`).join(' ');
      if (x.marked !== marked) onGround.wrong.push(`${key}: marked '${x.marked}', and should be '${marked}'`);
    }
    if (c.id === 'provider-logo') {
      for (const t of ['light', 'dark']) {
        const seen = new Set(stages.flatMap((row) => row.cells.filter((x) => !x.marked.includes(`no-${t}`)).map((x) => x.value)));
        const gone = [...new Set(cells.map((x) => x.value))].filter((v) => !seen.has(v));
        ok(seen.size > 50 && gone.length === 0, `every provider mark shows on one of the two stages in the ${t} theme`, gone.join(', '));
      }
    }
    if (c.id === 'wallet-button') {
      const shop = stages[0]?.cells.find((x) => x.value === 'shop-pay')?.html ?? '';
      ok(shop.includes('background:#5433eb'), "Shop Pay's first example is its purple button", shop.slice(0, 120));
    }

    const wrong = stages.flatMap((row) => {
      const alike = new Map<string, string[]>();
      for (const x of row.cells) { const h = unnumbered(x.html); alike.set(h, [...(alike.get(h) ?? []), x.value]); }
      const got = JSON.stringify([...alike.values()].filter((v) => v.length > 1)), want = JSON.stringify(SAME_IN_ROW[row.label] ?? []);
      if (row.label in SAME_IN_ROW) matched.add(row.label);
      return got === want ? [] : [`${row.label}: the same drawing under ${got}, listed ${want}`];
    });
    ok(wrong.length === 0, `${c.id}'s drawings in a row differ from each other, but for the matches listed here`, wrong.slice(0, 3).join('\n      '));
    for (const row of stages.filter((x) => x.inverse)) {
      // The pale row it answers is the page's first, matched by the words under each drawing.
      const pale = new Map(stages[0].cells.map((x) => [x.value, unnumbered(x.html)]));
      const pairs = row.cells.map((x) => [x.value, unnumbered(x.html), pale.get(x.value.replace(/, inverse$/, ''))] as const);
      const same = SAME_ON_BOTH_GROUNDS.includes(c.id);
      const off = pairs.filter(([, html, was]) => was === undefined || (html === was) !== same).map(([v]) => v);
      ok(!stages[0].inverse && off.length === 0, `${c.id}'s inverse drawings ${same ? 'are its pale ones' : 'differ from its pale ones'}`, `${off.length} of ${pairs.length}: ${off.slice(0, 5).join('; ')}`);
    }

    ok(ragged(page) === 0 && ragged(main(s.body)) === 0, `${c.id}'s tables are whole`, `${ragged(page)} and ${ragged(main(s.body))} with rows of different lengths`);
    const source = readFileSync(join(OUT, `${c.id}.md`), 'utf8');
    const specs = source.slice(source.indexOf('\n## Specs\n') + 10).replace(/\n---\n[\s\S]*$/, '').replace(/^\|[ |:-]+\|$/gm, '').replace(/\\/g, '');
    ok(specs.length > 100 && bare(words(main(s.body)).replace('Reading the names', '')).includes(bare(specs.split(/\n### /)[1])) && specs.split(/\n### /).every((x) => bare(words(main(s.body))).includes(bare(x.split('\n\n')[0]))), `${c.id}'s specs page holds its Specs section`);
    ok(md.status === 200 && md.type.startsWith('text/markdown') && md.body === source && page.includes(`href="${c.id}.md"`), `${c.id}.md is served beside its page, the engine's own file`);
    const twice = [r.body, s.body].flatMap((h) => ids(h).filter((x, i, a) => a.indexOf(x) !== i));
    ok(twice.length === 0, `${c.id}'s pages use an id once`, twice.join(', '));
    const loose = [page, main(s.body)].flatMap((h) => { const m = /\*\*|`|\]\(|\\[|<]/.exec(words(h.replace(/<code>[\s\S]*?<\/code>/g, ''))); return m ? [m[0]] : []; });
    ok(loose.length === 0, `${c.id}'s pages have no markdown left in their text`, loose.join(' '));
    const rail = /<nav class="rail"[\s\S]*?<\/nav>/.exec(r.body)?.[0] ?? '', group = paged.filter((x) => x.category === c.category).length;
    ok((rail.match(/aria-current="page"/g) ?? []).length === 1 && rail.includes(`<a href="../components/${c.id}.html" aria-current="page">${c.name}</a>`) && (rail.match(/href="\.\.\/components\/[\w-]+\.html"/g) ?? []).length === group + 1,
      `${c.id} is the current page in the rail, with its group of ${group} open`);
  }

  ok(onGround.one >= 100 && onGround.wrong.length === 0, `each bare mark is left off the grounds it doesn't show on, and no other (${onGround.one} one-color drawings worked out here)`, onGround.wrong.slice(0, 6).join('\n      '));
  const untold = Object.keys(LOST).filter((k) => !typed.has(k));
  ok(untold.length === 0, 'every typed lost mark is on a page', untold.join(', '));
  // Every rule in `docs.css` that names a mark's class, in the file's order, each under its `@media`. The classes above do
  // nothing without them, and in the dark theme the later rules undo the earlier ones.
  const css = readFileSync(join(DOCS, 'docs.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/(@media[^{]*)\{((?:[^{}]*\{[^{}]*\})*)\s*\}|([^{}@]+\{[^{}]*\})/g)]
    .flatMap(([, media, inside, plainRule]) => (media ? [...inside!.matchAll(/[^{}]+\{[^{}]*\}/g)].map((r) => `${media.trim()} ${r[0].trim()}`) : [plainRule!.trim()]))
    .filter((r) => /\.(no|flip)-(light|dark)/.test(r));
  const off = [...MARK_RULES.filter((r) => !rules.includes(r)).map((r) => `missing: ${r}`), ...rules.filter((r) => !MARK_RULES.includes(r)).map((r) => `not expected: ${r}`)];
  ok(JSON.stringify(rules) === JSON.stringify(MARK_RULES), 'docs.css hides and shows the marked drawings in the light theme and both dark ones', off.join('\n      ') || 'the rules are in another order');

  const unread = Object.keys(SAME_IN_ROW).filter((k) => !matched.has(k));
  ok(unread.length === 0, 'every row listed with matching drawings is on a page', unread.join(', '));
  ok(starred >= 4, `the component pages hold ${starred} names with a * in them (floor 4)`);
  // Four token names to a row run a table off the page unless each long one can break (`docs.css`, `.tw.wrap`).
  const tables = [...main((await fetchText('/docs/components/button-specs.html')).body).matchAll(/<table>[\s\S]*?<\/table>/g)].map((m) => m[0]).join('');
  const whole = [...tables.matchAll(/<code>([\s\S]*?)<\/code>/g)].map((m) => m[1]).filter((c) => c.split('<wbr>').some((run) => run.length > 30));
  ok(tables.includes('<code>color.<wbr>') && whole.length === 0, "button's specs tables can break a long token name", whole.slice(0, 3).join(', '));

  const index = main((await fetchText('/docs/components/index.html')).body);
  ok((await fetchText('/docs/components/')).status === 200, '/docs/components/ answers with the index');
  ok(index.includes(`${defined.length} components.`) && index.includes('<li>Status <b>All draft</b></li>') === paged.every((c) => c.status === 'draft'), 'the index counts the components, and says once that all are draft');
  for (const [id, label] of GROUPS) {
    const mine = paged.filter((c) => c.category === id);
    const section = new RegExp(`<section[^>]*aria-labelledby="${id}">[\\s\\S]*?</section>`).exec(index)?.[0] ?? '';
    const rows = [...section.matchAll(/<li><a href="([\w-]+)\.html">([^<]+)<\/a><span>([\s\S]*?)<\/span><\/li>/g)].map((m) => [m[1], m[2], bare(words(m[3]))]);
    ok(words(section).includes(label) && JSON.stringify(rows) === JSON.stringify(mine.map((c) => [c.id, c.name, bare(c.summary)])), `the index lists ${label}: ${mine.length}, each with its line`, `${rows.length} rows`);
  }
  ok(paged.every((c) => GROUPS.some(([id]) => id === c.category)), 'every component is in a group');
  for (const id of Object.keys(BLOCKS)) ok((await fetchText(`/docs/components/${id}.html`)).status === 404 && (await fetchText(`/docs/components/${id}.md`)).status === 404, `${id}, a building block, has no page`);
} finally { server.close(); }

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
