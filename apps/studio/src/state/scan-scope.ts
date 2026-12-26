/**
 * THE SCOPE CONTROL, WITH NO DOM (#5563, owner decisions 2026-12-23): what a scan will read, said before it reads. The
 * screen is `shell/scan-scope.ts`; what it says and which choice stands are decided here, so a Node test holds them
 * (`test-scan-scope.ts`).
 *
 *   · Selection stands whenever something is selected, and This page when nothing is. The control says so both ways: the
 *     Selection row gives the reason it is off, and the button names what it reads.
 *   · This page and Whole file stand once somebody picks them, until they pick again. Whole file never stands by itself.
 *
 * Every word is a DRAFT for the owner (#5563).
 */
import type { ScanScope } from '../../../plugin/src/scan-scope';
export type { ScanScope };

export const SCOPES = ['selection', 'page', 'file'] as const;
export type Scope = (typeof SCOPES)[number];
/** What each choice asks the host to read. */
export const SCOPE_READS = { selection: { from: 'selection' }, page: { from: 'current-page' }, file: { from: 'whole-file' } } as const;
export type ScopeRead = (typeof SCOPE_READS)[Scope];

/** The choice that stands: the one somebody picked, else the selection, or this page when nothing is selected. */
export const scopeOf = (picked: Scope | null, now: ScanScope | null): Scope =>
  picked === 'page' || picked === 'file' ? picked : now && !now.selection.count ? 'page' : 'selection';

/** Whether there is anything to scan (Q-FR2 A), or null before the host has said. Another page's layers aren't loaded, so a file
 *  with more than one page may hold some. */
export const canScan = (now: ScanScope | null): boolean | null => now && (now.frameCount > 0 || now.selection.count > 0 || now.pages > 1);

const plural = (n: number, one: string, many: string): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** DRAFT (#5563): every word the control shows. */
export const SCOPE_COPY = {
  legend: 'What to read',
  name: { selection: 'Selection', page: 'This page', file: 'Whole file' },
  scan: { selection: 'Scan selection', page: 'Scan this page', file: 'Scan whole file' },
  nothing: 'Nothing is selected. Select a frame on the canvas, or pick one here.',
  nothingNoFrames: 'Nothing is selected. Select a layer on the canvas.',
  unchanged: 'Nothing in the file changes during a scan.',
  frames: 'Frames on this page',
  framesHint: 'Picking one selects it on the canvas',
  /** #6212, DRAFT: over the frames while Prism3 writes to the file, when the host refuses a pick (`selectFrame`). */
  framesHeld: 'Prism3 is writing to this file. Pick a frame once it’s done.',
  framesMore: (n: number): string => `${n.toLocaleString('en-US')} more on this page. Select one on the canvas.`,
  stop: 'Stop',
  stopping: 'Stopping',
} as const;

/** What a choice is called once it is being read: the frame or page's own name, or the choice's. DRAFT. */
export const scopeName = (s: Scope, now: ScanScope | null): string => {
  if (!now || s === 'file') return SCOPE_COPY.name[s];
  if (s === 'page') return now.page;
  const { count, first } = now.selection;
  return !count || first === null ? SCOPE_COPY.name[s] : count === 1 ? first : `${first} and ${(count - 1).toLocaleString('en-US')} more`;
};

/** The line under a choice's name: what it would read now. DRAFT. */
export const scopeDetail = (s: Scope, now: ScanScope): string => {
  if (s === 'file') return `${plural(now.pages, 'page', 'pages')}, read one at a time. It can be stopped.`;
  if (s === 'page') return `${now.page} · ${plural(now.frameCount, 'top-level frame', 'top-level frames')}`;
  const { count, frames, first } = now.selection;
  if (!count) return now.frameCount ? SCOPE_COPY.nothing : SCOPE_COPY.nothingNoFrames;
  const what = frames ? plural(count, 'frame', 'frames') : plural(count, 'layer', 'layers');
  return count === 1 ? `${first} · ${what}` : `${first} and ${(count - 1).toLocaleString('en-US')} more · ${what}`;
};
