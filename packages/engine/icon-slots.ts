/**
 * Prism3 engine — THE ICON SLOT MANIFEST (#5123 step 4, owner decision 5 of 2026-12-07). PURE: no `node:*`, no I/O, so
 * the plugin bundles it beside the icon set.
 *
 * Prism3 is a white-label kit: a brand swaps in its own icons. With role names (`icon-set.ts`), most brands need no map:
 * they draw their art under Prism3's names. What a brand needs to do that well is a list of what each name is FOR, which
 * component uses it, and whether it may be left out. This file is that list, authored:
 *
 *   · `ICON_BRIEFS` — each name's one-line role brief and its search keywords. The brief says the job, never the
 *     drawing, because a brand may draw the job another way (rule 1). The keywords are what a designer types into
 *     Figma's search and are written on each `icon/<glyph>` component's description (`iconComponentDescription`).
 *     Copy approved by the owner, 2026-12-08 (#5123 Q5 A: the agent drafts, the owner approves in the PR).
 *   · `ICON_FALLBACKS` — the OPTIONAL names and the name each falls back to (Q-N5 A: an optional `-solid` form that
 *     falls back to its base name; `clear` falls back to `close`). Every other name is REQUIRED: it has no fallback,
 *     so a brand that leaves it out draws Prism3's default art. A brand that draws or maps the fallback and not the
 *     optional name gets its fallback's art there too (`withIconFallbacks`, `icon-map.ts`).
 *
 * AUTHORED, never derived. Both tables are typed by a person: a brief generated from the name would say only what the
 * name says, and a fallback computed from a `-solid` suffix would agree with the vocabulary by construction
 * (`docs/34` shape 1). `test.ts` holds every name to exactly one brief, and the fallbacks to a typed list of its own.
 *
 * `iconSlotManifest` joins these with what the defs say (which component draws or holds each icon, and whether it
 * mirrors) into `out/components/icon-slots.json`, which `emit-component-docs.ts` writes.
 */
import type { ComponentDef, Mirror, PartDef } from './component-schema';
import { drawnAxisValues, expandKey } from './component-schema';
import { ICON_NAMES } from './icon-glyphs';
import { RTL_MIRRORED_GLYPHS } from './icon-set';

/** One name's role brief (a line, the job and never the drawing) and its search keywords (3 to 6, lowercase). */
export type IconBrief = { brief: string; keywords: readonly string[] };

