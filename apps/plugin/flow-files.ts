/**
 * THE FILES THE WRITE-FLOW TABLE STARTS ITS ROWS FROM (#6786). Each is made by the plugin's own writes, over an empty file.
 */
import { BRAND, type Msg, type Row } from './flow-table';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Answer = (m: Msg, type: string) => Promise<Msg>;

/** Set up, Theme written, Tag, Divider, Link and Badge built, then Density changed: Tag, Divider and Link are due. */
export const FOUR = async (a: Answer): Promise<void> => {
  await a({ type: 'file-setup' }, 'file-setup-result');
  await a({ type: 'apply-theme', input: BRAND }, 'apply-result');
  for (const def of ['tag', 'divider', 'link', 'badge']) await a({ type: 'build-components', def }, 'component-result');
  await a({ type: 'apply-theme', input: { ...BRAND, density: 'compact' } }, 'apply-result');
};

export const setNamed = (r: Row, name: string): any => {
  const walk = (x: any): any => (x.type === 'COMPONENT_SET' && x.name === name ? x : (x.children ?? []).map(walk).find(Boolean));
  return r.pages.map(walk).find(Boolean);
};

/** A person's hand edit on one Tag variant, and whether it is still there. */
export const dim = (r: Row): (() => boolean) => {
  setNamed(r, 'tag').children[0].children[0].opacity = 0.5;
  return () => setNamed(r, 'tag').children[0].children[0].opacity === 0.5;
};

/** Set up, Theme written, Tag built: nothing is due. */
export const QUIET = async (a: Answer): Promise<void> => {
  await a({ type: 'file-setup' }, 'file-setup-result');
  await a({ type: 'apply-theme', input: BRAND }, 'apply-result');
  await a({ type: 'build-components', def: 'tag' }, 'component-result');
};
