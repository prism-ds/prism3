/**
 * The plugin's homes (#2879; the owner's Q485 C, and Q613 A on all ten wireframe questions): what the plugin shows in a
 * file with no brand when the start window is not the answer.
 *
 *   · THE LIBRARY HOME. The file uses a published Prism3 library and holds no Prism3 tokens of its own (the main thread's
 *     `file-kind.ts` decided it, by a stamp Prism3 wrote). It opens with no dialog: the library, the evidence on this
 *     page, Docs for a file like this (#4882, `library-docs.ts`), the agent link, and "Set up a brand in this file…", which opens the start window (its X comes back here).
 *     Then Rebind (Q613 4 A): an agent runs it, so the card only copies the prompt that asks for it. Audit is a later PR (Q613 5).
 *   · READING, while the main thread reads the current page (at most 1.5 s, Q613 2 A), so neither the start window nor a
 *     home flashes open and then away.
 *
 * WHAT IT OWNS. The home's region and its words; `frame.ts` mounts it once, shows it in the `home` layout, and paints it
 * from the view `main.ts` lends. THE AGENT LINK IS NOT DRAWN HERE: the card holds a stable, empty slot (`home-agent`),
 * which the plugin's own entry fills with a switch on the same main-thread state as the bar's Agent tile
 * (`apps/plugin/src/agent-link-ui.ts`; Q613 3 A). The Rebind card's button waits on the same state, so its slot
 * (`home-rebind`) is filled there too, with the prompt this file writes for the library (`rebindPrompt`). The web build carries none of it, and neither home opens on the web
 * (Q613 7 A).
 *
 * The copy is the wireframe's (`docs/voice-standard.md` §4, plugin register). Each line is a pure function of the view,
 * exported, so a test reads the words without a DOM.
 */
import type { LibraryFileView } from '../write-adapter';
import { h, hook } from './dom';

export type HomeView =
  | { readonly kind: 'reading' }
  | { readonly kind: 'library'; readonly library: LibraryFileView };

/** The wireframe's words (#2879, approved with Q613). */
export const HOME_COPY = {
  reading: 'Reading this file',
  libraryBadge: 'Library file',
  libraryStart: 'Set up a brand in this file…',
  agentTitle: 'Agent link',
  rebindTitle: 'Rebind',
  rebindCopy: 'Copy rebind prompt',
  rebindOff: 'Turn on the agent link to rebind.',
  rebindCopied: 'Copied — paste it to your agent.',
  // DRAFT (#2879): the wireframe has no words for a copy the browser refuses.
  rebindNotCopied: 'Not copied. Press Copy rebind prompt again.',
  /** The library's name when the team-library list could not give one. */
  unnamed: 'Prism3 library',
} as const;

const num = (n: number): string => n.toLocaleString('en-US');
const plural = (n: number, one: string, many: string): string => `${num(n)} ${n === 1 ? one : many}`;

/** The library's name, as the bar and the home's heading show it. */
export const libraryTitle = (l: LibraryFileView): string => l.name ?? HOME_COPY.unnamed;

/** The version line: one version, a range, or why there is none. */
export const libraryMeta = (l: LibraryFileView): string => {
  const v = l.versions;
  if (v.length === 1) return `Prism3 library · built by Prism3 ${v[0]}`;
  if (v.length > 1) return `Prism3 library · built by Prism3 ${v[0]}–${v[v.length - 1]} (${v.length} versions on this page)`;
  // DRAFT (#2879): when only variables or styles from it are on this page, no component was there to carry a stamp.
  return l.instances > 0
    ? 'Prism3 library · version not recorded — its components don’t say which version built them'
    : 'Prism3 library · version not recorded — no component from it is on this page';
};

/** The evidence: what on THIS page comes from the library. */
export const libraryEvidence = (l: LibraryFileView): string => {
  const parts = [l.instances > 0 ? plural(l.instances, 'instance', 'instances') : null,
    l.bindings > 0 ? plural(l.bindings, 'variable binding', 'variable bindings') : null,
    l.styles > 0 ? plural(l.styles, 'style', 'styles') : null].filter((x): x is string => !!x);
  // DRAFT (#2879): the styles, and the comma a third part needs.
  const list = parts.length > 2 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts.join(' and ');
  return `This page uses ${list} from it. The file has no Prism3 variables of its own.`;
};

/** The library as a sentence names it. DRAFT (#2879): the article, for a library with no name to show. */
const inSentence = (l: LibraryFileView): string => l.name ?? 'the Prism3 library';