/** Every Prism3 icon name's brief and keywords. Approved by the owner, 2026-12-08 (#5123 Q5 A). In `ICON_SOURCES`'s order. */
export const ICON_BRIEFS: Readonly<Record<string, IconBrief>> = {
  // ── arrows and chevrons ── directions are physical, as drawn in left-to-right text (rule 4)
  'chevron-down': { brief: 'Opens a menu, list or section below, or marks one that is closed.', keywords: ['expand', 'open', 'dropdown', 'disclosure', 'caret'] },
  'chevron-up': { brief: 'Closes a section that is open, or marks one that is.', keywords: ['collapse', 'close', 'caret', 'disclosure'] },
  'chevron-left': { brief: 'Goes back one step: the previous page, item or level.', keywords: ['back', 'previous', 'prior', 'caret'] },
  'chevron-right': { brief: 'Goes forward one step: the next page or item, or a submenu.', keywords: ['next', 'forward', 'submenu', 'caret'] },
  'arrow-down': { brief: 'Moves or points down: scroll down, move down, or descending order.', keywords: ['descending', 'lower', 'scroll', 'south'] },
  'arrow-up': { brief: 'Moves or points up: scroll up, move up, or ascending order.', keywords: ['ascending', 'raise', 'scroll', 'north', 'top'] },
  'arrow-left': { brief: 'Moves back, or goes back to where the user came from.', keywords: ['back', 'previous', 'return', 'west'] },
  'arrow-right': { brief: 'Moves forward: continue, go to, or submit and go on.', keywords: ['next', 'forward', 'continue', 'proceed', 'go'] },
  'arrow-up-left': { brief: 'Points up and back, on the diagonal.', keywords: ['diagonal', 'northwest', 'corner'] },
  'arrow-up-right': { brief: 'Points up and forward, on the diagonal: a rise or a trend going up.', keywords: ['diagonal', 'northeast', 'increase', 'trend', 'growth'] },
  'arrow-down-left': { brief: 'Points down and back, on the diagonal.', keywords: ['diagonal', 'southwest', 'corner'] },
  'arrow-down-right': { brief: 'Points down and forward, on the diagonal: a fall or a trend going down.', keywords: ['diagonal', 'southeast', 'decrease', 'trend', 'decline'] },

  // ── primitives ── one drawing, several jobs (rule 2)
  check: { brief: 'Done, selected or confirmed; also the checkbox mark when checked.', keywords: ['tick', 'done', 'selected', 'confirm', 'complete'] },
  minus: { brief: 'Removes one, decreases or collapses; also the checkbox mark when partly checked.', keywords: ['subtract', 'decrease', 'remove', 'collapse', 'dash', 'indeterminate'] },
  plus: { brief: 'Adds one, increases, creates or expands.', keywords: ['add', 'new', 'create', 'increase', 'expand'] },
  close: { brief: 'Closes or dismisses what it sits on: a dialog, banner, tag or panel.', keywords: ['dismiss', 'x', 'cancel', 'exit', 'remove'] },
  clear: { brief: 'Clears the value a field holds, such as a search term.', keywords: ['erase', 'reset', 'empty', 'x'] },

  // ── status ── named by the tone (rules 1 and 3); `-solid` is the same job with more weight (rule 5)
  'status-info': { brief: 'Information: neutral news, with nothing wrong.', keywords: ['info', 'information', 'about', 'details', 'notice'] },
  'status-info-solid': { brief: 'Information, in the solid form that carries more weight.', keywords: ['info', 'information', 'about', 'details', 'notice'] },
  'status-success': { brief: 'Success: done, saved or valid.', keywords: ['done', 'complete', 'valid', 'ok', 'confirmed'] },
  'status-success-solid': { brief: 'Success, in the solid form that carries more weight.', keywords: ['done', 'complete', 'valid', 'ok', 'confirmed'] },
  'status-warning': { brief: 'Warning: something needs attention before it becomes a problem.', keywords: ['caution', 'attention', 'alert', 'risk'] },
  'status-warning-solid': { brief: 'Warning, in the solid form that carries more weight.', keywords: ['caution', 'attention', 'alert', 'risk'] },
  'status-danger': { brief: 'Danger: an error, a failure, or an action that cannot be undone.', keywords: ['error', 'invalid', 'failure', 'critical', 'alert'] },
  'status-danger-solid': { brief: 'Danger, in the solid form that carries more weight.', keywords: ['error', 'invalid', 'failure', 'critical', 'alert'] },

  // ── field and menu affordances ── an action glyph takes its verb (rule 7)
  show: { brief: 'Shows a value that is hidden, such as a password.', keywords: ['reveal', 'visible', 'view', 'unhide', 'eye'] },
  hide: { brief: 'Hides a value that is shown, such as a password.', keywords: ['conceal', 'invisible', 'mask', 'eye'] },
  'more-horizontal': { brief: 'More actions or items than fit, in a row; also the skipped pages in a pager.', keywords: ['overflow', 'ellipsis', 'options', 'actions'] },
  'more-vertical': { brief: 'More actions than fit, in a column: an overflow menu.', keywords: ['overflow', 'ellipsis', 'options', 'actions', 'kebab'] },
  home: { brief: 'The home page, or the start of the site or app.', keywords: ['start', 'main', 'dashboard', 'house'] },
  menu: { brief: 'Opens the main navigation.', keywords: ['hamburger', 'navigation', 'nav', 'drawer', 'sidebar'] },
  slash: { brief: 'Separates the steps of a breadcrumb trail, in its slash form.', keywords: ['separator', 'divider', 'breadcrumb', 'path'] },
  search: { brief: 'Search, or a field that searches.', keywords: ['find', 'magnifier', 'lookup', 'query'] },
  link: { brief: 'A link, or copies the link to an item.', keywords: ['url', 'hyperlink', 'chain', 'permalink'] },
  'external-link': { brief: 'Opens in a new tab, or on another site.', keywords: ['new tab', 'new window', 'outbound', 'launch', 'open'] },

  // ── media and content ── an enclosure is art, not name (rule 6)
  play: { brief: 'Plays media, or resumes it.', keywords: ['start', 'resume', 'video', 'audio'] },
  pause: { brief: 'Pauses media that is playing.', keywords: ['hold', 'stop', 'video', 'audio'] },
  image: { brief: 'An image: a picture, a photo or an upload of one.', keywords: ['picture', 'photo', 'media', 'gallery'] },

  // ── placeholder
  placeholder: { brief: 'Holds the place until an icon is chosen; swap it before the design ships.', keywords: ['default', 'unset', 'empty', 'fpo', 'swap'] },

  // ── field chrome
  'resize-grip': { brief: "The grip in a text area's bottom corner that resizes it.", keywords: ['resize', 'drag', 'corner', 'handle', 'textarea'] },

  // ── identity
  person: { brief: 'A person with no picture: a user, a profile or an account.', keywords: ['user', 'profile', 'account', 'avatar', 'member'] },
  organization: { brief: 'An organization with no logo: a company, a team or a workspace.', keywords: ['company', 'business', 'team', 'workspace', 'building'] },

  // ── additions (#5123 slice 2)
  edit: { brief: 'Edits the item it sits beside.', keywords: ['pencil', 'modify', 'change', 'write', 'rename'] },
  delete: { brief: 'Deletes the item it sits beside.', keywords: ['remove', 'trash', 'bin', 'discard', 'erase'] },
  copy: { brief: 'Copies to the clipboard, or duplicates an item.', keywords: ['duplicate', 'clipboard', 'clone'] },
  share: { brief: 'Shares an item with other people or apps.', keywords: ['send', 'social', 'network', 'distribute'] },
  download: { brief: 'Downloads a file to the device.', keywords: ['save', 'export', 'file', 'get'] },
  upload: { brief: 'Uploads a file from the device.', keywords: ['import', 'attach', 'file', 'send'] },
  filter: { brief: 'Filters a list or a table down to what matches.', keywords: ['funnel', 'refine', 'narrow', 'criteria'] },
  sort: { brief: 'Sorts a list or a column, in either direction.', keywords: ['order', 'arrange', 'reorder', 'ascending', 'descending'] },
  settings: { brief: 'Opens settings or preferences.', keywords: ['preferences', 'options', 'configure', 'gear', 'cog'] },
  help: { brief: 'Help, or an explanation of what it sits beside.', keywords: ['question', 'support', 'faq', 'guide'] },
  notification: { brief: 'Notifications: the updates and alerts sent to the user.', keywords: ['bell', 'alerts', 'reminder', 'updates'] },
  calendar: { brief: 'A date or a schedule, or opens a date picker.', keywords: ['date', 'schedule', 'event', 'day', 'month'] },
  favorite: { brief: 'Saves an item as a favorite, or marks one that is.', keywords: ['heart', 'like', 'love', 'save', 'wishlist'] },
  rating: { brief: 'A rating, or rates an item.', keywords: ['star', 'review', 'score', 'rank'] },
  cart: { brief: 'The shopping cart.', keywords: ['basket', 'checkout', 'buy', 'shop'] },
  bag: { brief: 'The shopping bag.', keywords: ['purchase', 'shop', 'tote', 'checkout'] },
  location: { brief: 'A place, an address or a point on a map.', keywords: ['map', 'pin', 'address', 'place', 'marker'] },
  mail: { brief: 'Email, or a message.', keywords: ['email', 'envelope', 'message', 'inbox', 'letter'] },
  'chevron-double-left': { brief: 'Goes to the start: the first page, or collapses a side panel.', keywords: ['first', 'beginning', 'collapse', 'rewind'] },
  'chevron-double-right': { brief: 'Goes to the end: the last page, or expands a side panel.', keywords: ['last', 'end', 'expand', 'fast forward'] },
  'drag-handle': { brief: 'The grip an item is dragged by, to move or reorder it.', keywords: ['drag', 'reorder', 'grip', 'move', 'grabber'] },
};

