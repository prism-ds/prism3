/** The plain data `component-facts.ts` reads off the canvas and `component-read.ts` turns into spec data (#4365): the one thing
 *  both threads share, so it names nothing from Figma. */

/** A paint as it is held: a variable, a raw color, a gradient's stops, or another kind of paint by Figma's name for it. */
export type FactPaint =
  /** `opacity`: the paint's whole opacity, below 1, where it isn't the one the variable's color has. */
  | { var: string; opacity?: number }
  | { raw: string }
  /** `turn`: which way it runs, in words where it is square to the layer, else Figma's own transform. `opacity`: the whole paint's. */
  | { gradient: string; stops: (({ var: string } | { raw: string }) & { at: number })[]; turn?: string; opacity?: number }
  | { other: string };
/** A shadow or a blur as it is held, and the variable each of its fields is bound to, if any. */
export type FactEffect = { text: string; bound?: Record<string, string> };
export type FactMain = { component: string; set?: string; remote: boolean; variant: Record<string, string> };
export interface FactNode {
  name: string;
  /** Its place among siblings of one name, from 2: the second `Frame 1` is not the first. */
  n?: number;
  type: string;
  hidden?: true;
  /** Property references: what the layer follows (`visible`, `characters`, `mainComponent`, `slotContentId`) → the key. */
  refs?: Record<string, string>;
  /** Bound numbers: Figma's key → the variable's id. */
  bound?: Record<string, string>;
  /** Numbers as held, bound or not. An unbound zero is not listed; a width or height only where it is fixed. */
  px?: Record<string, number>;
  text?: string; effect?: string; fillStyle?: string; strokeStyle?: string;
  /** Type set on the layer itself, where it has no text style. */
  font?: string;
  effects?: FactEffect[];
  /** A stroke's dashes, in px. */
  dash?: string;
  fills?: FactPaint[]; strokes?: FactPaint[];
  /** On an instance: the color this component sets inside it, and every other field it sets on layers inside, by layer, as Figma names
   *  them. One held to a variable says so: `icon: width variable, name`. */
  inner?: FactPaint[]; inside?: string[];
  /** #3038: the color set here on the words inside a nested component. */
  words?: FactPaint[];
  main?: FactMain; exposed?: true;
  /** What the host would not say, each with the field. */
  unread?: string[];
  kids?: FactNode[];
}
export interface FactProperty { name: string; type: string; default?: string | boolean; options?: string[]; preferred?: number; unread?: true }
export interface FactNamed { name: string; collection?: string; remote?: true }
export interface ComponentFacts {
  v: 1;
  id: string; name: string; kind: 'set' | 'component'; key?: string;
  /** From a library: a read-only copy of a component that lives in another file. */
  remote: boolean;
  /** Whether every variant could be reached. False: one variant, or a library's set, whose list Figma may cut short. */
  whole: boolean;
  /** What was selected, when it was not the component itself. */
  from?: 'instance' | 'variant' | 'layer';
  description?: string;
  properties: FactProperty[];
  members: { id: string; name: string; root: FactNode }[];
  /** Names by id. `null`: the file has the id and Figma gives nothing for it. */
  vars: Record<string, FactNamed | null>;
  styles: Record<string, FactNamed | null>;
  problems: string[];
}

/** `A=x, B=y` → its values by axis. A segment with no `=` is no coordinate. */
export const coordinate = (name: string): Record<string, string> => Object.fromEntries(name.split(', ').flatMap((s) => {
  const i = s.indexOf('=');
  return i > 0 ? [[s.slice(0, i), s.slice(i + 1)]] : [];
}));
