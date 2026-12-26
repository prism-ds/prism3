/**
 * The component pages (#5983, spec in design pass 3): `/docs/components/index.html`, a page for each component, and its
 * specs on a page of their own (Q-DS12 A). Each is drawn from the engine's own page for the component,
 * `packages/engine/out/components/<id>.md`, which `regen --check` holds to the definitions, and which the site also serves
 * beside the page as markdown. So a page says what the engine says, in the spec's order; its own words are in `_page.html`.
 *
 * `docs-data/components.mjs` says which components have a page. `ORDER` below names every `##` section the engine writes and
 * where it goes, and a section it doesn't name stops the build: a new one is placed by a person, not lost.
 */
import { readFileSync } from 'node:fs';
import { componentPages, componentPath } from './docs-data/components.mjs';
import { examples, picturesCss } from './docs-pictures.mjs';
import { esc, partsOf, plain, renderMarkdown, shell } from './docs-markdown.mjs';

/** The groups in the rail and on the index, in the spec's order. */
export const CATEGORIES = ['form', 'navigation', 'overlay', 'feedback', 'foundations', 'data', 'layout'];

const pages = componentPages();
const known = new Map(pages.map((p) => [p.component.id, p.component]));
const inGroup = (c) => pages.filter((p) => p.component.category === c).map((p) => p.component);
const lost = pages.filter((p) => !CATEGORIES.includes(p.component.category));
if (lost.length) throw new Error(`docs-components: ${lost.map((p) => `${p.component.id} is in ${p.component.category}`).join(', ')}, a category with no group (CATEGORIES)`);
const inOrder = CATEGORIES.flatMap(inGroup);

/** A component by id, as markdown: a link to its page, or its name in plain words for a building block, which has none. */
const named = (id) => (componentPath(id) ? `[${known.get(id).name}](${id}.md)` : id.replace(/^_/, '').split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(''));