/**
 * THE OPTIONAL NAMES, each to the name it falls back to (Q-N5 A; `clear` per the research's rename table). A brand may
 * leave an optional name out: where it draws or maps the fallback, the optional name takes that art too. Every name not
 * here is required. AUTHORED (see the header).
 */
export const ICON_FALLBACKS: Readonly<Record<string, string>> = {
  clear: 'close',
  'status-info-solid': 'status-info',
  'status-success-solid': 'status-success',
  'status-warning-solid': 'status-warning',
  'status-danger-solid': 'status-danger',
};

/** The label of the keywords line on a glyph component's Figma description. Approved by the owner, 2026-12-08 (#5123 Q5 A). */
export const KEYWORDS_LABEL = 'Keywords:';

/**
 * THE FIGMA DESCRIPTION OF ONE `icon/<glyph>` COMPONENT (#5123 step 4; build plan S2, Q5's recommended form): the name's
 * brief, then its keywords on a labeled line, so a designer finds the glyph by a word its name does not hold. Not the
 * Icon def's summary repeated on every glyph. `undefined` for a name with no brief, a brand's own glyph, which keeps the
 * def's description.
 */
export const iconComponentDescription = (glyph: string): string | undefined => {
  const b = Object.prototype.hasOwnProperty.call(ICON_BRIEFS, glyph) ? ICON_BRIEFS[glyph] : undefined;
  return b && `${b.brief}\n${KEYWORDS_LABEL} ${b.keywords.join(', ')}`;
};

