/**
 * WHAT A VALUE CAN BE MATCHED TO (#5563): the open brand's own roles in this file, as the plain data the matcher reads
 * (`packages/engine/remap-match.ts`). A read of names and values; it writes nothing.
 *
 *   · Variables: the ones under the brand's root, its steps as well as its roles, so a role's alias can be followed to a value.
 *   · Styles: the ones with a name the brand's theme writes (`ownStyleNames`). A file being remapped holds the designer's old
 *     text styles too, local ones like these, and offering one of those would match a value to what it is on already.
 */
import { effectOf, letterSpacingOf, lineHeightOf, boundIn, rootOf } from '@prism3/engine/figma';
import type { EffectSetting, MatchTargets, TargetCollection, TargetVariable, Theme } from '@prism3/engine';
import { ownStyleNames } from './own-bindings';

type Bound = { boundVariables?: unknown };
type TextStyleLike = Bound & { id: string; name: string; fontName: { family: string; style: string }; fontSize: number; lineHeight: unknown; letterSpacing: unknown };
type EffectStyleLike = { id: string; name: string; effects: readonly (Bound & Record<string, unknown>)[] };
export type TargetsHost = {
  variables: { getLocalVariablesAsync(): Promise<readonly TargetVariable[]>; getLocalVariableCollectionsAsync(): Promise<readonly TargetCollection[]> };
  getLocalTextStylesAsync(): Promise<readonly TextStyleLike[]>;
  getLocalEffectStylesAsync(): Promise<readonly EffectStyleLike[]>;
};

const alias = (id: string | null): { type: 'VARIABLE_ALIAS'; id: string } | null => (id ? { type: 'VARIABLE_ALIAS', id } : null);

export const matchTargets = async (host: TargetsHost, theme: Theme): Promise<MatchTargets> => {
  const [all, collections, text, effects] = await Promise.all([
    host.variables.getLocalVariablesAsync(), host.variables.getLocalVariableCollectionsAsync(), host.getLocalTextStylesAsync(), host.getLocalEffectStylesAsync(),
  ]);
  const styles = ownStyleNames(theme);
  const textStyles = text.filter((s) => styles.has(s.name));
  const effectStyles = effects.filter((s) => styles.has(s.name));
  return {
    root: theme.root,
    variables: all.filter((v) => rootOf(v.name) === theme.root).map((v) => ({ id: v.id, name: v.name, resolvedType: v.resolvedType, variableCollectionId: v.variableCollectionId, scopes: [...v.scopes], valuesByMode: { ...v.valuesByMode } })),
    collections: collections.map((c) => ({ id: c.id, defaultModeId: c.defaultModeId, modes: c.modes.map((m) => ({ modeId: m.modeId, name: m.name })) })),
    textStyles: textStyles.map((s) => ({
      id: s.id, name: s.name, family: alias(boundIn(s.boundVariables, 'fontFamily')) ?? s.fontName.family, style: alias(boundIn(s.boundVariables, 'fontStyle')) ?? s.fontName.style,
      size: alias(boundIn(s.boundVariables, 'fontSize')) ?? s.fontSize, lineHeight: lineHeightOf(s.lineHeight as Parameters<typeof lineHeightOf>[0]), letterSpacing: letterSpacingOf(s.letterSpacing as Parameters<typeof letterSpacingOf>[0]),
    })),
    effectStyles: effectStyles.map((s) => ({
      id: s.id, name: s.name,
      effects: s.effects.map((e) => { const o = effectOf(e as Parameters<typeof effectOf>[0]) as EffectSetting; return { type: o.type, color: alias(boundIn(e.boundVariables, 'color')) ?? o.color, offsetX: o.offsetX, offsetY: o.offsetY, radius: alias(boundIn(e.boundVariables, 'radius')) ?? o.radius, spread: o.spread }; }),
    })),
  };
};
