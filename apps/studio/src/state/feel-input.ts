/**
 * The Motion page's Feel (#5484, Q-MO2 A): one choice that writes a named set of the engine's (`MOTION_FEELS`), and the mix a
 * brand had before it, kept one press away.
 *
 * THE ENGINE OWNS THE SETS. What a feel writes, what it leaves alone (a preset the brand set, the tempo, the curves, the tracks)
 * and which one a brand matches are `withFeel` and `feelOf`; nothing here names a curve.
 *
 * A MIX OF THE BRAND'S OWN reads as Custom. Leaving it for a named feel keeps it here, for the session and for this load of the
 * brand: another brand loaded, or a reset, is another provenance and has no mix kept. Taking Custom again puts back exactly what
 * a feel writes, the four roles and `move`, and nothing edited since.
 */
import { feelOf, feelOwnsMove, withFeel, type BrandInput } from '@prism3/engine';
import { brandState, provenance, setPath } from './store';

type Motion = NonNullable<BrandInput['motionPersonality']>;
type Mix = { readonly easingRoles: Motion['easingRoles']; readonly move: NonNullable<Motion['presets']>[string] };
const kept = new WeakMap<object, Mix>();

const motion = (): Motion | undefined => (brandState as BrandInput).motionPersonality;
const write = (v: Motion | undefined): void => setPath(brandState, 'motionPersonality', v);

/** The brand's feel now: a named set, or `custom`. */
export const feelNow = (): string => feelOf(motion()) ?? 'custom';
/** Whether Custom is offered: the brand has a mix now, or had one before a feel. */
export const hasMix = (): boolean => feelNow() === 'custom' || kept.has(provenance);

/** Take a named feel, keeping the brand's mix, or `custom`, putting that mix back. */
export const setFeel = (feel: string): void => {
  const p = motion();
  if (feel !== 'custom') {
    if (feelOf(p) === null) kept.set(provenance, structuredClone({ easingRoles: p?.easingRoles, move: feelOwnsMove(p) ? p?.presets?.move : undefined }));
    write(withFeel(p, feel));
    return;
  }
  const mix = kept.get(provenance);
  if (!mix) return;
  const out: Motion = { ...p };
  if (mix.easingRoles) out.easingRoles = structuredClone(mix.easingRoles); else delete out.easingRoles;
  if (feelOwnsMove(p)) {
    const { move: _now, ...rest } = p?.presets ?? {};
    const presets = mix.move ? { ...rest, move: structuredClone(mix.move) } : rest;
    if (Object.keys(presets).length) out.presets = presets; else delete out.presets;
  }
  write(Object.keys(out).length ? out : undefined);
};

/** How many motion values of its own the brand has that no feel and no speed writes: presets, presets on phones, curves and
 *  track settings. */
export const ownMotionValues = (): number => {
  const p = motion();
  const presets = Object.keys(p?.presets ?? {}).filter((n) => n !== 'move' || !feelOwnsMove(p)).length;
  const tracks = Object.values(p?.patterns ?? {}).reduce((n, t) => n + Object.keys(t).length, 0);
  return presets + Object.keys(p?.phonePresets ?? {}).length + Object.keys(p?.curves ?? {}).length + tracks;
};
/** Whether preset `name` is the brand's own to mark and reset. A `move` on Lively's spring is the feel's while Lively is on; in a
 *  mix no feel wrote, it is a value of the brand's like any other. */
export const presetIsOwn = (name: string): boolean => {
  const p = motion();
  return p?.presets?.[name] !== undefined && (name !== 'move' || !feelOwnsMove(p) || feelNow() === 'custom');
};
