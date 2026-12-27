/**
 * The docs' markdown, drawn as pages: the guides (#3176, owner decision Q3176.3 A), the release notes and the reports
 * (#5983), the folders in `SECTIONS`. `docs/public/<section>/<name>.md` stays the canonical file, which agents, `llms.txt`
 * and GitHub read; `<section>/<name>.html` is drawn from it on request by the dev server (`docs-route.mjs`) and written
 * by the site build (`build-site.mjs`). Nothing generated is committed.
 *
 * No dependency: the renderer covers the subset those pages use, and nothing more. Headings (`#`–`###`), paragraphs,
 * `-` and `1.` lists (a `-` list inside an item, and a second paragraph, both indented by two), a backslash before a sign, tables, fenced code blocks, `**bold**`, `*italic*`, `` `code` ``, links, and three line shapes of their own:
 *   · `> text` is a message the plugin shows, labeled "Plugin message" (Q3176.4 A: no callout syntax);
 *   · `![what it shows](img/name-light.png)` is a picture, drawn with its `-dark` twin so it follows the page's theme.
 *   · `<details>`, `</details>` and `<summary>text</summary>`, each alone on its line, fold a long list (release notes).
 * HTML comments (the `src:` citations) are dropped: they stay in the source, where a gate can read them.
 * Anything outside the subset comes out as text, so `test-docs-route.ts` sees it as markdown left on the page.
 *
 * The component pages (`docs-components.mjs`) are drawn with the same renderer and shell, from the engine's own markdown.
 *
 * The page around the article is `docs/public/_page.html`, for the home page and the 404 too (#5983), and every string the renderer adds comes from it,
 * the page's `{{slot}}`s and its `<!-- part:name -->` fragments alike, so all of them sit in the US-English and
 * voice scans. The parts are cut out of the page before it is filled.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { componentPages } from './docs-data/components.mjs';

export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A heading's anchor, the way GitHub makes it, so `file.md#anchor` links keep working on the page.
 * Two known divergences, none reached by a current heading: `.trim()` runs after punctuation is
 * stripped (`& more` gives `more`, GitHub `-more`); and
 * combining marks (`\p{M}`) are stripped, which GitHub keeps.
 */
export const slug = (text) => text.toLowerCase().replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot);/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');

/** The folders under `docs/public/` whose markdown is drawn as pages. */
export const SECTIONS = ['guides', 'releases', 'reports'];

