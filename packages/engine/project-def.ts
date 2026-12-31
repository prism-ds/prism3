/**
 * Prism3 engine — ONE DEF'S SHIPPED FIELDS, as data (#1701). The `components.ai.json` entry, and the `def` of every
 * entry in the component-defs export (#3425). Its own module, free of I/O and of the def registry, so a surface that
 * bundles the engine (the Studio's Export component specs) can import it; `emit-component-docs.ts` re-exports it.
 */
import type { ComponentDef } from './component-schema';
import { axisKindOf, joinContentModel } from './component-schema';
import { DISPOSITION_NAMES } from './code-only-register';
import { rtlSetName } from './rtl-components';

/** Drop `undefined` keys so an absent optional field is absent, not `null`. */
const compact = <T extends Record<string, unknown>>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

// #6741: DRAFT wording. The same for every component that has a right-to-left set.
const RTL_NOTE = 'A brand that lists this component in rtlComponents, or one that holds it, gets this right-to-left set in its design file, beside the component\'s own. Code has no separate right-to-left component: use this one, with dir="rtl".';

/** One def's machine-readable entry: the shipped fields only. Field names mirror `ComponentDef`. */
export const projectDef = (def: ComponentDef) =>
  compact({
    id: def.id,
    name: def.name,
    aliases: def.aliases ?? [],
    category: def.category,
    status: def.status,
    summary: def.summary,
    description: def.description,
    inherits: def.inherits,
    // #6741: from `RTL_CHOICES`, so a component that joins the list gets it with no edit to its definition.
    rightToLeft: rtlSetName(def.id) ? { figmaSet: rtlSetName(def.id)!, note: RTL_NOTE } : undefined,
    props: def.props.map((p) => compact({
      name: p.name,
      type: p.type,
      default: p.default,
      required: p.required ?? false,
      values: p.values,
      anyOf: p.anyOf,
      minItems: p.minItems,
      maxItems: p.maxItems,
      requiredOneOf: p.requiredOneOf,
      deprecated: p.deprecated,
      description: p.description,
    })),
    states: [...def.states],
    variants: Object.fromEntries(Object.entries(def.variants).map(([axis, values]) => [axis, {
      values: [...(values ?? [])],
      kind: axisKindOf(def, axis),
    }])),
    accessibility: compact({ ...def.accessibility, wcag: def.accessibility.wcag ? [...def.accessibility.wcag] : undefined }),
    content: def.content ? compact({ ...def.content }) : undefined,
    // #822 (shape C): what each content-bearing prop holds, its authored kind, budget and overflow joined with the
    // facts the def already states (required, accepted items and their count, the text part). Absent with no model.
    contentModel: joinContentModel(def),
    docs: compact({ usage: def.docs.usage, do: def.docs.do ?? [], dont: def.docs.dont ?? [], implementation: def.docs.implementation ?? [], contentGuidelines: def.docs.contentGuidelines }),
    ai: compact({ ...def.ai, commonPartners: def.ai.commonPartners ?? [], triggerKeywords: def.ai.triggerKeywords ?? [] }),
    // #2857 phase 2: `patterns`, the motion patterns a def plays, by name, beside the prose generated from them.
    motion: def.motion ? compact({ ...def.motion, patterns: def.motion.patterns ? [...def.motion.patterns] : undefined }) : undefined,
    composition: compact({
      composesWith: def.composition?.composesWith ?? [],
      alternativeTo: def.composition?.alternativeTo ?? [],
      supersedes: def.composition?.supersedes ?? [],
      supersededBy: def.composition?.supersededBy ?? [],
      planned: def.composition?.planned ?? [],
      replacesPatterns: def.composition?.replacesPatterns ?? [],
    }),
    // #3441: what the design file does not fully carry, as data — each `anatomy.codeOnly` entry's class and
    // disposition, in the def's order. The prose stays maintainer-only (#1623), so it is not here.
    syncBoundary: (def.anatomy?.codeOnly ?? []).map((e) => ({ class: e.class, disposition: DISPOSITION_NAMES[e.disposition] })),
  });