/** The engine's page, cut up: its fact lines by label, and each `##` section's text. */
const cut = (md) => {
  const [top, ...rest] = md.replace(/\n---\n\nGenerated from [^\n]*\n*$/, '\n').split(/^## /m);
  const facts = Object.fromEntries([...top.matchAll(/^- \*\*([^*]+):\*\* (.*)$/gm)].map((m) => [m[1], m[2]]));
  return { title: /^# (.+)$/m.exec(top)[1], summary: /^> (.+)$/m.exec(top)[1], facts, sections: Object.fromEntries(rest.map((s) => [s.slice(0, s.indexOf('\n')), s.slice(s.indexOf('\n') + 1).trim()])) };
};

/** `- **Label:** words` as a heading and a paragraph, for each label named. What is indented under the line comes with it. */
const headed = (md, labels) => md.split('\n').reduce(({ out, open }, l) => {
  const m = /^- \*\*([^*]+):\*\* (.*)$/.exec(l);
  if (m && labels.includes(m[1])) { out.push('', `### ${m[1]}`, '', m[2]); return { out, open: true }; }
  if (/^\S/.test(l)) open = false;
  out.push(open ? l.replace(/^ {2}/, '') : l);
  return { out, open };
}, { out: [], open: false }).out.join('\n').replace(/\n{3,}/g, '\n\n').trim();

/** The ids a `- **Label:** \`a\`, \`b\`` line names. */
const idsOn = (md, label) => [...(new RegExp(`^- \\*\\*${label}:\\*\\* (.*)$`, 'm').exec(md)?.[1] ?? '').matchAll(/`([\w-]+)`/g)].map((m) => m[1]);

/** The WCAG list as a table: the criterion, then what the engine says of it, after the first bracket or dash that isn't part
 *  of the criterion's own name. */
const wcag = (md, heads) => md.replace(/(### WCAG\n\n)((?:- .*\n?)+)/, (_, h, list) => `${h}${heads}\n| --- | --- |\n${list.trim().split('\n').map((l) => {
  const m = /^- (.+?(?: \((?:Minimum|Enhanced|AAA?)\))?)(?: \((.*)\)| — (.*))?$/.exec(l);
  const note = m[2] ?? m[3] ?? '';
  return `| ${[m[1], note && note[0].toUpperCase() + note.slice(1)].map((c) => c.replace(/(?<!\\)\|/g, '\\|')).join(' | ')} |`;
}).join('\n')}\n`);

/** The props table without its Required column: a prop that must be set says so at the end of its description. */
const props = (md, required) => md.split('\n').map((l) => {
  if (!l.startsWith('|')) return l;
  const c = l.replace(/^\| | \|$/g, '').split(/ (?<!\\)\| /);
  if (c.length !== 5) throw new Error(`docs-components: a props row has ${c.length} cells: ${l}`);
  return `| ${[c[0], c[1], c[2], c[3] === 'yes' ? `${c[4]} ${required}` : c[4]].join(' | ')} |`;
}).join('\n');

/** Two sections of a page side by side: each `<h3>` and what follows it, in a column. */
const columns = (html, cls) => `<div class="${cls}">${html.split(/(?=<h3 )/).map((x) => `<div>${x.trim()}</div>`).join('')}</div>`;

/** A token name is one long word, so four to a row run a table off the page. A long one may break after a dot or a slash; a short one stays whole. */
const wrapped = (html) => html.replace(/<table>[\s\S]*?<\/table>/g, (t) => t.replace(/<code>[^<]{14,}<\/code>/g, (c) => c.replace(/(?<!<)[./](?=[\w-])/g, '$&<wbr>'))).replaceAll('<div class="tw">', '<div class="tw wrap">');

/** Where each of the engine's sections goes. `Specs` has a page of its own. */
const ORDER = { Overview: 'when', Anatomy: 'anatomy', Styles: 'styles', 'Usage guidelines': 'usage', 'Content guidelines': 'content', Accessibility: 'a11y', 'Building it in code': 'props', 'Related components': 'related', Specs: 'specs' };

/** The page's sections as `{ id, text, note, html }`, in the spec's order. */
const sectionsOf = (id, { title, sections }, part) => {
  const shown = { id: 'examples', text: part('component-examples', {}), note: part('component-examples-note', {}), html: examples(id, title, (k) => part(`component-picture-${k}`, {})) };
  const strange = Object.keys(sections).filter((k) => !(k in ORDER));
  if (strange.length) throw new Error(`docs-components: ${id}.md has a section ORDER doesn't place: ${strange.join(', ')}`);
  const word = (k) => part(`component-${k}`, {});
  const [code, propsTable = ''] = sections['Building it in code'].split(/^### Props$/m);
  const overview = sections.Overview.split('\n').filter((l) => !/^- \*\*(Purpose|Use when|Avoid when):/.test(l)).join('\n').trim();
  const line = (label) => new RegExp(`^- \\*\\*${label}:\\*\\* (.*)$`, 'm').exec(sections.Overview)?.[1] ?? '';
  const related = ['Instead, consider', 'Often used with'].map((l) => [l, idsOn(sections['Related components'], l)]).filter(([, ids]) => ids.length)
    .map(([l, ids]) => `### ${l}\n\n${ids.map((i) => `- ${named(i)}`).join('\n')}`);
  const replaces = /^- \*\*Replaces:\*\*\n((?: {2}- .*\n?)+)/m.exec(sections['Related components'])?.[1].replace(/^ {2}/gm, '').trim();
  const body = {
    when: `### Use when\n\n${line('Use when')}\n\n### Avoid when\n\n${line('Avoid when')}\n\n### ${word('detail')}\n\n${overview}`,
    anatomy: sections.Anatomy,
    styles: sections.Styles ?? '',
    usage: sections['Usage guidelines'],
    content: sections['Content guidelines'],
    a11y: wcag(headed(sections.Accessibility, ['Keyboard', 'Focus', 'Screen readers']), `| ${word('col-criterion')} | ${word('col-note')} |`),
    props: [props(propsTable.trim(), word('required')), code.trim() && `### ${word('code')}\n\n${code.trim()}`].filter(Boolean).join('\n\n'),
    related: [...related, replaces && `### ${word('replaces')}\n\n${replaces}`].filter(Boolean).join('\n\n'),
    specs: `[${title} ${word('specs-link')}](${id}-specs.md): ${word('specs-say')}`,
  };
  return [shown, ...Object.entries(body).filter(([, md]) => md).map(([key, md]) => {
    const { html } = renderMarkdown(`## ${word(key)}\n\n${md}`, part).sections[0];
    const drawn = key === 'usage' ? html.replace(/<h3 id="do">[\s\S]*?<\/ul>\s*<h3 id="dont">[\s\S]*?<\/ul>/, (x) => columns(x, 'do-dont'))
      : key === 'related' ? columns(html, 'side') : key === 'anatomy' ? html.replace('<ol>', '<ol class="parts">') : html;
    // An id inside a section carries the section's, so "Labels" or "Anatomy" can't name two places on one page.
    return { id: key, text: word(key), note: word(`${key}-note`), html: wrapped(drawn).replace(/<h3 id="/g, `<h3 id="${key}-`) };
  })];
};

/** One page in the shell. `rail` opens the component's group in the rail, on this page and its specs. */
const page = (docsDir, { at, current, title, path, lede, facts, sections, stacked, category, pager = '', source, styles = '' }) => {
  const html = shell(docsDir, {
    at, root: '../', current,
    slots: (part) => {
      const links = sections.map((x) => `<a href="#${x.id}">${plain(x.text)}</a>`);
      const many = links.length > 1;
      const head = part('head', { title: esc(title), plain: many ? '' : ' plain', lede: `<p class="lede">${lede}</p>\n${facts}`, tabs: many ? part('tabs', { links: links.join('') }) : '', list: many ? part('list', { links: links.map((l) => `<li>${l}</li>`).join('') }) : '' });
      const drawn = sections.map((x) => `<section class="sec${stacked ? ' stacked' : ''}" aria-labelledby="${x.id}"><div class="sec-h"><h2 id="${x.id}">${x.text}${x.count ? ` <span class="count">${x.count}</span>` : ''}</h2>${x.note ? `<p class="sec-d">${x.note}</p>` : ''}</div><div class="sec-b">${x.html}</div></section>`);
      return { title: part('title', { text: esc(title) }), path, article: [head, ...drawn].join('\n'), pager, source, styles };
    },
  });
  if (!category) return html;
  const list = inGroup(category).map((c) => `<li><a href="../${componentPath(c.id)}"${componentPath(c.id) === current ? ` aria-current="${current === at ? 'page' : 'true'}"` : ''}>${esc(c.name)}</a></li>`).join('');
  return html.replace(new RegExp(`(<a href="\\.\\./components/index\\.html#${category}">[^<]*</a>)(?=</li>)`), (a) => `${a}<ul>${list}</ul>`);
};

/** What each page of the site under `components/` is, by address: `(docsDir) => html`. */
export const COMPONENT_PAGES = {
  'components/index.html': (docsDir) => {
    const part = partsOf(docsDir);
    const status = [...new Set(pages.map((p) => p.component.status))];
    return page(docsDir, {
      at: 'components/index.html', current: 'components/index.html', title: part('components-title', {}),
      path: part('path-index', { root: '../', section: part('components-title', {}) }),
      lede: part('components-lede', { n: pages.length }),
      facts: part('components-facts', { status: status.length === 1 ? part('components-all', { status: esc(status[0]) }) : status.map((s) => `${pages.filter((p) => p.component.status === s).length} ${esc(s)}`).join(', ') }),
      sections: CATEGORIES.map((c) => ({ id: c, text: part(`components-${c}`, {}), count: inGroup(c).length, html: `<ul class="rows names">${inGroup(c).map((x) => `<li><a href="${x.id}.html">${esc(x.name)}</a><span>${esc(x.summary).replace(/`([^`]+)`/g, '<code>$1</code>')}</span></li>`).join('')}</ul>` })),
      source: part('components-source', {}),
    });
  },
  ...Object.fromEntries(pages.flatMap(({ path, markdown, component: { id, name, category, status, inherits } }) => {
    const read = () => cut(readFileSync(markdown, 'utf8'));
    const source = (part) => part('component-source', { id });
    return [
      [path, (docsDir) => {
        const part = partsOf(docsDir), md = read(), at = inOrder.findIndex((c) => c.id === id);
        const inline = (text) => renderMarkdown(text, part).lede;
        const step = (which, c) => (c ? part(which, { href: `${c.id}.html`, text: esc(c.name) }) : '');
        const built = idsOn(md.sections['Related components'], 'Built from');
        const fact = (key, value) => (value ? part('component-fact', { label: part(`component-fact-${key}`, {}), value }) : '');
        return page(docsDir, {
          at: path, current: path, title: name, category, lede: inline(md.summary),
          path: part('path-page', { root: '../', section: part('components-title', {}), text: esc(name) }),
          facts: `<ul class="facts">${fact('status', esc(status[0].toUpperCase() + status.slice(1)))}${fact('aliases', md.facts['Also known as'] && esc(md.facts['Also known as']))}${fact('inherits', inherits && inline(named(inherits)))}${fact('built', built.length && inline(built.map(named).join(', ')))}</ul>\n`,
          sections: sectionsOf(id, md, part), source: source(part), styles: part('component-pictures', {}),
          pager: part('pager', { prev: at ? step('prev', inOrder[at - 1]) : part('prev', { href: 'index.html', text: part('components-title', {}) }), next: step('next', inOrder[at + 1]) }),
        });
      }],
      [path.replace('.html', '-specs.html'), (docsDir) => {
        const part = partsOf(docsDir);
        const [intro, ...rest] = read().sections.Specs.split(/^### /m);
        const [lede, ...more] = intro.trim().split('\n\n');
        const drawn = renderMarkdown([`# ${name}`, '', lede, '', ...more.flatMap((m) => [`## ${part('specs-read', {})}`, '', m, '']), ...rest.map((s) => `## ${s}`)].join('\n'), part);
        return page(docsDir, {
          at: path.replace('.html', '-specs.html'), current: path, title: part('specs-title', { name }), category, lede: drawn.lede, facts: '', stacked: true,
          path: part('path-specs', { root: '../', section: part('components-title', {}), id, name: esc(name) }), sections: drawn.sections.map((x) => ({ ...x, html: wrapped(x.html) })), source: source(part),
        });
      }],
    ];
  })),
};

/** The values every picture on these pages is drawn with, as a stylesheet: `components/pictures.css`. */
export const componentPictures = () => picturesCss(pages.map((p) => p.component.id));

/** The markdown behind each page, served beside it: `{ path, file }`. */
export const componentMarkdown = () => pages.map(({ component, markdown }) => ({ path: `components/${component.id}.md`, file: markdown }));