/** A link to a drawn page's `.md`, beside this one or in another section, points at the page; every other link is left as written. */
const DRAWN_LINK = new RegExp(`^(?:\\.\\./(?:${SECTIONS.join('|')})/)?[\\w.-]+\\.md(?=#|$)`);
const href = (u) => DRAWN_LINK.test(u) ? u.replace(/\.md(?=#|$)/, '.html') : u;

const inline = (s) => {
  const code = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => `\0${code.push(`<code>${esc(c)}</code>`) - 1}\0`)
    // A backslash before a sign makes it a plain one, set aside like code so nothing below reads it as markdown.
    .replace(/\\([\\`*_{}[\]()#+.!|<>~-])/g, (_, c) => `\0${code.push(esc(c)) - 1}\0`);
  return esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${href(u)}">${t}</a>`)
    // Bold may hold an italic span, `**Build *Name***`, so the closing `**` is the one after it, not inside `***`. It may
    // also hold a star that means "any name", as in `**role peers: *.Row**`.
    .replace(/\*\*((?:[^*]|\*(?=\.)|\*[^*\s][^*]*\*)+?)\*\*/g, '<strong>$1</strong>')
    // A star in a name is no mark (#6609): `icon.size.*` ends one, `*.Row` starts one. So italics never open after a full
    // stop, and never on a star with a closing sign after it, as in `(*)`.
    .replace(/(^|[^\w*.])\*([^*\s.,;:)][^*]*?)\*(?![\w*])/g, '$1<em>$2</em>')
    .replace(/\0(\d+)\0/g, (_, i) => code[+i]);
};
export const plain = (html) => html.replace(/<[^>]+>/g, '');
/** A table row's cells. `\\|` is a bar inside a cell, as on GitHub, in code too. */
const cells = (row) => row.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/).map((c) => inline(c.trim().replace(/\\\|/g, '|')));

const fill = (html, slots) => html.replace(/\{\{(\w+)\}\}/g, (_, k) => slots[k] ?? '');

/** The template's `<!-- part:name -->…<!-- /part -->` fragments, and the page with them cut out. */
const parts = (template) => {
  const found = {};
  const page = template.replace(/<!-- part:([\w-]+) -->([\s\S]*?)<!-- \/part -->\n?/g, (_, k, html) => { found[k] = html; return ''; });
  return { page, part: (k, slots) => fill(found[k] ?? '', slots) };
};

/** The words `_page.html` holds, by part name. */
export const partsOf = (docsDir) => parts(readFileSync(join(docsDir, '_page.html'), 'utf8')).part;

/** A table, drawn. Each cell after the first carries its header's words, which stand beside it when the table restacks on a
 *  phone, and a column of nothing but numbers is set to the right. */
export const table = (head, rows) => {
  const number = head.map((_, c) => rows.length > 0 && rows.every((r) => /^[\d,.]+$/.test(plain(r[c] ?? '')) && !/^\d+\.\d+\.\d+$/.test(plain(r[c]))));
  const cls = (c) => (number[c] ? ' class="num"' : '');
  return `<div class="tw"><table><thead><tr>${head.map((h, c) => `<th scope="col"${cls(c)}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v, c) => `<td${cls(c)}${c ? ` data-label="${plain(head[c] ?? '')}"><div>${v}</div>` : `>${v}`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};

/** One page's markdown as `{ title, lede, sections, headings }`. `title` is its `#` line; `lede` the paragraph right under it,
 *  or ''; `sections` one `{ id, text, html }` per `##`, the first with neither where words come before one; `headings` every
 *  `##` and `###`. `part` draws the template's fragments: `picture` and `message`. */
export const renderMarkdown = (md, part) => {
  const lines = md.replace(/[ \t]*<!--[\s\S]*?-->/g, '').split('\n').map((l) => l.trimEnd());
  const sections = [{ blocks: [] }];
  let lede = '';
  const out = { push: (html) => sections[sections.length - 1].blocks.push(html) };
  const headings = [];
  const ids = new Map();
  let title = '';
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    let m;
    if (!l.trim()) { i++; continue; }
    if ((m = /^(#{1,3}) (.+)$/.exec(l))) {
      const level = m[1].length, text = inline(m[2]);
      if (level === 1) title = text; else {
        // A heading written twice gets `-1`, `-2`, as on GitHub: release notes repeat "Figma" under each class.
        const base = slug(text), seen = ids.get(base) ?? 0;
        ids.set(base, seen + 1);
        const id = seen ? `${base}-${seen}` : base;
        headings.push({ level, id, text });
        if (level === 2) sections.push({ id, text, blocks: [] }); else out.push(`<h3 id="${id}">${text}</h3>`);
      }
      i++;
    } else if (/^```\w*$/.test(l)) {
      const code = [];
      for (i++; i < lines.length && lines[i] !== '```'; i++) code.push(lines[i]);
      i++;
      // Focusable, so a line wider than the column can be scrolled from the keyboard.
      out.push(`<pre tabindex="0"><code>${esc(code.join('\n'))}</code></pre>`);
    } else if (/^<\/?details>$/.test(l)) {
      out.push(l);
      i++;
    } else if ((m = /^<summary>([^<]+)<\/summary>$/.exec(l))) {
      out.push(`<summary>${inline(m[1])}</summary>`);
      i++;
    } else if ((m = /^!\[([^\]]+)\]\((img\/[\w-]+)-light\.png\)$/.exec(l))) {
      out.push(part('picture', { text: esc(m[1]), src: m[2] }));
      i++;
    } else if (l.startsWith('|') && /^\|[\s|:-]+\|$/.test(lines[i + 1] ?? '')) {
      const head = cells(l);
      const rows = [];
      for (i += 2; lines[i]?.startsWith('|'); i++) rows.push(cells(lines[i]));
      out.push(table(head, rows));
    } else if (l.startsWith('> ')) {
      const quote = [];
      for (; lines[i]?.startsWith('> '); i++) quote.push(lines[i].slice(2));
      out.push(part('message', { text: inline(quote.join(' ')) }));
    } else if ((m = /^(-|\d+\.) /.exec(l))) {
      const tag = m[1] === '-' ? 'ul' : 'ol';
      const items = [];
      for (; i < lines.length && (lines[i].trim() || /^ {2}\S/.test(lines[i + 1] ?? '')); i++) {
        const item = /^(?:-|\d+\.) (.*)$/.exec(lines[i]), sub = /^ {2}- (.*)$/.exec(lines[i]), last = items[items.length - 1];
        if (item) items.push({ paras: [item[1]], subs: [] });
        else if (sub) last.subs.push(sub[1]);
        else if (!lines[i].trim()) last.paras.push('');
        else last.paras.push(`${last.paras.pop()} ${lines[i].trim()}`.trim());
      }
      const drawn = ({ paras, subs }) => [paras.length > 1 ? paras.map((t) => `<p>${inline(t)}</p>`).join('') : inline(paras[0]), subs.length ? `<ul>${subs.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>` : ''].join('');
      // A numbered list a code block interrupted carries on from its own number.
      const from = tag === 'ol' && m[1] !== '1.' ? ` start="${parseInt(m[1], 10)}"` : '';
      out.push(`<${tag}${from}>${items.map((t) => `<li>${drawn(t)}</li>`).join('')}</${tag}>`);
    } else {
      const para = [lines[i++].trim()];
      for (; i < lines.length && lines[i].trim() && !/^(#{1,3} |```|\||> |-\s|\d+\. |!\[|<\/?details>$|<summary>)/.test(lines[i]); i++) para.push(lines[i].trim());
      const html = inline(para.join(' '));
      if (!lede && sections.length === 1 && !sections[0].blocks.length) lede = html; else out.push(`<p>${html}</p>`);
    }
  }
  return { title, lede, headings, sections: sections.filter((x) => x.id || x.blocks.length).map(({ id, text, blocks }) => ({ id, text, html: blocks.join('\n') })) };
};

/** The guides in `index.md`'s order, `{ name, title }`, then the reference pages its last line links. */
export const guideOrder = (guidesDir) => {
  const index = readFileSync(join(guidesDir, 'index.md'), 'utf8');
  const guides = [...index.matchAll(/^\d+\. \[([^\]]+)\]\(([\w-]+)\.md\)/gm)].map((m) => ({ name: m[2], title: m[1] }));
  const reference = [...index.replace(/<!--[\s\S]*?-->/g, '').split('\n').filter((l) => !/^\d+\. /.test(l)).join('\n').matchAll(/\[([^\]]+)\]\(([\w-]+)\.md\)/g)]
    .map((m) => ({ name: m[2], title: m[1][0].toUpperCase() + m[1].slice(1) }));
  return { guides, reference };
};

/** A generated section's pages in its `index.md` table's order, `{ name, title }`: every release or report. */
const tableOrder = (dir) => [...readFileSync(join(dir, 'index.md'), 'utf8').matchAll(/^\| \[([^\]]+)\]\(([\w.-]+)\.md\)/gm)].map((m) => ({ name: m[2], title: m[1] }));

