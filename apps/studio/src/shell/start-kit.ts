/** Start's two small builders, shared by its sources (`start-area.ts`) and its review (`start-review-view.ts`). */
import { h, hook } from './dom';

export const btn = (role: string, label: string, cls: 'p3-btn' | 'p3-btn p3-btn-primary' | 'p3-btn p3-btn-ghost' = 'p3-btn'): HTMLButtonElement => {
  const b = hook(h('button', cls, label), role);
  b.type = 'button';
  return b;
};

export const row = (cls: `p3-${string}`, kids: (Node | null)[]): HTMLElement => {
  const r = h('div', cls as `p3-${string}`);
  r.append(...kids.filter((k): k is Node => !!k));
  return r;
};
