/**
 * The pages drawn from the generated reference (#5983). `docs/public/reference/<name>.json` is held to the code by its
 * emitter's `--check`; `/docs/reference/<name>.html` shows it to a person, beside the file agents fetch. What the file says is
 * shown as the file has it; a page's own words are in `_page.html`.
 *
 *   · `commands`: every command an agent can call. A tool's input schema stays in the JSON, which the page links.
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

/** Every reference page, by its address below `/docs/`. */
export const REFERENCE_PAGES = { 'reference/commands.html': commands };