/** Every release, newest first, as each fold records it. */
const releases = (docsDir) => JSON.parse(readFileSync(join(docsDir, 'releases/index.json'), 'utf8')).releases;

/** The guides the rail puts under Get started; the rest are under Guides (Q-DS6). Previous and Next follow `index.md` alone. */
const GET_STARTED = ['start-here', 'theme-a-brand', 'use-tokens-in-an-app'];

/** The shell around one page (`_page.html`). `at` is the page's address below `/docs/`, `root` the way back up from it, and
 *  `current` the rail link that stands for it where the page has none of its own. */
export const shell = (docsDir, { at, root, current = at, slots }) => {
  const { page, part } = parts(readFileSync(join(docsDir, '_page.html'), 'utf8'));
  const { guides } = guideOrder(join(docsDir, 'guides'));
  const rail = (list) => list.map((g) => part('guide', { root, name: g.name, text: esc(g.title) })).join('');
  const body = fill(page.replace(/<!--[\s\S]*?-->\n?/g, ''), {
    root, version: releases(docsDir)[0].version,
    start: rail(GET_STARTED.map((n) => guides.find((g) => g.name === n)).filter(Boolean)), guides: rail(guides.filter((g) => !GET_STARTED.includes(g.name))),
    ...Object.fromEntries(Object.entries(slots(part)).map(([k, v]) => [k, v ?? ''])),
  });
  // The rail's link to this page, or to the section it sits in, is the current one.
  const link = `<a href="${root}${current}"`;
  return body.replace(/<nav class="rail"[\s\S]*?<\/nav>/, (rail) => rail.replace(new RegExp(`(<li>)${link.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`), `$1${link} aria-current="${current === at ? 'page' : 'true'}"`));
};

