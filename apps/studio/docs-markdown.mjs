/**
 * The docs' markdown, drawn as pages: the guides (#3176, owner decision Q3176.3 A), the release notes and the reports
 * (#5983), the folders in `SECTIONS`. `docs/public/<section>/<name>.md` stays the canonical file, which agents, `llms.txt`
 * and GitHub read; `<section>/<name>.html` is drawn from it on request by the dev server (`docs-route.mjs`) and written
 * by the site build (`build-site.mjs`). Nothing generated is committed.
 *
 * No dependency: the renderer covers the subset those pages use, and nothing more. Headings (`#`–`###`), paragraphs,
 * `-` and `1.` lists, tables, fenced code blocks, `**bold**`, `*italic*`, `` `code` ``, links, and three line shapes of their own:
 *   · `> text` is a message the plugin shows, labeled "Plugin message" (Q3176.4 A: no callout syntax);
 *   · `![what it shows](img/name-light.png)` is a picture, drawn with its `-dark` twin so it follows the page's theme.
 *   · `<details>`, `</details>` and `<summary>text</summary>`, each alone on its line, fold a long list (release notes).
 * HTML comments (the `src:` citations) are dropped: they stay in the source, where a gate can read them.
 * Anything outside the subset comes out as text, so `test-docs-route.ts` sees it as markdown left on the page.
 *
 * The page around the article is `docs/public/guides/_page.html`, and every string the renderer adds comes from it,
 * the page's `{{slot}}`s and its `<!-- part:name -->` fragments alike, so all of them sit in the US-English and
 * voice scans. The parts are cut out of the page before it is filled.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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
  s = s.replace(/`([^`]+)`/g, (_, c) => `\0${code.push(`<code>${esc(c)}</code>`) - 1}\0`);
  return esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${href(u)}">${t}</a>`)
    // Bold may hold an italic span, `**Build *Name***`, so the closing `**` is the one after it, not inside `***`. It may
    // also hold a star that means "any name", as in `**role peers: *.Row**`.
    .replace(/\*\*((?:[^*]|\*(?=\.)|\*[^*\s][^*]*\*)+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?![\w*])/g, '$1<em>$2</em>')
    .replace(/\0(\d+)\0/g, (_, i) => code[+i]);
};
const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));

const fill = (html, slots) => html.replace(/\{\{(\w+)\}\}/g, (_, k) => slots[k] ?? '');

/** The template's `<!-- part:name -->…<!-- /part -->` fragments, and the page with them cut out. */
const parts = (template) => {
  const found = {};
  const page = template.replace(/<!-- part:([\w-]+) -->([\s\S]*?)<!-- \/part -->\n?/g, (_, k, html) => { found[k] = html; return ''; });
  return { page, part: (k, slots) => fill(found[k] ?? '', slots) };
};

/** One guide's markdown as `{ title, html, headings }`: the article's HTML and its `##` / `###` headings. `part`
 *  draws the template's fragments: `picture` and `message`. */
