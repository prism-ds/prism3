/**
 * The pages drawn from the generated reference (#5983). `docs/public/reference/<name>.json` is held to the code by its
 * emitter's `--check`; `/docs/reference/<name>.html` shows it to a person, beside the file agents fetch. What the file says is
 * shown as the file has it; a page's own words are in `_page.html`.
 *
 *   · `commands`: every command an agent can call. A tool's input schema stays in the JSON, which the page links.
 *   · `figma-conventions`: how a Prism3 Figma file is laid out and named.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc, shell, table } from './docs-markdown.mjs';

/** Text from a reference file, with its `` `code` `` drawn as code. */
const prose = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const code = (s) => `<code>${esc(s)}</code>`;
const para = (s) => `<p>${s}</p>`;
const block = (s) => `<pre tabindex="0"><code>${esc(s)}</code></pre>`;

/** One reference page. `draw` gets the parsed file, `word` (the page's own words, `part:<name>-…`) and `heads` (its column
 *  heads, `part:<name>-col-…`), and returns the facts under the title and the sections: `[id, blocks, stacked]`. */
const page = (name, draw) => (docsDir) => shell(docsDir, {
  at: `reference/${name}.html`, root: '../',
  slots: (part) => {
    const word = (key, slots = {}) => part(`${name}-${key}`, slots);
    const { facts, sections } = draw(JSON.parse(readFileSync(join(docsDir, `reference/${name}.json`), 'utf8')), word, (keys) => keys.map((k) => word(`col-${k}`)));
    const links = sections.map(([id]) => `<a href="#${id}">${word(id)}</a>`);
    const head = part('head', { title: word('title'), plain: '', lede: `<p class="lede">${word('lede')}</p>\n${word('facts', facts)}`, tabs: part('tabs', { links: links.join('') }), list: part('list', { links: links.map((l) => `<li>${l}</li>`).join('') }) });
    const drawn = sections.map(([id, blocks, stacked]) => `<section class="sec${stacked ? ' stacked' : ''}" aria-labelledby="${id}"><div class="sec-h"><h2 id="${id}">${word(id)}</h2><p class="sec-d">${word(`${id}-note`)}</p></div><div class="sec-b">${blocks.join('\n')}</div></section>`);
    return { title: part('title', { text: word('title') }), path: part('path-reference', { root: '../', text: word('title') }), article: [head, ...drawn].join('\n'), source: word('source') };
  },
});

const commands = page('commands', ({ mcp, agentLink, cli }, word, heads) => {
  /** A command's refusals: the first message, and how many more there are. A refusal whose message is put together when it
   *  happens has none to quote, and counts. A command that takes args and lists none still refuses bad ones: the emitter
   *  reads only the refusals written in the command's own case. */
  const refusals = ({ args, refuses }) => {
    const first = refuses.find((r) => r.message);
    if (!first) return refuses.length || args !== 'Record<string, never>' ? word('refuses-computed') : word('refuses-never');
    return prose(first.message) + (refuses.length > 1 ? `<small>${word('refuses-more', { n: refuses.length - 1 })}</small>` : '');
  };
  return {
    facts: { link: agentLink.commands.length, tools: mcp.reduce((n, s) => n + s.tools.length, 0), cli: cli.length },
    sections: [
      ['link', [para(`${word('link-first')} ${prose(agentLink.precondition)}`), table(heads(['command', 'writes', 'refuses']), agentLink.commands.map((c) => [code(c.name), prose(c.writes), refusals(c)]))]],
      ['mcp', mcp.flatMap((s) => [`<h3>${code(s.server)}</h3>`, block(s.run), table(heads(['tool', 'does']), s.tools.map((t) => [code(t.name), prose(t.description)]))])],
      ['cli', cli.flatMap((c) => [`<h3>${code(c.file)}</h3>`, block(c.usage.map((u) => u.text).join('\n'))]), true],
    ],
  };
});

const conventions = page('figma-conventions', ({ pages, components, icons, nativeSlots, variables, canvasFurniture }, word, heads) => {
  const names = (list) => list.map(code).join(', ');
  const rules = (...of) => of.map((x) => para(prose(x.rule)));
  /** A section's pages as the file has them: an alphabetical section is sorted as `comparePageNames`
   *  (apps/plugin/src/file-setup.ts) sorts it, whatever order the taxonomy lists them in. */
  const key = (p) => p.name.replace(pages.prefix, '').toLowerCase();
  const inOrder = (s) => (s.order === 'alphabetical' ? [...s.pages].sort((a, b) => (key(a) < key(b) ? -1 : 1)) : s.pages);
  const pageCell = (p) => prose(p.name) + (p.usagePanelLead ? ` ${code(`usagePanelLead: ${p.usagePanelLead}`)}` : '');
  /** What a component's rules speak of beside its variant properties, under the keys the file gives them. */
  const variants = (c) => [
    ...c.variantProperties.map((v) => `${code(v.name)} ${prose(v.values.join(', '))}`),
    ...Object.entries({ values: c.values, 'codeOnly.axes': c.codeOnly?.axes, 'codeOnly.states': c.codeOnly?.states, rightToLeftSet: c.rightToLeftSet && [c.rightToLeftSet] })
      .filter(([, list]) => list).map(([k, list]) => `${code(k)} ${prose(list.join(', '))}`),
  ].join('<br>');
  /** A slot's settings, one to a line, as the file names them. */
  const settings = (s) => Object.entries(s ?? {}).map(([k, v]) => code(`${k}: ${v}`)).join('<br>');
  return {
    facts: { sets: components.list.length, glyphs: icons.glyphs.length, collections: variables.collections.length },
    sections: [
      ['pages', [...rules(pages), table(heads(['section', 'pages']), pages.sections.map((s) => [prose(s.header), inOrder(s).map(pageCell).join('<br>')]))]],
      ['sets', [...rules(components, components.privatePrefix, components.rightToLeft, components.placement, components.codeOnly), table(heads(['set', 'page', 'variants']), components.list.map((c) => [code(c.figmaName), prose(c.page), variants(c)]))]],
      ['icons', [...rules(icons), `<ul class="cols">${icons.glyphs.map((g) => `<li>${code(`${icons.namespace}/${g}`)}</li>`).join('')}</ul>`]],
      ['slots', [...rules(nativeSlots), table(heads(['set', 'property', 'settings', 'preferred']), nativeSlots.slots.map((s) => [code(s.component), code(s.property), settings(s.settings), names(s.preferred ?? [])]))]],
      ['variables', [...rules(variables), table(heads(['collection', 'modes']), variables.collections.map((c) => [code(c.name), names(c.modes ?? [])]))]],
      ['furniture', [...rules(canvasFurniture, canvasFurniture.aboutFrame, canvasFurniture.coverFrame, canvasFurniture.usagePanel, canvasFurniture.specsSheet, canvasFurniture.fileTemplates), para(names(canvasFurniture.fileTemplates.names))]],
    ],
  };
});

/** Every reference page, by its address below `/docs/`. */
export const REFERENCE_PAGES = { 'reference/commands.html': commands, 'reference/figma-conventions.html': conventions };