/** The home page: `index.html`'s content in the shell. */
export const renderHome = (docsDir) => shell(docsDir, {
  at: 'index.html', root: '',
  slots: (part) => ({ title: part('title-home', {}), path: part('path-home', {}), article: fill(readFileSync(join(docsDir, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->\n?/g, ''), { components: componentPages().length, ...releases(docsDir)[0] }) }),
});

/** The 404 page. It is served at whatever address was asked for, so it links by full path. */
export const renderMissing = (docsDir) => shell(docsDir, {
  at: '404.html', root: '/docs/',
  slots: (part) => ({ title: part('title', { text: 'Page not found' }), path: part('path-missing', { root: '/docs/' }), article: part('missing', { root: '/docs/' }) }),
});

/** The words a release page opens with, sorted out of its markdown's opening: the lede, and how to read the page. Its first
 *  line, the date and the counts, is drawn as facts from `index.json` instead. */
const releaseIntro = (docsDir, version, part) => {
  const { sections } = renderMarkdown(readFileSync(join(docsDir, `releases/${version}.md`), 'utf8'), part);
  const [, lede, read] = /^<p>([\s\S]*?)<\/p>\n([\s\S]*)$/.exec(sections[0]?.id ? '' : sections[0]?.html ?? '') ?? [];
  if (!lede || !/^<ul>/.test(read)) throw new Error(`docs-markdown: releases/${version}.md does not open with its lede and its list of what each kind of change means`);
  return { lede, read };
};

/** What the release pages add to their markdown (#5983): the facts row, a line under each label, lists of names in two
 *  columns, and, on the index, what each kind of change means, in the newest release's own words. */
const releaseParts = (docsDir, name, drawn, part) => {
  const all = releases(docsDir), release = all.find((r) => r.version === name);
  const read = (html) => ({ id: 'how-to-read-them', text: part('read', {}), html });
  if (!release) {
    const [versions, ...rest] = drawn.sections;
    return { ...drawn, sections: [{ id: 'versions', text: part('versions', {}), note: part('versions-note', {}), html: versions.html }, ...rest, read(/^<ul>[\s\S]*?<\/ul>/.exec(releaseIntro(docsDir, all[0].version, part).read)[0]),
      { id: 'not-yet-in-a-version', text: part('next-version', {}), note: part('next-version-note', {}), html: part('next-version-say', { version: all[0].version }) }] };
  }
  const intro = releaseIntro(docsDir, name, part);
  const sections = drawn.sections.filter((x) => x.id).map((x) => ({
    ...x, note: part(`note-${x.id}`, {}), html: x.id === 'in-detail' ? x.html : x.html.replace(/<ul>/g, '<ul class="cols">'),
  }));
  return { ...drawn, lede: intro.lede, facts: part('facts', { date: release.date, from: release.from, ...release.counts }), sections: [read(intro.read), ...sections] };
};

/** The page `<section>/<name>.html`, or null when `<section>/<name>.md` does not exist. A guide's sections stack; a release
 *  note's and a report's sit beside a narrow label. Previous and Next follow the guides' order, or a generated section's
 *  index and then its table. */
export const renderPage = (docsDir, section, name) => {
  const dir = join(docsDir, section);
  const file = join(dir, `${name}.md`);
  if (!SECTIONS.includes(section) || !/^[\w.-]+$/.test(name) || /^[_.]/.test(name) || !existsSync(file)) return null;
  const isGuide = section === 'guides', isIndex = name === 'index';
  return shell(docsDir, {
    at: `${section}/${name}.html`, root: '../', current: isGuide ? `${section}/${name}.html` : `${section}/index.html`,
    slots: (part) => {
      const markdown = renderMarkdown(readFileSync(file, 'utf8'), part);
      const { title, lede, facts = '', sections } = section === 'releases' ? releaseParts(docsDir, name, markdown, part) : markdown;
      const sectionName = part(`section-${section}`, {});
      const pages = isGuide ? guideOrder(dir).guides : [{ name: 'index', title: sectionName }, ...tableOrder(dir)];
      const at = pages.findIndex((g) => g.name === name);
      const step = (which, g) => (at >= 0 && g ? part(which, { href: `${g.name}.html`, text: esc(g.title) }) : '');
      const prev = step('prev', pages[at - 1]), next = step('next', pages[at + 1]);
      const listed = sections.filter((x) => x.id);
      const toc = listed.length > 1;
      const links = listed.map((x) => `<a href="#${x.id}">${plain(x.text)}</a>`);
      const head = part('head', {
        title, plain: toc ? '' : ' plain', lede: lede && `<p class="lede">${lede}</p>\n${facts}`,
        tabs: toc ? part('tabs', { links: links.join('') }) : '',
        list: toc ? part('list', { links: links.map((l) => `<li>${l}</li>`).join('') }) : '',
      });
      const drawn = sections.map((x) => `<section class="sec${isGuide ? ' stacked' : ''}"${x.id ? ` aria-labelledby="${x.id}"` : ''}>${x.id ? `<div class="sec-h"><h2 id="${x.id}">${x.text}</h2>${x.note ? `<p class="sec-d">${x.note}</p>` : ''}</div>` : ''}<div class="sec-b">${x.html}</div></section>`);
      return {
        title: part('title', { text: plain(title) }),
        path: part(isIndex ? 'path-index' : 'path-page', { root: '../', section: sectionName, text: plain(title) }),
        article: [head, ...drawn].join('\n'),
        pager: prev || next ? part('pager', { prev, next }) : '',
        source: part('source', { source: `${name}.md`, folder: section }),
      };
    },
  });
};