export const renderMarkdown = (md, part) => {
  const lines = md.replace(/<!--[\s\S]*?-->/g, '').split('\n').map((l) => l.trimEnd());
  const out = [];
  const headings = [];
  const ids = new Map();
  let title = '';
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    let m;
    if (!l.trim()) { i++; continue; }
    if ((m = /^(#{1,3}) (.+)$/.exec(l))) {
      const level = m[1].length, text = inline(m[2]);
      if (level === 1) { title = text; out.push(`<h1>${text}</h1>`); } else {
        // A heading written twice gets `-1`, `-2`, as on GitHub: release notes repeat "Figma" under each class.
        const base = slug(text), seen = ids.get(base) ?? 0;
        ids.set(base, seen + 1);
        const id = seen ? `${base}-${seen}` : base;
        headings.push({ level, id, text });
        out.push(`<h${level} id="${id}">${text}</h${level}>`);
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
      out.push(`<div class="tbl"><table><thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (l.startsWith('> ')) {
      const quote = [];
      for (; lines[i]?.startsWith('> '); i++) quote.push(lines[i].slice(2));
      out.push(part('message', { text: inline(quote.join(' ')) }));
    } else if ((m = /^(-|\d+\.) /.exec(l))) {
      const tag = m[1] === '-' ? 'ul' : 'ol';
      const items = [];
      for (; i < lines.length && lines[i].trim(); i++) {
        const item = /^(?:-|\d+\.) (.*)$/.exec(lines[i]);
        if (item) items.push(item[1]); else items[items.length - 1] += ` ${lines[i].trim()}`;
      }
      // A numbered list a code block interrupted carries on from its own number.
      const from = tag === 'ol' && m[1] !== '1.' ? ` start="${parseInt(m[1], 10)}"` : '';
      out.push(`<${tag}${from}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
    } else {
      const para = [lines[i++].trim()];
      for (; i < lines.length && lines[i].trim() && !/^(#{1,3} |```|\||> |-\s|\d+\. |!\[|<\/?details>$|<summary>)/.test(lines[i]); i++) para.push(lines[i].trim());
      out.push(`<p>${inline(para.join(' '))}</p>`);
    }
  }
  return { title, html: out.join('\n'), headings };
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

/** The page `<section>/<name>.html`, or null when `<section>/<name>.md` does not exist. The side list holds the section's
 *  own pages: the guides numbered, with their reference below, and a generated section's in its table's order. */
export const renderPage = (docsDir, section, name) => {
  const dir = join(docsDir, section);
  const file = join(dir, `${name}.md`);
  if (!SECTIONS.includes(section) || !/^[\w.-]+$/.test(name) || /^[_.]/.test(name) || !existsSync(file)) return null;
  const { page: template, part } = parts(readFileSync(join(docsDir, 'guides/_page.html'), 'utf8'));
  const { title, html, headings } = renderMarkdown(readFileSync(file, 'utf8'), part);
  const guides = section === 'guides' ? guideOrder(dir) : null;
  const pages = guides ? guides.guides : tableOrder(dir);
  const link = (g, n) => `<li><a href="${g.name}.html"${g.name === name ? ' aria-current="page"' : ''}><span>${n}</span><span>${esc(g.title)}</span></a></li>`;
  const at = guides ? pages.findIndex((g) => g.name === name) : -1;
  const prev = at > 0 ? pages[at - 1] : null, next = at >= 0 && at < pages.length - 1 ? pages[at + 1] : null;
  const h2 = headings.filter((h) => h.level === 2);
  const plain = title.replace(/<[^>]+>/g, '');
  const sectionName = part(`section-${section}`, {});
  const slots = {
    title: plain,
    crumb: part(name === 'index' ? 'crumb-index' : 'crumb-page', { section: sectionName, text: plain }),
    section: sectionName,
    all: part(`all-${section}`, {}),
    pages: pages.map((g, n) => link(g, guides ? n + 1 : '')).join(''),
    reference: guides ? part('reference', { pages: guides.reference.map((g) => link(g, '')).join('') }) : '',
    article: html,
    prev: prev ? part('prev', { href: `${prev.name}.html`, text: esc(prev.title) }) : '',
    next: next ? part('next', { href: `${next.name}.html`, text: esc(next.title) }) : '',
    toc: h2.length > 1 ? h2.map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`).join('') : '',
    source: `${name}.md`,
    folder: section,
  };
  let page = template;
  if (!slots.prev && !slots.next) page = page.replace(/<!-- pager -->[\s\S]*?<!-- \/pager -->\n?/, '');
  if (!slots.toc) page = page.replace(/<!-- toc -->[\s\S]*?<!-- \/toc -->\n?/, '');
  return fill(page.replace(/<!--[\s\S]*?-->\n?/g, ''), slots);
};