/** What the Rebind card says (the wireframe's words, with the library's name). */
export const rebindText = (l: LibraryFileView): string =>
  `Moves layers from another library onto ${inSentence(l)}, screen by screen, keeping every instance attached. An agent runs it through the agent link.`;

/** What the button copies, for the person to paste to their agent. DRAFT (#2879): the wireframe doesn't write it. */
export const rebindPrompt = (l: LibraryFileView): string =>
  `Use the prism3-rebind skill to move this Figma file’s layers from another library onto ${inSentence(l)}, screen by screen, keeping every instance attached. Work through the Prism3 agent link.`;

export type Home = {
  /** The home's region, the page's `main` while it shows. */
  readonly node: HTMLElement;
  /** Null: no home shows now. */
  readonly paint: (v: HomeView | null) => void;
};

/** Mount the home's region once. `startBrand` leaves the library home for Start. `docs` mounts Docs into the library home, and only
 *  while that shows (null: none), since it follows the selection. */
export const mountHome = (startBrand: () => void, docs: ((root: HTMLElement, cleanups: (() => void)[]) => void) | null = null): Home => {
  const node = hook(h('main', 'p3-home'), 'home');
  node.tabIndex = -1;
  const col = h('div', 'p3-home-col');
  const head = hook(h('div', 'p3-home-head'), 'home-head');
  const title = hook(h('h1', 'p3-home-title'), 'home-title');
  const meta = hook(h('p', 'p3-home-meta'), 'home-meta');
  const line = hook(h('p', 'p3-home-meta'), 'home-line');
  head.append(title, meta, line);
  // Reading: a status line, announced once as it appears.
  const reading = hook(h('p', 'p3-home-reading'), 'home-reading');
  reading.setAttribute('role', 'status');
  const spin = h('span', 'p3-spin');
  spin.setAttribute('aria-hidden', 'true');
  reading.append(spin, h('span', undefined, HOME_COPY.reading));
  // The agent link's card: its slot is filled by the plugin's entry, never by this file.
  const agentCard = hook(h('section', 'p3-home-card'), 'home-agent-card');
  agentCard.setAttribute('aria-label', HOME_COPY.agentTitle);
  agentCard.append(hook(h('div', 'p3-home-agent'), 'home-agent'));
  // Rebind's card: its words are painted here; its button is the plugin entry's, which reads the prompt off the slot.
  const rebindCard = hook(h('section', 'p3-home-card'), 'home-rebind-card');
  rebindCard.setAttribute('aria-label', HOME_COPY.rebindTitle);
  const rebindLine = hook(h('p', 'p3-home-meta'), 'home-rebind-text');
  const rebindSlot = hook(h('div', 'p3-home-row'), 'home-rebind');
  rebindCard.append(h('h2', undefined, HOME_COPY.rebindTitle), rebindLine, rebindSlot);
  const start = hook(h('button', 'p3-btn p3-btn-page'), 'home-start');
  start.type = 'button';
  start.onclick = () => startBrand();
  const row = h('div', 'p3-home-row');
  row.append(start);
  const docsAt = h('div', 'p3-home-docsat');
  let docsOpen: (() => void)[] | null = null;
  col.append(reading, head, docsAt, agentCard, rebindCard, row);
  node.append(col);

  const paint = (v: HomeView | null): void => {
    const show = v?.kind === 'library' && !!docs;
    docsAt.hidden = !show;
    if (show && !docsOpen) docs!(docsAt, docsOpen = []);
    else if (!show && docsOpen) { for (const c of docsOpen) c(); docsOpen = null; }
    if (!v) return;
    node.dataset.kind = v.kind;
    reading.hidden = v.kind !== 'reading';
    head.hidden = v.kind === 'reading';
    row.hidden = v.kind === 'reading';
    agentCard.hidden = v.kind !== 'library';
    rebindCard.hidden = v.kind !== 'library';
    if (v.kind === 'library') {
      title.textContent = libraryTitle(v.library);
      meta.textContent = libraryMeta(v.library);
      line.hidden = false;
      line.textContent = libraryEvidence(v.library);
      rebindLine.textContent = rebindText(v.library);
      rebindSlot.dataset.prompt = rebindPrompt(v.library);
      start.textContent = HOME_COPY.libraryStart;
      start.className = 'p3-btn p3-btn-ghost';
    }
  };
  return { node, paint };
};