// ── the manifest ────────────────────────────────────────────────────────────────────────────────────────────────────

/** How a component part takes an icon: it DRAWS one fixed glyph, it is an icon SLOT that holds any icon (starting at
 *  `default`), or it NESTS a component whose icon slot it sets to one glyph. */
export type IconSlotKind = 'drawn' | 'slot' | 'nested';
export type IconSlotEntry = { component: string; part: string; kind: IconSlotKind; glyph?: string; default?: string; nests?: string; mirror?: Mirror; when?: Readonly<Record<string, readonly string[]>> };
export type IconManifestEntry = { brief: string; keywords: readonly string[]; required: boolean; fallback?: string; mirror: boolean; usedBy: string[] };
export type IconSlotManifest = { icons: Record<string, IconManifestEntry>; slots: Record<string, IconSlotEntry> };

const sorted = (xs: Iterable<string>): string[] => [...new Set(xs)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

/**
 * The manifest (owner decision 5): for each icon name its brief, keywords, whether it is required or which name it falls
 * back to, whether it mirrors in right-to-left text, and the components that use it; and for each component part that
 * takes an icon, how. Read from `defs`, so the caller passes the registry (the engine's `componentDefs`).
 *
 * An icon SLOT is a `slot` part that does not keep its content's own paint (one that does holds a provider logo, not an
 * icon). The Icon def's own `{name}` glyph is the set itself, and a glyph a component owns (`component-glyphs.ts`) is not
 * an icon, so neither is listed. A slot's `default` is its `swapDefault`, or `placeholder` where it names none.
 */
export const iconSlotManifest = (defs: readonly ComponentDef[]): IconSlotManifest => {
  const core = new Set<string>(ICON_NAMES);
  const slots: Record<string, IconSlotEntry> = {};
  const users = new Map<string, Set<string>>();
  const use = (g: string, id: string): void => { if (core.has(g)) users.set(g, (users.get(g) ?? new Set()).add(id)); };
  for (const def of [...defs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    if (def.id === 'icon') continue;
    for (const [part, p] of Object.entries<PartDef>(def.anatomy?.parts ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
      const base = { component: def.id, part, ...(p.mirror ? { mirror: p.mirror } : {}), ...(p.presentWhen ? { when: p.presentWhen } : {}) };
      const glyph = p.kind === 'vector' ? p.glyph : undefined;
      if (glyph !== undefined && !/^\{.+\}$/.test(glyph)) {
        const named = expandKey(glyph, drawnAxisValues(def.variants as Record<string, readonly string[]>, p.presentWhen));
        if (!named.every((g) => core.has(g))) continue;
        for (const g of named) use(g, def.id);
        slots[`${def.id}.${part}`] = { ...base, kind: 'drawn', glyph };
      } else if (p.kind === 'slot' && !p.fixedPaint) {
        const d = p.swapDefault ?? 'placeholder';
        use(d, def.id);
        slots[`${def.id}.${part}`] = { ...base, kind: 'slot', default: d };
      }
      for (const g of Object.values(p.overrides?.swaps ?? {})) {
        if (!core.has(g)) continue;
        use(g, def.id);
        slots[`${def.id}.${part}`] = { ...base, kind: 'nested', glyph: g, ...(p.kind === 'nest' && p.nests ? { nests: p.nests } : {}) };
      }
    }
  }
  const icons: Record<string, IconManifestEntry> = {};
  for (const name of sorted(core)) {
    const b = ICON_BRIEFS[name];
    if (!b) throw new Error(`icon-slots: '${name}' is in the icon set and has no brief in ICON_BRIEFS`);
    const fallback = ICON_FALLBACKS[name];
    icons[name] = { brief: b.brief, keywords: b.keywords, required: fallback === undefined, ...(fallback ? { fallback } : {}), mirror: RTL_MIRRORED_GLYPHS.has(name), usedBy: sorted(users.get(name) ?? []) };
  }
  return { icons, slots };
};
