/** The layer scan's result (`layer-scan.ts`), apart from the code that reads the file, so the panel can type it with no
 *  `figma` in sight (#5563). */
import type { FileFactsReport } from '@prism3/engine';
/** What holds a value: nothing, a variable or a style, as the facts report writes it. */
type Binding = FileFactsReport['usage']['paints'][number]['binding'];

export const MARKS = ['instance', 'hidden', 'locked', 'original', 'final'] as const;
export type Mark = (typeof MARKS)[number];
/** What a value is, and what a layer uses it for. A color's use is the kind of layer it paints, or `stroke`. */
export type ValueCategory = 'color' | 'paint' | 'space' | 'radius' | 'stroke-width' | 'text' | 'effect';
export type ValueUse = 'text' | 'icon' | 'button' | 'frame' | 'shape' | 'stroke' | 'gap' | 'wrap-gap' | 'padding' | 'corner' | 'type' | 'shadow' | 'blur';
export type TextValue = { family: string; style: string; size: number; lineHeight: string | null; letterSpacing: string | null };
export type EffectValue = { type: string; color: string | null; offsetX: number | null; offsetY: number | null; radius: number | null; spread: number | null; visible: boolean };
/** One layer's hold on a value: its index in `layers`, the fields that hold it, and for part of a text layer, which part. */
export type LayerRef = { layer: number; fields: string[]; at?: [number, number] };
export type ValueRow = {
  category: ValueCategory; use: ValueUse;
  /** A color as `#rrggbb` or `#rrggbbaa`, a length in px, a paint's type, a whole text setting, or the visible effects. */
  value: string | number | TextValue | EffectValue[];
  binding: Binding;
  /** How many layers hold it. A layer counts once however many of its fields do. */
  layers: number;
  refs: LayerRef[];
};
/** Where a layer is: its page, the modes in force on it (collection id to mode id), and its marks, in `MARKS` order. */
export type LayerPlace = { page: string; modes: Record<string, string>; marks: Mark[] };
export type LayerScan = {
  /** What was read: the whole file, the selection, the current page, or chosen ids; `ids` are the roots. */
  scope: { from: 'whole-file' | 'selection' | 'current-page' | 'ids'; ids: string[] };
  /** True when it was stopped before the end: everything below is what had been read by then. */
  partial: boolean;
  /** `layers` were read. `marks` counts the layers with each mark (a layer may have two), `open` those with none. */
  coverage: { pages: number; pagesRead: number; layers: number; open: number; marks: Record<Mark, number> };
  unreadable: string[];
  unreadPages: string[];
  places: LayerPlace[];
  layers: { id: string; place: number }[];
  /** Most layers first. */
  values: ValueRow[];
};
export type LayerScanProgress = { pages: number; page: number; layers: number };

/** One of Remap's matches, as the panel asks for it: the value, what held it, the role it becomes, and where. `was` is the
 *  variable or style it was on, null when it was typed in; `to` is a variable's id, or a style's for text and effects. */
export type RemapRef = { id: string; fields: string[]; at?: [number, number] };
export type RemapEdit = { category: Exclude<ValueCategory, 'paint'>; value: ValueRow['value']; was: string | null; to: string; refs: RemapRef[] };
/** Why a value stayed as it was. `detail` is a font's name, what would be lost, or what Figma said. */
export type RemapMiss = { why: 'font' | 'changed' | 'style' | 'loses' | 'gone' | 'refused'; detail: string | null; layers: number };
export type RemapResult = {
  /** The version saved first; null when there was nothing to write. */
  version: string | null;
  /** Layers that changed; layers a match named that did not change at all; and layers that changed in part. */
  changed: number; unchanged: number; partly: number;
  /** Layers a stopped run never reached. */
  notReached: number;
  stopped: boolean;
  /** Most layers first. A layer is counted once under each reason it has. */
  misses: RemapMiss[];
};
/** A run's result as the page shows it: `left` are the layers no match named and those a stopped run never reached. */
export type RemapShown = Omit<RemapResult, 'misses'> & { left: number; /** Matches kept in the file for the next frame. */ kept: number; misses: { what: string; detail: string; layers: number }[] };
/** One match kept in the file (`remap-saved.ts`): a value in one group of the list, what the brand had for it there, the role
 *  it was given, by name, and each thing that role was there (`roleGives`): what somebody agreed to. */
export type SavedMatch = { group: string; value: ValueRow['value']; answer: string; role: string; gave: string[] };
/** `runs`: the newest few, newest first, `at` in ISO 8601. `count`: every run that has saved. */
export type RemapSaved = { matches: SavedMatch[]; runs: { name: string; changed: number; at: string }[]; count: number };
