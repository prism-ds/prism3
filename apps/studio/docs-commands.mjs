/**
 * The Commands page (#5983), `/docs/reference/commands.html`: every command an agent can call, drawn from the generated
 * reference beside it, `docs/public/reference/commands.json`, which `emit-agent-reference.ts --check` holds to the code.
 * Every command, message and usage line is shown as that file has it; the page's own words are in `_page.html`.
 * A tool's input schema stays in the JSON, which the page links.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc, shell, table } from './docs-markdown.mjs';

/** Text from the reference, with its `` `code` `` drawn as code. */
const prose = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const code = (s) => `<code>${esc(s)}</code>`;

export const COMMANDS_PAGE = 'reference/commands.html';

export const renderCommands = (docsDir) => {
  const { mcp, agentLink, cli } = JSON.parse(readFileSync(join(docsDir, 'reference/commands.json'), 'utf8'));
  return shell(docsDir, {
    at: COMMANDS_PAGE, root: '../',
    slots: (part) => {
      const word = (name, slots = {}) => part(`commands-${name}`, slots);
      const heads = (names) => names.map((n) => word(`col-${n}`));
      /** A command's refusals: the first message, and how many more there are. A refusal whose message is put together when it
       *  happens has none to quote, and counts. */
      const refusals = ({ refuses }) => {
        const first = refuses.find((r) => r.message);
        if (!first) return refuses.length ? word('refuses-computed') : word('refuses-never');
        return prose(first.message) + (refuses.length > 1 ? `<small>${word('refuses-more', { n: refuses.length - 1 })}</small>` : '');
      };
      const sections = [
        ['link', [`<p>${word('link-first')} ${prose(agentLink.precondition)}</p>`, table(heads(['command', 'writes', 'refuses']), agentLink.commands.map((c) => [code(c.name), prose(c.writes), refusals(c)]))]],
        ['mcp', mcp.flatMap((s) => [`<h3>${code(s.server)}</h3>`, `<pre tabindex="0"><code>${esc(s.run)}</code></pre>`, table(heads(['tool', 'does']), s.tools.map((t) => [code(t.name), prose(t.description)]))])],
        ['cli', cli.flatMap((c) => [`<h3>${code(c.file)}</h3>`, `<pre tabindex="0"><code>${esc(c.usage.map((u) => u.text).join('\n'))}</code></pre>`]), ' stacked'],
      ];
      const links = sections.map(([id]) => `<a href="#${id}">${word(id)}</a>`);
      const facts = word('facts', { link: agentLink.commands.length, tools: mcp.reduce((n, s) => n + s.tools.length, 0), cli: cli.length });
      const head = part('head', { title: word('title'), plain: '', lede: `<p class="lede">${word('lede')}</p>\n${facts}`, tabs: part('tabs', { links: links.join('') }), list: part('list', { links: links.map((l) => `<li>${l}</li>`).join('') }) });
      return {
        title: part('title', { text: word('title') }), path: part('path-reference', { root: '../', text: word('title') }),
        article: [head, ...sections.map(([id, blocks, cls = '']) => `<section class="sec${cls}" aria-labelledby="${id}"><div class="sec-h"><h2 id="${id}">${word(id)}</h2><p class="sec-d">${word(`${id}-note`)}</p></div><div class="sec-b">${blocks.join('\n')}</div></section>`)].join('\n'),
        source: word('source'),
      };
    },
  });
};
