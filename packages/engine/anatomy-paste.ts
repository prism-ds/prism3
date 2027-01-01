/**
 * Prism3 engine — ANATOMY → PASTE (the CLI and MCP paste shell, split out of `anatomy-figma.ts` by #5000).
 *
 * `anatomy-figma.ts` builds the PLAN; this module turns a plan into plugin JS for `figma_execute`: the single-member
 * payload (`planToPluginJs`), the one-shot set payload (`planSetToPluginJs`) and the chunked set payloads
 * (`planSetChunks`), with the payload templates they share. The plan is what gets gated; the paste is just transport.
 *
 * THE PLUGIN NEVER IMPORTS THIS, and that is why it is its own module. The plugin's own executor
 * (`apps/plugin/src/write-components.ts`) builds from the same plans with live Plugin API calls, so none of these
 * templates is code the plugin runs. Kept in `anatomy-figma.ts`, the release bundle carried them anyway: a template
 * that interpolates a function call is not provably pure, so tree-shaking kept it even with no reader (#4995 measured
 * 54 KB of `release/main.js`). In a module nothing in `apps/plugin/src` or `apps/studio/src` imports, the bundler never
 * reaches the text at all, and a template added here later is covered without an annotation.
 *
 * The surfaces' paste callers (`apps/plugin/mcp-paste.ts`) reach it through the `@prism3/engine/paste` entry, which
 * `lint-engine-facade.ts` refuses to a bundled root (`PASTE ONLY`), and `apps/plugin/lint-release-bundle.ts` asserts
 * no template's text reaches a plugin build (`PASTE IN BUNDLE`).
 *
 * PURE, like the plan builder: strings in, strings out, no disk and no Figma I/O.
 */
import type { AnatomyPlan, FigmaNodePlan, FigmaPropertyPlan, ScriptModeRef } from './anatomy-figma';
import {
  AMBIGUOUS_COMPONENT, ICON_PLACEHOLDER, NEST_TARGET_SLOT, SWAP_NO_PROPERTY, SWAP_PLACEHOLDER, SWAP_TARGET_SLOT,
  applyInnerOverridesSrc, applyNestItemPrefersSrc, applyNestOverridesSrc, must, nestMissAdvice, nestVariantMatchSrc, nestVariantMissAdviceSrc,
  planComponentName, planPaintVars, planPartNames, planSetLayout, resolveNestMemberSrc, keepsMainsLockSrc, nestsALock, scriptModeMiss, swapMissAdvice,
  TRANSPARENT_EDGE,
} from './anatomy-figma';

/**
 * The SHELL: plan → plugin JS for `figma_execute`. Mirrors `materialise-to-figma.ts` — the
 * generated code resolves variable NAMES to live variables, so the same plan works in any file
 * that has had the token passes run against it.
 *
 * Deliberately builds ONE component, not forty (docs/28 §6): the spike's deliverable is the
 * validated schema and the projection rules, not the Figma asset.
 *
 * NO ASYNC IIFE — the body emits top-level `await` instead. `figma_execute` neither awaits nor
 * unwraps a returned Promise, so a `(async()=>{...})()` wrapper handed the caller
 * `success: true, result: undefined` ("Code returned undefined") while the component built fine.
 * That matters more here than in the token tier: `misses[]` is this payload's ONLY failure channel.
 * A variable or text style that doesn't resolve is recorded and the build continues, so a component
 * with nothing bound still looks like a success — and a discarded return value is the difference
 * between a verified paste and a frame that merely exists. Found by pasting this for real (#111).
 *
 * `misses[]` HAS A BLIND SPOT, and the two fixes below both live in it (#500, corrected): it fills
 * only when a NAME fails to resolve, so a setter that resolves its variable and then silently
 * discards the write is invisible to it. A Figma setter that accepts a call is not a Figma setter
 * that honored it. Hence:
 *
 *  - `unlockAspectRatio()` before binding. A proportion-locked node cannot hold two
 *    independent dimension bindings — the second `setBoundVariable` EVICTS the first, last-write-
 *    wins, with no throw and nothing in `misses`. It bites FRAME, COMPONENT and INSTANCE alike;
 *    `createFrame()` happens to default to unlocked, but an instance inherits the lock from its main
 *    component, and `placeholder` ships locked. Every slot binds `width` AND `height`, so this
 *    is not a corner case — it is every slot in every plan. (Was `constrainProportions=false`, which
 *    Figma's typings mark `@deprecated` in favour of this — #682. The payload calls it unconditionally:
 *    the old form needed an `in` guard because `constrainProportions` is on `LayoutMixin`, absent from
 *    some node types, while `unlockAspectRatio` is on `AspectRatioLockMixin`, which FrameNode, TextNode,
 *    InstanceNode and ComponentNode all carry.)
 *  - NO `resize()` after binding. `resize()` CLEARS every dimension binding on all three node types.
 *    Binding then resizing loses the binding; resizing then binding is fine. (`appendChild` into
 *    auto-layout and setting `layoutSizing*` are both safe — measured, not assumed.)
 */
export const planToPluginJs = (plan: AnatomyPlan): string => stripPayloadComments(`const PLAN=${JSON.stringify(plan.root)};
${payloadPreambleFor(true)}
${payloadBuildFor([plan.root])}
const root=await build(PLAN);
figma.currentPage.appendChild(root);
const comp=figma.createComponentFromNode(root);
__exposeNow(${JSON.stringify(planComponentName(plan))});
__slotsNow(comp,${JSON.stringify(planComponentName(plan))});
comp.name=${JSON.stringify(planComponentName(plan))};
// The NODE ID, not the name. Two runs of the same plan produce two identically-named components, so
// a caller verifying by name reads whichever one document order hands it — which is how #482's stale
// paste masqueraded as a failure of this one (#503). The id is the only unambiguous handle.
return {component:comp.name,id:comp.id,parts:${JSON.stringify(planPartNames(plan.root).length)},misses,codeOnly:${JSON.stringify(plan.codeOnly.length)},paints:${JSON.stringify(planPaintVars(plan.root).length)}};
`);

/**
 * STRIP the comments on the way OUT. Every payload in this file is emitted through here.
 *
 * The comments are 44% of the emitted bytes — 11,047 of a 25.9KB chunk shell, and the shell is
 * duplicated into every chunk, so the full 756-variant button paid for those 11KB 189 times. They are
 * the reason the chunk count is what it is, and they are the one part of a payload that no Figma API
 * ever reads. Stripping them roughly HALVES the chunk count for the full set. They stay in the source,
 * which is where the measurements they record belong; the emitted copy is transport.
 *
 * The tradeoff, stated because it is real: a payload read in the Figma console is now bare JS, so
 * anyone debugging a paste in isolation has to come back to this file for the why. That is the right
 * direction — the source is the record — but it is a loss, not a free win.
 *
 * FULL-LINE `//` ONLY, and deliberately so. A general comment stripper has to lex JavaScript to know
 * whether a `//` sits inside a string, a template literal or a regex, and getting that wrong corrupts
 * the payload in a way that surfaces only at paste time. A line whose FIRST non-space characters are
 * `//` cannot be inside any of those (a multi-line template literal would let one through, and this
 * file emits none — asserted by the gate, so a future one fails here rather than silently). The two
 * `/* *\/` blocks and the one trailing `//` left behind are ~200 bytes between them and are not worth
 * a lexer.
 *
 * Blank lines go too: the comments are what the blank lines separated, so leaving them behind emits
 * the blank paragraph breaks of prose that is no longer there.
 *
 * LEADING INDENTATION goes too (#2428 meeting #2661: about 1 KB of every chunk's shell, which had grown to within
 * 76 B of #1798's unit ceiling). Safe on the same ground as the comment pass: indentation is significant only inside
 * a literal that spans lines, a multi-line template literal or a string continued by a trailing backslash, and the
 * gate asserts the payload has neither.
 *
 * EXPORTED for the gate, and for a reason worth recording: gating it through its OUTPUT is not enough.
 * A greedier stripper — `!l.includes('//')`, which reads like a *better* comment stripper — deletes
 * `if(!id)continue; // ...`, a real guard, and every one of the 1,684 assertions stayed green. The
 * payload still parsed, carried no comments, and had no backtick. Output sampling cannot see a line
 * that is simply gone, so the pass is tested against crafted input where the answer is known.
 */
export const stripPayloadComments = (js: string): string =>
  js
    .split('\n')
    .filter((l) => l.trim() !== '' && !l.trimStart().startsWith('//'))
    .map((l) => l.trimStart())
    .join('\n') + '\n';

/**
 * The payload HEAD, shared verbatim by the single-component and the SET path: four name→object
 * resolvers, one per Figma namespace, plus `misses[]`.
 *
 * Shared rather than copied because the single-component payload is the one carrying thirteen gate
 * assertions, so a second copy is exactly where a divergence would rot unnoticed — the SET path would
 * pass every offline check while pasting subtly different JS. One string, one set of gates.
 */
const PAYLOAD_PREAMBLE = `const vars=await figma.variables.getLocalVariablesAsync();
// KEYED BY TAIL, NOT BY NAME (#1097). A plan's bound names are root-relative (see \`figmaVarName\`), and
// every variable in the file is \`<root>/<tail>\`, so the map has to meet the plan in tail space. The split
// is POSITIONAL — it drops the first segment whatever that brand called it — because a reader that spelled
// a root would work for the brand it was written against and silently bind nothing for a client's own
// namespace, which is Prism2's \`pds/\` bug arriving in a new decade. \`figma-names.ts\`'s \`tailOf\` is the
// same three lines; it cannot be imported into a generated payload string, so this is a second spelling
// by necessity rather than by choice.
//
// A tail COLLISION means the file holds two brands' variables under one tail (a shared library plus a
// local set), and it is reported rather than resolved: last-write-wins would bind the wrong brand's
// variable, which paints and looks right.
const seenTail=new Map();
const byName=new Map();
for(const v of vars){const t=v.name.split('/').slice(1).join('/');if(!t)continue;if(seenTail.has(t))seenTail.get(t).push(v.name);else seenTail.set(t,[v.name]);byName.set(t,v);}
const styles=await figma.getLocalTextStylesAsync();
const styleByName=new Map(styles.map(s=>[s.name,s]));
const effects=await figma.getLocalEffectStylesAsync();
const effectByName=new Map(effects.map(s=>[s.name,s]));
// Swap targets are resolved by NAME across the whole file, not just the current page — the FPO icon
// lives wherever the file's author put it, and \`currentPage.findAll\` would miss it silently.
await figma.loadAllPagesAsync();
const comps=figma.root.findAllWithCriteria({types:['COMPONENT']});
const compByName=new Map(comps.map(c=>[c.name,c]));
// THE NEST AND SWAP TARGETS' LOOKUP (#1796): a name held by ONE plain component maps to it, a name held by more maps to
// 0. \`compByName\` keeps the last of several, which is document order picking, so the targets read \`one\`, and a 0 is
// reported as \`AMB\` (the shared \`AMBIGUOUS_COMPONENT\`, baked once). Written for bytes: it ships in every chunk's
// shell (#1798).
const one=new Map();for(const c of comps)one.set(c.name,one.has(c.name)?0:c);
const AMB=${JSON.stringify(AMBIGUOUS_COMPONENT)};
// A SECOND criteria call, sets only (#681). Two calls rather than one widened call for the reason the
// executor's port states: the COMPONENT map is instantiated from and a ComponentSetNode has no
// createInstance, so one map per node type keeps each read honest about what it holds.
// A LIST, not a name->set map (#1781): a map keeps one set per name and drops the rest, and two sets under
// the exact name a def targets is an ambiguity to REPORT. \`resolveNestMember\` filters it by exact name.
const compSets=figma.root.findAllWithCriteria({types:['COMPONENT_SET']});
// The two shared miss helpers, shipped as SOURCE rather than as baked strings: both take runtime
// arguments (the coordinate, the member list) that only exist in the live file. One definition, in
// anatomy-figma.ts, called by both executors — which is what stops the wording drifting.
const nestVariantMatch=${nestVariantMatchSrc()};
const nestVariantMissAdvice=${nestVariantMissAdviceSrc()};
// WHICH member a nest instantiates, decided ONCE for both executors (#1781): out of the named set's own
// children, never re-looked-up by member name across the file, and never from a set whose name only
// contains or prefixes the target. Shipped as source for the same reason as the two helpers above.
const resolveNestMember=${resolveNestMemberSrc()};
// THE SWAP MISS, FOUR WAYS (#1288) — the same table the plugin's two \`INSTANCE_SWAP\` consumers report
// through, reaching this payload by the OTHER of the two mechanisms in this preamble. The helpers above
// ship their SOURCE because they take runtime arguments; these four sentences take only the target, so
// they are baked as pre-computed strings and the target arrives as \`SWAP_TARGET_SLOT\`, substituted below.
// Same split \`nestMissAdvice\` uses one branch down, and for the same reason.
//
// ONE SPELLING FOR TWO CONSUMERS, which is why this is a preamble helper rather than an inline ternary like
// the nest path's. \`build\`'s INSTANCE_SWAP branch and \`PAYLOAD_DECLARE_PROPS\`'s property loop both diagnose
// the same lookup failure, and a second copy of the selection is a second place for it to rot.
//
// \`figma.root.findAll\` AT PASTE TIME, on the failure path only. #1288 was filed believing the paste path
// could not do this — that it "composes its advice at EMIT time and has no root.findAll". Emit time fixes
// only WHICH strings ship; the payload runs in the file, so the search is available here exactly as it is
// in the plugin. Failure path only for the reason the nest path states: a cold build already runs thousands
// of subtree searches and the happy path must not pay for a diagnosis it never prints.
/*<SWAP_ADVICE*/const swapAdvice=(name)=>{const other=figma.root.findAll(x=>x.name===name)[0];return (one.get(name)===0?AMB:!other?${JSON.stringify(swapMissAdvice('ABSENT'))}:other.type==='COMPONENT_SET'?${JSON.stringify(swapMissAdvice('COMPONENT_SET'))}:other.type==='INSTANCE'?${JSON.stringify(swapMissAdvice('INSTANCE'))}:${JSON.stringify(swapMissAdvice('OTHER'))}).split(${JSON.stringify(SWAP_TARGET_SLOT)}).join(name);};/*SWAP_ADVICE>*/
const misses=[];
// A refusal's class, one word, as the plugin executor's \`errorClass\` reads it, so a refused font is one line on both paths (#4417).
const __cls=(e)=>{const n=e&&typeof e==='object'?e.name:0;return typeof n==='string'&&/^[A-Za-z][A-Za-z0-9]*$/.test(n)?n:'Error';};
for(const [t,names] of seenTail) if(names.length>1) misses.push('AMBIGUOUS variable tail '+t+' — the file carries it under '+names.length+' brand roots ('+names.join(', ')+'), so a plan binding it cannot say which; remove or relink one of the sets');`;

/**
 * The recursive node builder, also shared. Every hard-won detail lives in here — the unlock before
 * binding, the four API shapes, and the two read-backs — which is the other half of why this is one
 * string: those are the lines a divergent copy would silently lose.
 */
/**
 * THE RESERVED-LINES WRITE (textarea's `rows`), spliced into `PAYLOAD_BUILD`'s child loop ONLY for a
 * payload whose plans carry `minLines` — so every other payload is byte-identical. That is a budget
 * decision: shell bytes ship in every chunk of every set, so an unconditional line costs chunks everywhere.
 * (When it was made, Button's #536 probe grid packed to 41,983 of `SET_CHUNK_BYTES`' 42,000 and had to stay
 * one chunk. Since #1798 the grid may split, and the gate that fails is the indivisible unit, one variant
 * plus the shell, held to 90% of the budget in `test.ts`.) Applied by the PARENT after the append, because a
 * minimum size belongs to an auto-layout CHILD. The count is the plan's; the line height is the host's,
 * read off the node its style was just applied to — `PIXELS` as is, `PERCENT` of the font size. `AUTO`
 * has no number to multiply, so it is reported rather than guessed. Frozen at paste, like the ring inset.
 * Lockstep with the plugin executor (`write-components.ts`).
 */
const MIN_LINES_SLOT = '__MIN_LINES__';
const PAYLOAD_MIN_LINES = `    if(c.minLines){
      const lh=kid.lineHeight||{},fs=kid.fontSize;
      const h=c.minLines*(lh.unit==='PIXELS'?lh.value:lh.unit==='PERCENT'?lh.value/100*fs:NaN);
      if(!(h>0))misses.push(c.name+'.minLines -> no px line height');
      else{kid.minHeight=h;if(!(Math.abs(kid.minHeight-h)<=0.01))misses.push(c.name+'.minHeight -> DISCARDED');}
    }`;
const hasMinLines = (n: FigmaNodePlan): boolean => n.minLines !== undefined || n.children.some(hasMinLines);
/**
 * THE PER-INSTANCE OVERRIDES (#2645), spliced in ONLY for a payload whose plans carry `nestOverrides` — the
 * `MIN_LINES_SLOT` budget decision again. Two splices: the shared writer's source once at the top of the build, and
 * its call in the nested-instance branch. Lockstep with the plugin executor, which calls the same function.
 */
const NEST_OVERRIDES_DEF_SLOT = '/*__NEST_OVERRIDES_DEF__*/';
const NEST_OVERRIDES_SLOT = '/*__NEST_OVERRIDES__*/';
// #3828: the swap value read through \`one\`, as the nest and swap targets are (#1796): a name two plain components hold is \`AMB\`.
const PAYLOAD_NEST_OVERRIDES = `if(node&&n.nestOverrides)for(const m of applyNestOverrides(node,n.nestOverrides,x=>{const c=one.get(x);return c?c.id:null;},x=>one.get(x)===0?AMB:null))misses.push(n.name+m);`;
/** The overrides one level further down (#2781), for a payload that has one: the faces inside are loaded first, since this set's own
 *  texts may use none of them, and the writer above is given the rest. */
const PAYLOAD_INNER = `if(node&&n.nestOverrides&&n.nestOverrides.some(o=>o.part)){for(const t of node.findAll(x=>x.type==='TEXT'))try{await figma.loadFontAsync(t.fontName);}catch(e){}
for(const m of applyInnerOverrides(node,n.nestOverrides,applyNestOverrides))misses.push(n.name+m);}`;
const hasInner = (n: FigmaNodePlan): boolean => !!n.nestOverrides?.some((o) => 'part' in o) || n.children.some(hasInner);
const hasNestOverrides = (n: FigmaNodePlan): boolean => n.nestOverrides !== undefined || n.children.some(hasNestOverrides);
/**
 * A HOST'S ITEM PREFERENCES (#2661, Q418), spliced in ONLY for a payload whose plans carry `nestItemPrefer`: the shared
 * writer's source once at the top, and its call in the nested-instance branch, resolving each preferred set through the
 * payload's own `resolveNestMember`. The same budget reason as the overrides above. Lockstep with the plugin executor.
 */
const NEST_ITEM_PREFER_DEF_SLOT = '/*__NEST_ITEM_PREFER_DEF__*/';
const NEST_ITEM_PREFER_SLOT = '/*__NEST_ITEM_PREFER__*/';
const PAYLOAD_NEST_ITEM_PREFER = `if(node&&n.nestItemPrefer)for(const m of applyNestItemPrefers(node,n.nestItemPrefer,(s,v)=>resolveNestMember(compSets,s,v,nestVariantMatch,nestVariantMissAdvice)))misses.push(n.name+m);`;
const hasNestItemPrefer = (n: FigmaNodePlan): boolean => n.nestItemPrefer !== undefined || n.children.some(hasNestItemPrefer);
/**
 * THE PINNED ICONS (#1667, "Locked to edges"), spliced in after the flow pass ONLY for a payload whose plans
 * carry a `pin` — the `MIN_LINES_SLOT` budget decision again: unconditional, these lines would ship in every
 * chunk of every set (the #536 probe grid's one-chunk rule, when this was written; see `SET_CHUNK_BYTES` for
 * the #1798 rule that replaced it). TWO splices, because the width the end pin is measured off must be FINAL:
 * the reserved sides (`paddingPx`) are written before the children (the `layoutMode` branch); each pinned
 * child leaves the flow the moment it is appended (`PIN_LIFT_SLOT`, in the child loop), so it never counts
 * in the hug; and each pin is placed LAST (`PIN_SLOT`, after the ring's pass, whose own lift is the other
 * thing that moves the width) — `inset` from its edge, vertically centered, constrained to the edge so a
 * frame that grows with its label (or is widened by a designer) keeps it there — and read back. Measured:
 * placed before the ring's lift, a focus-visible member's end pin sat 36px off (the round-trip gate). The
 * lift goes through a variable, like the centering lift, so no statement here is byte-identical to the
 * ring's `kid.layoutPositioning='ABSOLUTE';` (a test mutates that one by `String.replace`, which takes the
 * FIRST match). `claimDefaults` leaves the reserved sides alone. Lockstep with the plugin executor.
 */
const PIN_LIFT_SLOT = '__PIN_LIFT__';
const PAYLOAD_PIN_LIFT = `    if(c.pin){const P='ABSOLUTE';kid.layoutPositioning=P;}`;
const PIN_SLOT = '__PIN__';
const PAYLOAD_PIN = `  for(const c of n.children){
    const kid=c.pin&&boxes.get(c.name);if(!kid)continue;
    const {edge:e,inset:i}=c.pin;
    kid.x=e==='MIN'?i:node.width-i-kid.width;kid.y=(node.height-kid.height)/2;
    kid.constraints={horizontal:e,vertical:'CENTER'};
    if(kid.layoutPositioning!=='ABSOLUTE'||(kid.constraints||{}).horizontal!==e)misses.push(c.name+'.pin -> DISCARDED');
  }`;
const hasPin = (n: FigmaNodePlan): boolean => n.pin !== undefined || n.children.some(hasPin);
/**
 * AT THE START OF THE NEXT SIBLING (#4706, the focus caret), in two splices, ONLY for a payload whose plans carry
 * `atNextStart`, the corner pin's budget reason (#1798). LIFTED as it is appended (`NEXT_LIFT_SLOT`, in the child loop),
 * so it never counts in the hug and the sibling after it sits where it sits without it; PLACED last (`NEXT_SLOT`, beside
 * the pins), at that sibling's live `x`, `MIN`/`MIN`; on the cross axis centered on the sibling in a `CENTER` row, at its top
 * otherwise, as the row placed it in the flow. The next sibling is the next built child the plan does not lift out of the
 * flow. Lockstep with the plugin executor (`write-components.ts`), miss wording included.
 */
const NEXT_LIFT_SLOT = '__NEXT_LIFT__';
const PAYLOAD_NEXT_LIFT = `    if(c.atNextStart){const P='ABSOLUTE';kid.layoutPositioning=P;}`;
const NEXT_SLOT = '__NEXT__';
const PAYLOAD_NEXT = `  n.children.forEach((c,i)=>{
    const kid=c.atNextStart&&boxes.get(c.name);if(!kid)return;
    const nc=n.children.slice(i+1).find((q)=>boxes.get(q.name)&&!q.atNextStart&&!q.pin&&!q.absoluteInset&&!q.absoluteCenter&&!q.cornerInset&&!q.footPin);
    const nx=nc&&boxes.get(nc.name);
    if(!nx){misses.push(c.name+'.atNextStart -> NO NEXT SIBLING (nothing in the flow after it to start at)');return;}
    kid.x=nx.x;kid.y=nx.y+(node.layoutMode==='HORIZONTAL'&&node.counterAxisAlignItems==='CENTER'?(nx.height-kid.height)/2:0);
    kid.constraints={horizontal:'MIN',vertical:'MIN'};
    if(kid.layoutPositioning!=='ABSOLUTE')misses.push(c.name+'.atNextStart -> DISCARDED (reads '+kid.layoutPositioning+'; the caret takes a cell)');
  });`;
const hasNext = (n: FigmaNodePlan): boolean => n.atNextStart === true || n.children.some(hasNext);
/**
 * THE CORNER PIN (textarea's resize grip), spliced after the flow pass ONLY for a payload whose plans carry
 * `cornerInset` — the reserved-lines slot's budget reason, unchanged: an unconditional addition to
 * `PAYLOAD_BUILD` ships in every chunk of every set and eats the indivisible-unit headroom (#1798). After
 * the flow pass because the corner is measured on the parent's FINAL size. The inset is the variable's VALUE (`x`/`y` take no binding), the glyph
 * keeps its own artboard, and `MAX`/`MAX` keeps it in the corner when the instance is resized. Written through
 * a variable so the statement is not byte-identical to the ring's lift, which a test mutates by `replace`.
 * Lockstep with the plugin executor (`write-components.ts`).
 */
const CORNER_SLOT = '__CORNER__';
const PAYLOAD_CORNER = `  for(const c of n.children){
    if(!c.cornerInset)continue;
    const kid=boxes.get(c.name),v=byName.get(c.cornerInset);
    if(!kid)continue;
    if(!v){misses.push(c.name+'.cornerInset -> '+c.cornerInset);continue;}
    const at=v.resolveForConsumer(kid).value;
    if(typeof at!=='number'){misses.push(c.name+'.cornerInset -> '+c.cornerInset+' resolved to '+JSON.stringify(at)+', not a number');continue;}
    const pin='ABSOLUTE';kid.layoutPositioning=pin;
    kid.x=node.width-kid.width-at;kid.y=node.height-kid.height-at;
    kid.constraints={horizontal:'MAX',vertical:'MAX'};
    if(kid.layoutPositioning!=='ABSOLUTE')misses.push(c.name+'.layoutPositioning -> DISCARDED (set ABSOLUTE, reads '+kid.layoutPositioning+'; the glyph would take a cell in the row)');
  }
`;
const hasCorner = (n: FigmaNodePlan): boolean => n.cornerInset !== undefined || n.children.some(hasCorner);
/**
 * THE FIRST-LINE PAIR (#3360, `FigmaNodePlan.firstLine`), spliced in ONLY for a payload whose plans carry it — the
 * `MIN_LINES_SLOT` budget decision again. After the flow pass, because the two cells and the text exist by then. The
 * text's line height is the host's, read off the node its style was applied to (`PIXELS` as is, `PERCENT` of the font
 * size); the glyph's size is its variable's value. The shorter of the two cells pads down by half the difference, so
 * the glyph's middle is the first line's middle. Frozen at paste like the reserved lines; read back within 0.01.
 * #2456: a text cell that is no child of the row is the first child of one of its columns, and a text that is an INSTANCE
 * gives the line of the one text layer inside it.
 * Lockstep with the plugin executor (`write-components.ts`).
 */
/** The corner pin with `cornerEdge` read (#5510): for a payload with a child in the LEFT corner, and no other. */
const PAYLOAD_CORNER_EDGE = PAYLOAD_CORNER
  .replace('kid.x=node.width-kid.width-at;', "const L=c.cornerEdge==='MIN';kid.x=L?at:node.width-kid.width-at;")
  .replace("{horizontal:'MAX',", "{horizontal:L?'MIN':'MAX',");
const hasCornerEdge = (n: FigmaNodePlan): boolean => n.cornerEdge !== undefined || n.children.some(hasCornerEdge);
/** RIGHT-ALIGNED TEXT (#5510), in the neutralizer's own write: the plan's side for a payload that carries one, else `LEFT`
 *  as every payload has said. */
const TEXT_ALIGN_SLOT = '/*__TEXT_ALIGN__*/';
const hasTextAlign = (n: FigmaNodePlan): boolean => n.textAlignHorizontal !== undefined || n.children.some(hasTextAlign);
/**
 * MEASURED IN A SCRIPT'S MODE (#5510), ONLY for a payload asked to (`planSetChunks`' `scriptMode`). The reserved lines and
 * the first-line pair read a text's line height once and freeze it, and a right-to-left set is read in Arabic, whose
 * lines are taller. So the box each is measured on takes the mode, and gives back what it had straight after. The BOX and
 * not the member: a member's tree is built detached, from the inside, so a row is measured before anything above it exists.
 * `__scriptSet` leaves the finished SET in the mode, so it looks right on the canvas; an instance takes its type from the
 * page around it. A file without the mode is a miss, once, and everything is measured as it is.
 * Figma refuses a move into the script while a face it stands in for the script's font isn't loaded, and names it, so `__faced`
 * loads what it names and tries again (#6873). One that can't be loaded is a miss, once, and the set stands without the mode.
 * Lockstep with the plugin executor (`scriptModeOf` in `write-components.ts`, and `stand-in-faces.ts`).
 */
const SCRIPT_MODE_SLOT = '/*__SCRIPT_MODE__*/';
const payloadScriptMode = (at: ScriptModeRef): string => `const __sm=await(async()=>{
  const c=(await figma.variables.getLocalVariableCollectionsAsync()).find(x=>x.name===${JSON.stringify(at.collection)}),m=c&&c.modes.find(x=>x.name===${JSON.stringify(at.mode)});
  if(!m)misses.push(${JSON.stringify(scriptModeMiss(at))});
  return m&&{c,id:m.modeId};
})();
const __faced=async(w)=>{
  const tried=new Set();
  for(;;){
    try{return w();}catch(err){
      const why=String(err&&err.message!=null?err.message:err),out=[];
      if(/unloaded font/i.test(why)){
        why.replace(/family: "([^"]+)", style: "([^"]+)"/g,(m,family,style)=>{out.push({family,style});return m;});
        const told=out.map(f=>f.family+' '+f.style);
        why.replace(/\{[^}]*\}/g,'').replace(/"([^"]+)"/g,(m,s)=>{const p=told.includes(s)?[]:s.split(' ');for(let i=p.length-1;i>0;i--)out.push({family:p.slice(0,i).join(' '),style:p.slice(i).join(' ')});return m;});
      }
      const next=out.filter(f=>!tried.has(f.family+'|'+f.style));
      if(!next.length)throw err;
      for(const f of next){tried.add(f.family+'|'+f.style);try{await figma.loadFontAsync(f);}catch(e){}}
    }
  }
};
const __mode=async(w)=>{try{await __faced(w);}catch(err){const m=${JSON.stringify(`${at.collection}.${at.mode}`)}+' -> REFUSED ('+__cls(err)+': '+(err&&err.message!=null?String(err.message):String(err))+')';if(!misses.includes(m))misses.push(m);}};
let __had;
const __on=async(n)=>{if(!__sm)return;__had=(n.explicitVariableModes||{})[__sm.c.id];await __mode(()=>n.setExplicitVariableModeForCollection(__sm.c,__sm.id));};
const __off=async(n)=>{if(!__sm)return;await __mode(()=>{if(__had===undefined)n.clearExplicitVariableModeForCollection(__sm.c);else n.setExplicitVariableModeForCollection(__sm.c,__had);});};
const __scriptSet=async(s)=>{if(__sm&&(s.explicitVariableModes||{})[__sm.c.id]!==__sm.id)await __mode(()=>s.setExplicitVariableModeForCollection(__sm.c,__sm.id));};`;
/** A splice that measures, between the two calls when the payload has a script mode. `when` is the splice's own test. */
const measured = (js: string, when: string, node: string, mode: ScriptModeRef | undefined): string =>
  (mode ? `if(${when})await __on(${node});\n${js}\nif(${when})await __off(${node});\n` : js);
const FIRST_LINE_SLOT = '__FIRST_LINE__';
const PAYLOAD_FIRST_LINE = `  if(n.firstLine){
    const f=n.firstLine,v=byName.get(f.glyph),gc=boxes.get(f.glyphCell),named=(p,k)=>p&&(p.children||[]).find(x=>x.name===k);
    const col=n.children.find(c=>c.children[0]&&c.children[0].name===f.textCell),tc=boxes.get(f.textCell)||(col&&named(boxes.get(col.name),f.textCell));
    let t=named(tc,f.text),why=' has no px line height';
    // DRAFT (#2456)
    if(t&&t.type==='INSTANCE'){const ts=t.findAll(x=>x.type==='TEXT');t=ts[1]?undefined:ts[0];if(!t)why=' holds '+ts.length+' text layers, not one';}
    const lh=(t&&t.lineHeight)||{},fs=t&&t.fontSize;
    const L=lh.unit==='PIXELS'?lh.value:lh.unit==='PERCENT'?lh.value/100*fs:NaN,G=v?v.resolveForConsumer(node).value:NaN;
    if(!tc||!(L>0)||!(G>0))misses.push(n.name+'.firstLine -> '+(!tc?f.textCell+' not built':!(L>0)?f.text+why:f.glyph+' resolved to '+JSON.stringify(G)+', not a size'));
    else for(const [cell,pad] of [[tc,Math.max(0,(G-L)/2)],[gc,Math.max(0,(L-G)/2)]]){
      if(!cell)continue;
      cell.paddingTop=pad;
      if(!(Math.abs(cell.paddingTop-pad)<=0.01))misses.push(cell.name+'.paddingTop -> DISCARDED (set '+pad+' for the first line, reads '+cell.paddingTop+')');
    }
  }
`;
const hasFirstLine = (n: FigmaNodePlan): boolean => n.firstLine !== undefined || n.children.some(hasFirstLine);
/**
 * THE FOOT PIN (#2872, Link's current-page bar), in two splices, ONLY for a payload whose plans carry `footPin`, the
 * corner pin's budget reason (#1798). LIFTED before the ring's pass, so the ring is sized off a parent that no longer
 * holds the bar's cell; SIZED and PLACED after it, so the bar is measured off a parent that no longer holds the ring's.
 * Sized to the parent's width at the bar's height, with the height bound again since `resize` writes both; flush with
 * the bottom, `STRETCH`/`MAX`. A partial bar (`footShare`, #3345) is round(share × the parent's width), centered, and
 * `SCALE` across. Lockstep with the plugin executor (`write-components.ts`), miss wording included.
 */
const FOOT_SLOT = '__FOOT__';
const PAYLOAD_FOOT = `  const feet=[];
  for(const c of n.children){
    if(!c.footPin)continue;
    const kid=boxes.get(c.name);
    if(!kid)continue;
    kid.layoutPositioning='ABSOLUTE';
    feet.push([c,kid]);
    if(kid.layoutPositioning!=='ABSOLUTE')misses.push(c.name+'.layoutPositioning -> DISCARDED (set ABSOLUTE, reads '+kid.layoutPositioning+'; the bar would take a cell in the row)');
  }
`;
const FOOT_PLACE_SLOT = '__FOOT_PLACE__';
const PAYLOAD_FOOT_PLACE = `  for(const [c,kid] of feet){
    const fw=node.width,bw=c.footShare!==undefined?Math.round(fw*c.footShare):fw;
    kid.resize(bw,kid.height);
    const hv=c.bound&&c.bound.height?byName.get(c.bound.height):undefined;
    if(hv){try{kid.setBoundVariable('height',hv);}catch(e){misses.push(c.name+'.height -> '+c.bound.height+" REFUSED after the foot pin's resize ("+(e&&e.message?e.message:String(e))+')');}}
    kid.x=(fw-bw)/2;kid.y=node.height-kid.height;
    kid.constraints={horizontal:c.footShare!==undefined?'SCALE':'STRETCH',vertical:'MAX'};
  }
`;
const hasFoot = (n: FigmaNodePlan): boolean => n.footPin === true || n.children.some(hasFoot);
/**
 * THE INSET ICON (#2380, #1346): checkbox's check and dash, an instance of `icon/check` / `icon/minus` placed at
 * `glyphInset` of the frame that holds it, centered, with SCALE constraints so a box the brand or a mode
 * resizes scales the icon with it. After the flow pass, on the frame's own bound box. Spliced ONLY for a
 * payload whose plans carry `glyphInset`, the corner pin's budget reason (#1798). Lockstep with the plugin
 * executor (`write-components.ts`), miss wording included.
 */
const INSET_SLOT = '__INSET__';
const PAYLOAD_INSET = `
  for(const c of n.children){
    if(!c.glyphInset)continue;
    const kid=boxes.get(c.name);
    if(!kid)continue;
    const s=c.glyphInset,w=node.width,h=node.height;
    kid.resize(w*s,h*s);kid.x=w*(1-s)/2;kid.y=h*(1-s)/2;
    kid.constraints={horizontal:'SCALE',vertical:'SCALE'};
    if(Math.abs(kid.width-w*s)>0.01||Math.abs(kid.height-h*s)>0.01)misses.push(c.name+'.glyphInset -> DISCARDED (set '+(w*s)+'x'+(h*s)+', '+s+' of the '+w+'x'+h+' box; reads '+kid.width+'x'+kid.height+')');
  }`;
const hasInset = (n: FigmaNodePlan): boolean => n.glyphInset !== undefined || n.children.some(hasInset);
/**
 * THE ROOT'S BUILD WIDTH (#1757, `placementWidth`), spliced into the \`layoutMode\` branch ONLY for a payload
 * whose plans carry one — the `MIN_LINES_SLOT` budget decision again: shell bytes ship in every chunk and
 * count against the indivisible-unit headroom (#1798). The resize comes BEFORE the five layout writes:
 * Figma switches a resized axis to FIXED, so the modes the plan states are written after it and stand. Read back, like every write
 * here. Lockstep with the plugin executor (`write-components.ts`).
 */
const PLACEMENT_SLOT = '__PLACEMENT__';
const PAYLOAD_PLACEMENT = `    if(n.placementWidth||n.placementHeight){node.resize(n.placementWidth||node.width,n.placementHeight||node.height);if(n.placementWidth&&node.width!==n.placementWidth)misses.push(n.name+'.placementWidth -> DISCARDED');if(n.placementHeight&&node.height!==n.placementHeight)misses.push(n.name+'.placementHeight -> DISCARDED');}`;
const hasPlacement = (n: FigmaNodePlan): boolean => n.placementWidth !== undefined || n.placementHeight !== undefined || n.children.some(hasPlacement);
/**
 * A GRID (#2934, `gridColumns`), spliced ONLY into a payload whose plans carry one, the `MIN_LINES_SLOT` budget decision
 * again. Four splices: the claim's step aside, the grid's own writes in place of the five a row or a column takes, a cell's inherited width binding
 * let go before it fills, and every row set to Hug once the children are in, because the rows exist only then. Read back.
 * Lockstep with the plugin executor (`write-components.ts`).
 */
/** #6882 — the unlock every node gets, and the one a payload with a copy of a locked component ships. The rule
 *  itself is shipped as source (`keepsMainsLock`), so the two executors can't differ on it. */
const UNLOCK_SLOT = '__UNLOCK__';
const PAYLOAD_UNLOCK = 'node.unlockAspectRatio();';
const hasKeptLock = (n: FigmaNodePlan): boolean => nestsALock(n) || n.children.some(hasKeptLock);
const GRID_SLOT = '__GRID__';
const PAYLOAD_GRID = `if(n.gridColumns){node.layoutMode='GRID';node.gridColumnCount=n.gridColumns;node.gridAutoTracks='ROWS';node.gridItemsPositioning='ROW_AUTO_FLOW';node.layoutSizingVertical='HUG';if(node.gridColumnCount!==n.gridColumns)misses.push(n.name+'.gridColumns -> DISCARDED');}else `;
const GRID_CELL_SLOT = '__GRID_CELL__';
const PAYLOAD_GRID_CELL = `if(n.gridColumns&&kid.type==='INSTANCE')kid.setBoundVariable('width',null);`;
// A grid has no single gap, and its padding is the host's own 0 on a frame just made.
const GRID_CLAIM_SLOT = '__GRID_CLAIM__';
const PAYLOAD_GRID_CLAIM = '&&!m.gridColumns';
const GRID_ROWS_SLOT = '__GRID_ROWS__';
const PAYLOAD_GRID_ROWS = `
  if(n.gridColumns){for(const r of node.gridRowSizes)r.type='HUG';if(!node.gridRowSizes.every(r=>r.type==='HUG'))misses.push(n.name+'.gridRowSizes -> DISCARDED (a row that does not hug lets the next one overlap it)');}`;
const hasGrid = (n: FigmaNodePlan): boolean => n.gridColumns !== undefined || n.children.some(hasGrid);
/**
 * THE HUGGING WRAP'S MAX WIDTH (#1762, `maxWidth`), spliced into the child loop ONLY for a payload whose plans
 * carry one, and on the reserved-lines slot's own line so a payload without it gains no byte — the
 * `MIN_LINES_SLOT` budget decision again. After the append, beside `layoutAlign`: Figma takes a max width only
 * on an auto-layout frame or its direct child. Read back. Lockstep with the plugin executor (`write-components.ts`).
 */
const MAX_WIDTH_SLOT = '__MAX_WIDTH__';
const PAYLOAD_MAX_WIDTH = `
    if(c.maxWidth){kid.maxWidth=c.maxWidth;if(kid.maxWidth!==c.maxWidth)misses.push(c.name+'.maxWidth -> DISCARDED');}`;
const hasMaxWidth = (n: FigmaNodePlan): boolean => n.maxWidth !== undefined || n.children.some(hasMaxWidth);
/**
 * THE GRADIENT FILL (#1318, the veil's directional washes), spliced ONLY into a payload whose plans carry a
 * `gradientFill` — the `MIN_LINES_SLOT` budget decision once more: an unconditional line here would ship in
 * every chunk of every set. (Written when the #536 probe grid had single-digit bytes of margin under a
 * one-chunk rule; #1798 replaced that rule with the indivisible-unit headroom and a tested split.) TWO
 * splices. The write sits beside the solid fill: each stop is bound through `createVariableAlias` onto the
 * stop itself (`setBoundVariableForPaint` takes only a solid), and a stop whose variable the file lacks is
 * reported and leaves the node CLEAR rather than half a gradient — #1387's rule for an unresolvable fill.
 * The read-back asks the host for a linear gradient whose every stop still carries its binding. The claim
 * joins `claimDefaults`' fill test, so the default pass does not erase the gradient it cannot see as a fill.
 * Each stop's base is its variable's own color for the node, alpha included (#2468, mirroring the plugin's #2391):
 * the host draws a stop's STORED color, so a placeholder base is what a pasted veil would show wherever the host
 * does not re-resolve. Black only where nothing resolves. Lockstep with the plugin executor (`write-components.ts`,
 * which binds stops through `write-styles.ts`'s helper).
 */
const GRADIENT_SLOT = '__GRADIENT__';
const PAYLOAD_GRADIENT = `  if(n.gradientFill){
    const G=n.gradientFill,st=[];
    for(const s of G.stops){const v=byName.get(s.variable);if(!v){misses.push(n.name+'.fills -> '+s.variable);continue;}const c=__rgb(v);st.push({position:s.position,color:c?{r:c.r,g:c.g,b:c.b,a:typeof c.a==='number'?c.a:1}:{r:0,g:0,b:0,a:1},boundVariables:{color:figma.variables.createVariableAlias(v)}});}
    const all=st.length===G.stops.length;
    node.fills=all?[{type:'GRADIENT_LINEAR',gradientTransform:G.gradientTransform,gradientStops:st}]:[];
    const f=(node.fills||[])[0];
    if(all&&!(f&&f.type==='GRADIENT_LINEAR'&&(f.gradientStops||[]).length===st.length&&f.gradientStops.every(x=>x.boundVariables&&x.boundVariables.color)))misses.push(n.name+'.fills -> DISCARDED (gradient set, not retained)');
  }`;
const GRADIENT_CLAIM_SLOT = '__GRADIENT_CLAIM__';
const PAYLOAD_GRADIENT_CLAIM = '&&!m.gradientFill';
const hasGradient = (n: FigmaNodePlan): boolean => n.gradientFill !== undefined || n.children.some(hasGradient);
/** #2343 PR 5 — LITERAL PAINT AND FONT, the paste twin of the plugin executor's `literalPaints` / `literalFont`
 *  branches (and Q846 A's `literalTint`), spliced only into a payload whose plans carry one, so every other payload
 *  is byte-identical. Miss
 *  strings match the plugin's byte for byte. A literal stroke skips the bound-stroke read-back; the literal read-back
 *  checks it by value instead. */
const LITERAL_FILL_CLAIM_SLOT = '__LITERAL_FILL_CLAIM__';
const LITERAL_STROKE_CLAIM_SLOT = '__LITERAL_STROKE_CLAIM__';
const LITERAL_FILL_SLOT = '__LITERAL_FILL__';
const LITERAL_STROKE_COND_SLOT = '__LITERAL_STROKE_COND__';
const LITERAL_STROKE_PAINT_SLOT = '__LITERAL_STROKE_PAINT__';
const LITERAL_FONT_SLOT = '__LITERAL_FONT__';
const PAYLOAD_LITERAL_FILL = `  const __lit=h=>{const c=i=>parseInt(h.slice(i,i+2),16)/255,a=h.length===9?c(7):1,p={type:'SOLID',color:{r:c(1),g:c(3),b:c(5)}};if(a<1)p.opacity=a;return p;};
  const __litHeld=(arr,want)=>Array.isArray(arr)&&arr.length===want.length&&want.every((h,i)=>{const w=__lit(h),g=arr[i],near=(a,b)=>typeof a==='number'&&Math.abs(a-b)<1/512;return g&&g.type==='SOLID'&&g.color&&near(g.color.r,w.color.r)&&near(g.color.g,w.color.g)&&near(g.color.b,w.color.b)&&near(g.opacity==null?1:g.opacity,w.opacity==null?1:w.opacity);});
  if(n.literalPaints&&n.literalPaints.fills)node.fills=n.literalPaints.fills.map(__lit);
  if(n.literalTint){const vecs=node.findAll?node.findAll(x=>x.type==='VECTOR'):[];if(vecs.length===0)misses.push(n.name+'.literalTint -> '+n.literalTint+' (no VECTOR inside this node to paint)');for(const vec of vecs)vec.fills=[__lit(n.literalTint)];}`;
const PAYLOAD_LITERAL_FILL_CLAIM = '&&!(m.literalPaints&&m.literalPaints.fills)';
const PAYLOAD_LITERAL_STROKE_CLAIM = '&&!(m.literalPaints&&m.literalPaints.strokes)';
const PAYLOAD_LITERAL_STROKE_COND = '||(n.literalPaints&&n.literalPaints.strokes)';
const PAYLOAD_LITERAL_STROKE_PAINT = 'n.literalPaints&&n.literalPaints.strokes?__lit(n.literalPaints.strokes):';
const LITERAL_STROKE_MARK_SLOT = '__LITERAL_STROKE_MARK__';
/** #4599 — THE BORDER IN LAYOUT, spliced in only for a payload whose plans carry it, as the
 *  literal paint is: a set with no bordered auto-layout part writes \`false\` as before, so its shell does not
 *  grow (Dialog's one-variant unit sat 2 B under #1798's ceiling). */
/** #5637 — THE TRANSPARENT EDGE IS ASSIGNED TWICE, as the plugin executor assigns every translucent paint (#2774): the host
 *  resets a bound paint's opacity to 1 on the first assignment, which would draw the edge solid. Spliced in only for a
 *  payload whose plans bind it. */
const CLEAR_EDGE_SLOT = '__CLEAR_EDGE__';
const hasClearEdge = (n: FigmaNodePlan): boolean => n.paints?.strokes === TRANSPARENT_EDGE || n.children.some(hasClearEdge);
const IN_LAYOUT_CLAIM_SLOT = '__IN_LAYOUT_CLAIM__';
const IN_LAYOUT_PAINT_SLOT = '__IN_LAYOUT_PAINT__';
const hasInLayout = (n: FigmaNodePlan): boolean => n.strokeInLayout === true || n.children.some(hasInLayout);
const PAYLOAD_LITERAL_STROKE_MARK = 'if(!(n.literalPaints&&n.literalPaints.strokes))';
const LITERAL_READBACK_SLOT = '__LITERAL_READBACK__';
const PAYLOAD_LITERAL_READBACK = `  if(n.literalPaints){if(n.literalPaints.fills&&!__litHeld(node.fills,n.literalPaints.fills))misses.push(n.name+'.fills -> DISCARDED (literal '+n.literalPaints.fills.join(' + ')+' set, not retained)');if(n.literalPaints.strokes&&!__litHeld(node.strokes,[n.literalPaints.strokes]))misses.push(n.name+'.strokes -> DISCARDED (literal '+n.literalPaints.strokes+' set, not retained)');}
  if(n.literalTint){const vecs=node.findAll?node.findAll(x=>x.type==='VECTOR'):[];if(vecs.some(v=>!__litHeld(v.fills,[n.literalTint])))misses.push(n.name+'.literalTint -> DISCARDED (literal '+n.literalTint+' set, not retained)');}`;
const PAYLOAD_LITERAL_FONT = `  if(n.literalFont){
    const f=n.literalFont;let face=null;
    for(const want of [{family:f.family,style:f.style},f.fallback]){try{await figma.loadFontAsync(want);face=want;break;}catch(err){misses.push(n.name+'.font -> '+want.family+' '+want.style+' REFUSED ('+__cls(err)+': '+(err&&err.message!=null?String(err.message):String(err))+')');}}
    const st=f.sizeStyle?styleByName.get(f.sizeStyle):undefined;if(f.sizeStyle&&!st)misses.push(n.name+'.textStyle -> '+f.sizeStyle);
    const al=st&&st.boundVariables&&st.boundVariables.fontSize,size=st&&typeof st.fontSize==='number'?st.fontSize:f.size,lhWant=f.sizeStyle?{unit:'PERCENT',value:f.lineHeight/f.size*100}:{unit:'PIXELS',value:f.lineHeight};
    const sizeVar=al?vars.find(v=>v.id===al.id):undefined,said=size+'/'+(f.sizeStyle?Math.round(lhWant.value*10)/10+'%':f.lineHeight);if(al&&!sizeVar)misses.push(n.name+'.fontSize -> '+f.sizeStyle+' (its size variable is not in this file)');
    if(face){
      try{node.fontName={family:face.family,style:face.style};node.fontSize=size;node.lineHeight=lhWant;if(sizeVar)node.setBoundVariable('fontSize',sizeVar);}catch(err){misses.push(n.name+'.literalFont -> '+face.family+' '+face.style+' '+said+' ('+err.message+')');}
      const fn=node.fontName,lh=node.lineHeight;
      if(!(fn&&typeof fn==='object'&&fn.family===face.family&&fn.style===face.style)||(sizeVar?!(node.boundVariables&&node.boundVariables.fontSize):node.fontSize!==size)||!(lh&&typeof lh==='object'&&lh.unit===lhWant.unit&&Math.abs(lh.value-lhWant.value)<0.01))misses.push(n.name+'.literalFont -> DISCARDED (set '+face.family+' '+face.style+' '+said+')');
    }
  }`;
const hasLiteral = (n: FigmaNodePlan): boolean => n.literalPaints !== undefined || n.literalFont !== undefined || n.literalTint !== undefined || n.children.some(hasLiteral);
/** `PAYLOAD_BUILD` for these roots: the reserved-lines write, the pinned icons, the corner pin, the root's
 *  build width, the hugging wrap's max width and the gradient fill spliced in where one of them needs it. */
/** #2417 — the native-slot conversion, shipped only in a payload whose plans hold a slot: every byte of the build
 *  ships in every chunk (#1809), and no set but one with a slot needs it. Elsewhere `__slotsNow` is a no-op. */
const hasContentSlot = (n: FigmaNodePlan): boolean => n.type === 'CONTENT_SLOT' || n.children.some(hasContentSlot);
const PAYLOAD_SLOTS = `// #2417 — NATIVE SLOTS, the paste twin of the plugin executor's \`toSlots\`: each \`CONTENT_SLOT\`, built as a frame,
// becomes a real SLOT once its member is a component (\`createSlot\` is a COMPONENT's method), in the frame's place,
// holding its children (the slot's default content). This payload cannot write a plan onto an existing node, so the
// frame's own fields are carried over, its size BEFORE any binding (a \`resize\` clears them), and its variables
// re-bound from the plan by name. Called once per member, before the combine, which merges slots by name; a member a
// later chunk appends to the set merges into its slot property the same way (measured), so no duplicate arises here.
const __SLOT_FIELDS=['layoutMode','primaryAxisSizingMode','counterAxisSizingMode','primaryAxisAlignItems','counterAxisAlignItems','layoutWrap','itemSpacing','counterAxisSpacing','paddingTop','paddingRight','paddingBottom','paddingLeft','minWidth','maxWidth','minHeight','maxHeight','clipsContent','overflowDirection','fills','strokes','strokeWeight','strokeAlign','cornerRadius','opacity','visible','layoutAlign','layoutGrow','layoutPositioning'];
const __slotsNow=(comp,member)=>{
  for(const [frame,n] of __slots){
    const parent=frame.parent;
    if(!comp.createSlot||!parent){misses.push(member+'/'+n.name+'.slot -> NOT MADE (this host has no createSlot; built as a plain frame, so a designer cannot fill it on an instance)');continue;}
    let sl;
    try{sl=comp.createSlot();}catch(e){misses.push(member+'/'+n.name+'.slot -> REFUSED ('+(e&&e.message?e.message:String(e))+'; built as a plain frame)');continue;}
    sl.name=n.name;
    parent.insertChild(parent.children.indexOf(frame),sl);
    sl.unlockAspectRatio();
    sl.resize(frame.width,frame.height);
    for(const k of __SLOT_FIELDS){if(frame[k]!==undefined&&sl[k]!==frame[k]){try{sl[k]=frame[k];}catch(e){misses.push(member+'/'+n.name+'.'+k+' -> NOT CARRIED to the slot ('+(e&&e.message?e.message:String(e))+')');}}}
    for(const [prop,varName] of Object.entries(n.bound||{})){const v=byName.get(varName);if(v)sl.setBoundVariable(prop,v);}
    frame.children.slice().forEach((c,i)=>sl.insertChild(i,c));
    frame.remove();
  }
  __slots.length=0;
};
`;
const PAYLOAD_NO_SLOTS = 'const __slotsNow=()=>{};';
/**
 * #2884 (owner decision A, 2026-12-07) — A MARKED REGION, shipped only where a plan reaches it. The first four below are branches
 * of \`build\` that run for one kind of node or child and do nothing for any other: the INSTANCE_SWAP and GLYPH arms of its
 * type switch (and the glyph's imported-layer claim), and the centered and inset passes over the absolute children, whose
 * lists fill only from \`absoluteCenter\` and \`absoluteInset\`. \`swapAdvice\` in the preamble is the fifth: read only by
 * the INSTANCE_SWAP arm and by an INSTANCE_SWAP property. The sixth is the nest arm's `nestTexts` write (#5047): Banner's
 * unit is the largest and sets no text that way. The nest arm's
 * `nestPrefer` and `nestTextInk` are regions too (#3038): Banner stopped using the first and took the second. Three more left it
 * when Banner's glyphs moved into cells (#5047): the centering on a named sibling, the aspect ratio and the effect style.
 * Every byte of the build ships in every chunk (#1809), and the
 * sets nearest #1798's ceiling carry none of the first five, so a payload whose plans never reach a region leaves it out, the
 * rule \`MIN_LINES_SLOT\` set. A region is written in place between \`/*<TAG*\/\` and \`/*TAG>*\/\`, so the code reads where it
 * runs; a tag not marked exactly once is a thrown error at emit, never a payload missing the code.
 */
export const cutPayloadRegion = (src: string, tag: string, keep: boolean): string => {
  const open = `/*<${tag}*/`, close = `/*${tag}>*/`;
  const a = src.indexOf(open), b = src.indexOf(close);
  if (a < 0 || b < a || src.indexOf(open, a + 1) >= 0 || src.indexOf(close, b + 1) >= 0)
    throw new Error(`cutPayloadRegion: the region ${tag} is not marked exactly once`);
  return src.slice(0, a) + (keep ? src.slice(a + open.length, b) : '') + src.slice(b + close.length);
};
const hasSwapNode = (n: FigmaNodePlan): boolean => n.type === 'INSTANCE_SWAP' || n.children.some(hasSwapNode);
const hasGlyph = (n: FigmaNodePlan): boolean => n.type === 'GLYPH' || n.children.some(hasGlyph);
const hasNestTexts = (n: FigmaNodePlan): boolean => !!n.nestTexts || n.children.some(hasNestTexts);
const hasNestPrefer = (n: FigmaNodePlan): boolean => !!n.nestPrefer || n.children.some(hasNestPrefer);
const hasNestInk = (n: FigmaNodePlan): boolean => !!n.nestTextInk || n.children.some(hasNestInk);
const hasNestFill = (n: FigmaNodePlan): boolean => !!n.nestFill || n.children.some(hasNestFill);
const hasCentered = (n: FigmaNodePlan): boolean => !!n.absoluteCenter || n.children.some(hasCentered);
const hasCenterOn = (n: FigmaNodePlan): boolean => !!n.absoluteCenterOn || n.children.some(hasCenterOn);
const hasAspect = (n: FigmaNodePlan): boolean => !!n.aspectRatio || !!n.aspectLock || n.children.some(hasAspect);
const hasEffect = (n: FigmaNodePlan): boolean => !!n.effectStyle || n.children.some(hasEffect);
const hasAbsoluteInset = (n: FigmaNodePlan): boolean => !!n.absoluteInset || n.children.some(hasAbsoluteInset);
/** The preamble for a payload: \`swapAdvice\` only when an INSTANCE_SWAP node or property can read it. */
const payloadPreambleFor = (keepSwapAdvice: boolean): string => cutPayloadRegion(PAYLOAD_PREAMBLE, 'SWAP_ADVICE', keepSwapAdvice);
const payloadBuildFor = (roots: FigmaNodePlan[], mode?: ScriptModeRef): string =>
  [['SWAP_NODE', hasSwapNode], ['NEST_TEXTS', hasNestTexts], ['NEST_INK', hasNestInk], ['NEST_FILL', hasNestFill], ['NEST_PREFER', hasNestPrefer], ['NEST_PREFER_MISS', hasNestPrefer], ['GLYPH', hasGlyph], ['GLYPH_CLAIM', hasGlyph], ['CENTER_ON', hasCenterOn], ['CENTERED', hasCentered], ['ASPECT', hasAspect], ['EFFECT', hasEffect], ['ABSOLUTES', hasAbsoluteInset]]
    .reduce((src, [tag, has]) => cutPayloadRegion(src, tag as string, roots.some(has as (n: FigmaNodePlan) => boolean)), PAYLOAD_BUILD)
    .replace('/*__SLOTS__*/', roots.some(hasContentSlot) ? PAYLOAD_SLOTS : PAYLOAD_NO_SLOTS).replace(MIN_LINES_SLOT, roots.some(hasMinLines) ? measured(PAYLOAD_MIN_LINES, 'c.minLines', 'node', mode) : '')
    .replace(PIN_LIFT_SLOT, roots.some(hasPin) ? PAYLOAD_PIN_LIFT : '')
    .replace(PIN_SLOT, roots.some(hasPin) ? PAYLOAD_PIN : '')
    .replace(NEXT_LIFT_SLOT, roots.some(hasNext) ? PAYLOAD_NEXT_LIFT : '')
    .replace(NEXT_SLOT, roots.some(hasNext) ? PAYLOAD_NEXT : '')
    .replace(CORNER_SLOT, roots.some(hasCornerEdge) ? PAYLOAD_CORNER_EDGE : roots.some(hasCorner) ? PAYLOAD_CORNER : '')
    .replace(TEXT_ALIGN_SLOT, roots.some(hasTextAlign) ? 'm.textAlignHorizontal||' : '')
    .replace(SCRIPT_MODE_SLOT, () => (mode ? payloadScriptMode(mode) : ''))
    .replace(FIRST_LINE_SLOT, roots.some(hasFirstLine) ? measured(PAYLOAD_FIRST_LINE, 'n.firstLine', 'node', mode) : '')
    .replace(FOOT_SLOT, roots.some(hasFoot) ? PAYLOAD_FOOT : '')
    .replace(FOOT_PLACE_SLOT, roots.some(hasFoot) ? PAYLOAD_FOOT_PLACE : '')
    .replace(INSET_SLOT, roots.some(hasInset) ? PAYLOAD_INSET : '')
    .replace(PLACEMENT_SLOT, roots.some(hasPlacement) ? PAYLOAD_PLACEMENT : '')
    .replace(MAX_WIDTH_SLOT, roots.some(hasMaxWidth) ? PAYLOAD_MAX_WIDTH : '')
    .replace(GRID_SLOT, roots.some(hasGrid) ? PAYLOAD_GRID : '')
    .replace(UNLOCK_SLOT, () => (roots.some(hasKeptLock) ? `if(!((${keepsMainsLockSrc()})(n)&&node.targetAspectRatio))` : '') + PAYLOAD_UNLOCK)
    .replace(GRID_CELL_SLOT, roots.some(hasGrid) ? PAYLOAD_GRID_CELL : '')
    .replace(GRID_CLAIM_SLOT, roots.some(hasGrid) ? PAYLOAD_GRID_CLAIM : '')
    .replace(GRID_ROWS_SLOT, roots.some(hasGrid) ? PAYLOAD_GRID_ROWS : '')
    .replace(GRADIENT_SLOT, roots.some(hasGradient) ? PAYLOAD_GRADIENT : '')
    .replace(GRADIENT_CLAIM_SLOT, roots.some(hasGradient) ? PAYLOAD_GRADIENT_CLAIM : '')
    .replace(LITERAL_FILL_CLAIM_SLOT, roots.some(hasLiteral) ? PAYLOAD_LITERAL_FILL_CLAIM : '')
    .replace(LITERAL_STROKE_CLAIM_SLOT, roots.some(hasLiteral) ? PAYLOAD_LITERAL_STROKE_CLAIM : '')
    .replace(LITERAL_FILL_SLOT, roots.some(hasLiteral) ? PAYLOAD_LITERAL_FILL : '')
    .replace(LITERAL_STROKE_COND_SLOT, roots.some(hasLiteral) ? PAYLOAD_LITERAL_STROKE_COND : '')
    .replace(LITERAL_STROKE_PAINT_SLOT, roots.some(hasLiteral) ? PAYLOAD_LITERAL_STROKE_PAINT : '')
    .replace(LITERAL_FONT_SLOT, roots.some(hasLiteral) ? PAYLOAD_LITERAL_FONT : '')
    .replace(LITERAL_STROKE_MARK_SLOT, roots.some(hasLiteral) ? PAYLOAD_LITERAL_STROKE_MARK : '')
    .replace(LITERAL_READBACK_SLOT, roots.some(hasLiteral) ? PAYLOAD_LITERAL_READBACK : '')
    .replace(CLEAR_EDGE_SLOT, roots.some(hasClearEdge) ? 'if(p.opacity<1)node.strokes=[p];' : '')
    .replace(IN_LAYOUT_CLAIM_SLOT, roots.some(hasInLayout) ? '!!m.strokeInLayout' : 'false')
    .replace(IN_LAYOUT_PAINT_SLOT, roots.some(hasInLayout) ? '!!n.strokeInLayout' : 'false')
    // A function replacer, so the shipped source is inserted as written: a string replacement reads `$` patterns.
    .replace(NEST_OVERRIDES_DEF_SLOT, () => (roots.some(hasNestOverrides) ? 'const applyNestOverrides=' + applyNestOverridesSrc() + ';' : '') + (roots.some(hasInner) ? 'const applyInnerOverrides=' + applyInnerOverridesSrc() + ';' : ''))
    .replace(NEST_OVERRIDES_SLOT, () => (!roots.some(hasNestOverrides) ? '' : roots.some(hasInner) ? PAYLOAD_NEST_OVERRIDES.replace('(node,n.nestOverrides,', '(node,n.nestOverrides.filter(o=>!o.part),') + PAYLOAD_INNER : PAYLOAD_NEST_OVERRIDES))
    .replace(NEST_ITEM_PREFER_DEF_SLOT, () => (roots.some(hasNestItemPrefer) ? 'const applyNestItemPrefers=' + applyNestItemPrefersSrc() + ';' : ''))
    .replace(NEST_ITEM_PREFER_SLOT, () => (roots.some(hasNestItemPrefer) ? PAYLOAD_NEST_ITEM_PREFER : ''));

const PAYLOAD_BUILD = `const __expose=[];
${SCRIPT_MODE_SLOT}
/*__NEST_OVERRIDES_DEF__*/
/*__NEST_ITEM_PREFER_DEF__*/
// #2417 — NATIVE SLOTS, queued during the build like the exposures and made by \`__slotsNow\` after each conversion.
const __slots=[];
// #1378 — DRAIN THE EXPOSURE QUEUE, called immediately after every \`createComponentFromNode\` and nowhere
// else. That call is what puts the nested instances inside a component, which is Figma's precondition for
// \`isExposedInstance\`; the conversion is in place, so the handles collected during the build are still the
// same nodes. Cleared on the way out, so one member's queue never reaches the next member's marking pass —
// the payload's \`build\` threads no per-member collector, so the drain point is what keeps them separate.
// Per node and read back, matching the plugin executor: a refusal must cost one exposure, not the set.
const __exposeNow=(member)=>{
  for(const inst of __expose){
    try{inst.isExposedInstance=true;}
    catch(e){misses.push(member+'.nestExpose -> REFUSED ('+(e&&e.message?e.message:String(e))+')');continue;}
    if(inst.isExposedInstance!==true)misses.push(member+'.nestExpose -> DISCARDED (set true, reads '+String(inst.isExposedInstance)+'; the nested instance\\'s properties will not surface on the parent)');
  }
  __expose.length=0;
};
/*__SLOTS__*/
// #1393 — CLAIM THE DEFAULTS, the paste twin of the plugin executor's \`claimDefaults\` (#865), kept in
// LOCKSTEP with it: same properties, same values, same carve-outs. \`createFrame()\` hands back an opaque
// white box and \`combineAsVariants()\` a dressed set, so every property no plan claimed survived as a Figma
// default; this path had no such pass and left the white on every unclaimed or unresolvable fill. Runs LAST
// in \`build\`, so a declared value is never clobbered; the PLAN decides "claimed", never the live node.
// \`n\` is null for the SET, whose border and radius are claimed as the variant-set frame (#1430): WRITTEN
// from \`SET_BORDER\` when the set comes back with no stroke paint, KEPT when the host already stroked it.
// Each write is guarded and reports rather than throws, so a refused default costs a miss, not the member.
// FIGMA'S OWN COMPONENT-SET BORDER, written because the API does not supply its paint. Probed live
// (2026-09-27): \`combineAsVariants\` returns strokes [], weight 1, INSIDE, dashPattern [10,5], radius 5,
// fills [] — a dash with nothing to draw. Twin of \`SET_BORDER\` in the plugin's write-components.ts.
// The four per-side stroke weights, named once: three checks below read them, and every chunk ships this shell (#1798).
const __SIDE=['strokeTopWeight','strokeRightWeight','strokeBottomWeight','strokeLeftWeight'];
const SET_BORDER={r:0x97/255,g:0x47/255,b:1,weight:1,align:'INSIDE',dash:[10,5],radius:5};
const claimDefaults=(node,n,mode,layerOp)=>{
  const t=node.type,isSet=!n,m=n||{},P=m.paints||{},B=m.bound||{},where=n?n.name:'set';
  // An INSTANCE is claimed by its nomination and a COMPONENT by the frame it was made from.
  if(t==='INSTANCE'||t==='COMPONENT')return;
  const set=(k,v)=>{try{node[k]=v;}catch(err){misses.push(where+'.'+k+' -> UNCLAIMED and could not be neutralized ('+err.message+"); it keeps Figma's default — #865");}};
  const keep=(k,f)=>{const c=node[k];set(k,c===undefined?f:Array.isArray(c)?c.slice():c);};
  // Decided ONCE, before any write, so the ink and corner branches agree: a set the host returns with NO
  // stroke paint gets \`SET_BORDER\` written; a set it returns already stroked keeps its own (\`keep\`).
  const S=SET_BORDER,bareSet=isSet&&!(node.strokes||[]).length,w=(k,v,f)=>bareSet?set(k,v):keep(k,f);
  set('visible',m.visible!=null?m.visible:true);
  // An IMPORTED glyph layer's opacity is declared by \`glyphSvg\` (#1670: the spinner's track is a layer at 0.2),
  // like its fills — so it is claimed by the document, and writing 1 here would erase it.
  if(!m.zeroOpacity)set('opacity',mode==='imported'&&layerOp!=null?layerOp:1);
  if(!m.effectStyle)set('effects',[]);
  set('blendMode','PASS_THROUGH');set('rotation',0);set('layoutAlign','INHERIT');set('layoutGrow',m.layoutGrow||0);
  if(mode==='created'){
    set('constraints',{horizontal:'MIN',vertical:'MIN'});
    if(isSet){set('fills',[]);w('strokes',[{type:'SOLID',color:{r:S.r,g:S.g,b:S.b}}],[]);w('strokeWeight',S.weight,1);w('strokeAlign',S.align,'INSIDE');w('dashPattern',S.dash.slice(),[]);}
    else{
      // A TEXT fill has no neutral value — \`[]\` is invisible text — so an unpainted label is REPORTED.
      if(!P.fills${GRADIENT_CLAIM_SLOT}${LITERAL_FILL_CLAIM_SLOT}){if(t==='TEXT')misses.push(where+'.fills -> UNCLAIMED on a TEXT node (reported, not neutralized: [] is invisible text; the def must declare a text paint) — #865');else set('fills',[]);}
      // The weight is gated on the plan's binding (#1228): a literal write after the bind loop UNBINDS it.
      if(!P.strokes${LITERAL_STROKE_CLAIM_SLOT}){set('strokes',[]);if(!['strokeWeight',...__SIDE].some(k=>k in B))set('strokeWeight',1);set('strokeAlign','INSIDE');}
      set('dashPattern',[]);
    }
  }
  if(t==='FRAME'||t==='COMPONENT_SET'){
    for(const k of ['topLeftRadius','topRightRadius','bottomLeftRadius','bottomRightRadius'])if(isSet)w(k,S.radius,0);else if(!(k in B))set(k,0);
    set('clipsContent',!!m.clipsContent);
    // The scroll region (#3163): a FRAME's prototype overflow, NONE unless the plan says. Not on a set, which has no
    // \`overflowDirection\` (\`ComponentSetNode\` lacks FramePrototypingMixin).
    if(t==='FRAME')set('overflowDirection',m.overflowDirection||'NONE');
    // Parent-side auto-layout properties apply only on an auto-layout frame, and Figma THROWS on
    // \`strokesIncludedInLayout\` elsewhere — so gated on the PLAN's \`layoutMode\`. The flag is the plan's (#4599).
    if(m.layoutMode${GRID_CLAIM_SLOT}){for(const k of ['itemSpacing','paddingLeft','paddingRight','paddingTop','paddingBottom'])if(!(k in B||k in(m.paddingPx||B)))set(k,0);set('strokesIncludedInLayout',${IN_LAYOUT_CLAIM_SLOT});}
  }
  // The last two DETACH an applied text style on the host (#1567) — \`build\` re-applies it right after.
  if(t==='TEXT'){if(!m.textAlignVertical)set('textAlignVertical','TOP');set('textAlignHorizontal',${TEXT_ALIGN_SLOT}'LEFT');set('textAutoResize',m.textAutoResize||'WIDTH_AND_HEIGHT');set('textTruncation','DISABLED');set('paragraphSpacing',0);set('leadingTrim','NONE');}
};
const build=async(n)=>{
  let node;
  if(n.type==='TEXT'){node=figma.createText();}
  /*<SWAP_NODE*/else if(n.type==='INSTANCE_SWAP'){
    // A slot with no resolvable target becomes a placeholder FRAME — but it says so. #482 shipped
    // the frame WITHOUT saying so, because there was no INSTANCE_SWAP branch at all: the plan
    // declared swappable slots and the paste built empty 24x24 boxes.
    const target=n.swapTarget?one.get(n.swapTarget):undefined;
    if(!n.swapTarget)misses.push(n.name+'.swapTarget -> (none nominated; built as a placeholder frame)');
    // DIAGNOSE, then report (#1288) — was the bare name and nothing else, which said neither what the file
    // holds under it nor what to do about it. Composed BYTE-IDENTICALLY to the plugin's node loop: same
    // prefix, same advice, same one consequence clause. That is not tidiness — \`test.ts\`'s parity gate
    // compares the two executors' miss strings for equality, so this is the spelling that gate reads.
    else if(!target)misses.push(n.name+'.swapTarget -> '+n.swapTarget+' ('+swapAdvice(n.swapTarget)+'; '+${JSON.stringify(SWAP_PLACEHOLDER)}+')');
    node=target?target.createInstance():figma.createFrame();
  }/*SWAP_NODE>*/
  else if(n.type==='NESTED_INSTANCE'){
    // A SHARED component the file must already have — the first node type that can fail because of
    // what is absent from the FILE rather than from the plan.
    // NO placeholder frame, and this is the opposite call from INSTANCE_SWAP above deliberately. An
    // unstroked frame in a focus ring's place is invisible and reads as a ring that built fine; a slot's
    // placeholder is a box a designer can still fill. So a missing ring builds NOTHING and says so.
    // #2661 — A FALLBACK-ONLY PREFERENCE first (\`nestPrefer\`): the sibling set's member at the same coordinate when the
    // file has that set, else \`nestTarget\` below with no miss. A set of that name that cannot yield the member is named
    // once the instance is made, and it falls back the same way. Worded byte-identically to the plugin executor's twin.
    let pre=null,preMember=null;
    /*<NEST_PREFER*/if(n.nestPrefer&&n.nestVariant){pre=resolveNestMember(compSets,n.nestPrefer,n.nestVariant,nestVariantMatch,nestVariantMissAdvice);preMember=pre&&!pre.miss?pre.member:null;}/*NEST_PREFER>*/
    const nested=preMember?undefined:one.get(n.nestTarget);
    // A SET the def named a coordinate in (#681). Checked only when the plain-component lookup missed:
    // a component and a set can share a name, and the component needs no coordinate to be unambiguous.
    // THE SET AND ITS MEMBER, resolved together (#1781): out of the named set's own children, never by member
    // name across the file. null = no set of that name; else a member, or a miss to report and build nothing.
    // #1796: \`one\` holds 0 for two plain components of the name, which are not passed over for a set of it; the
    // diagnosis below names them.
    const res=preMember?{member:preMember}:nested===undefined&&n.nestVariant?resolveNestMember(compSets,n.nestTarget,n.nestVariant,nestVariantMatch,nestVariantMissAdvice):null;
    if(res&&res.miss){misses.push(n.name+res.miss);return null;}
    // The MEMBER is instantiated, never the set — Figma has no instance-of-a-set.
    if(res){node=res.member.createInstance();}
    else if(!nested){
      // DIAGNOSE before reporting (#681): a second search, by name across every node type, so the miss
      // can say what is actually in the file. Only on the failure path — the happy path pays nothing.
      // A SET still reaches here only when the plan carried NO coordinate at all (no \`nestVariant\`): since
      // #1330 even a \`nest-exposed\` part projects a default coordinate, so a real def never lands here with
      // a set — this is the defensive path for a coordinate-free plan, which the COMPONENT_SET advice names.
      const other=figma.root.findAll(x=>x.name===n.nestTarget)[0];
      const found=(nested===0?AMB:!other?${JSON.stringify(nestMissAdvice('ABSENT'))}:other.type==='COMPONENT_SET'?${JSON.stringify(nestMissAdvice('COMPONENT_SET'))}:other.type==='INSTANCE'?${JSON.stringify(nestMissAdvice('INSTANCE'))}:${JSON.stringify(nestMissAdvice('OTHER'))}).split(${JSON.stringify(NEST_TARGET_SLOT)}).join(n.nestTarget);
      misses.push(n.name+'.nestTarget -> '+n.nestTarget+' ('+found+')');return null;
    }
    else{node=nested.createInstance();}
    // EXPOSE (#1330), DEFERRED (#1378). A \`nest-exposed\` node carries \`nestExpose\`; the instance must be
    // marked exposed so the nested component's properties surface at the parent's level (Figma exposes them
    // wholesale — the named axes are the engine's public-surface intent, resolved per surface). Guarded on
    // \`nestExpose\`, so a \`nest-fixed\` instance is never marked.
    //
    // The write itself is NOT here, and the comment this replaces is why: it asserted \`isExposedInstance\` is
    // writeable "on a primary instance inside a component/set, which is exactly what a member's nested
    // instance is after combine" — true, and then wrote it during the build, when \`build\` has assembled a
    // detached subtree whose root is still a plain frame. Figma refuses with
    // "Instance must be contained within a component or component set to be exposed." and the whole set dies.
    // So: collected, and written by \`__exposeNow()\` after \`createComponentFromNode\`. Twin of the plugin
    // executor's collector, and the twin is the point — this half was never gated (#1377), so the plugin's
    // round-trip caught the identical defect here only by reading.
    /*<NEST_PREFER_MISS*/if(node&&pre&&pre.miss)misses.push(n.name+'.nestPrefer -> '+n.nestPrefer+' (in this file, but it did not resolve: '+pre.miss.slice(1)+'; made from '+n.nestTarget+' instead)');/*NEST_PREFER_MISS>*/
    if(node&&n.nestExpose&&n.nestExpose.length)__expose.push(node);
    // #2645 — the per-instance overrides, written now: unlike exposure, \`setProperties\` needs no containing component.
    /*__NEST_OVERRIDES__*/
    /*__NEST_ITEM_PREFER__*/
    // THE NESTED INSTANCE'S OWN TEXT (#2317), the plugin executor's twin: \`nestTexts\` names what this instance
    // says instead of its set's default, written as an instance override by property name before \`#id\`.
    /*<NEST_TEXTS*/if(node&&n.nestTexts){const P=node.componentProperties||{},S={};
      for(const k of Object.keys(n.nestTexts)){const key=Object.keys(P).find(x=>x.split('#')[0]===k&&P[x].type==='TEXT');
        if(key)S[key]=n.nestTexts[k];else misses.push(n.name+'.nestTexts.'+k+' -> the nested instance has no TEXT property '+JSON.stringify(k)+'; it keeps its set default');}
      if(Object.keys(S).length){try{node.setProperties(S);}catch(e){misses.push(n.name+'.nestTexts -> REFUSED ('+(e&&e.message?e.message:String(e))+')');}}}/*NEST_TEXTS>*/
  }
  /*<GLYPH*/else if(n.type==='GLYPH'){
    // THE GLYPH (#864). The only node here whose content is GEOMETRY rather than a box, a binding or a
    // nomination — and so also the only one that can build successfully and contain nothing, which is
    // exactly what #864 was: four artboards created without throwing.
    //
    // FIGMA'S OWN SVG IMPORTER, not \`createVector\` + \`vectorPaths\`, and the two measurements behind that
    // are on \`glyphSvg\`. It returns a FRAME sized to the document's artboard with the outline inside, so
    // the node the plan names is the ARTBOARD and the glyph is its child.
    node=figma.createNodeFromSvg(n.glyphSvg);
    // THE READ-BACK THE WHOLE ISSUE TURNS ON, and \`docs/34\`'s trap stated in its own words: asserting
    // "the node has children" passes on an empty group and "a vector exists" passes on a zero-area path.
    // So the quantity is the one a human would check — a VECTOR with a non-zero box — and it is asked of
    // the built subtree rather than of the document we submitted.
    const drawn=(node.findAll?node.findAll(x=>x.type==='VECTOR'):[]).filter(v=>v.width>0&&v.height>0);
    if(!drawn.length)misses.push(n.name+'.glyphSvg -> NO VECTOR (submitted '+n.glyphSvg.length+' chars of SVG; the import produced no outline with area, so the member would be an empty artboard — #864)');
    // THE ARTBOARD, read back too, because an importer is free to size its result to the INK. That is
    // the second half of #864's own class: \`minus\` is 14×2 of drawing on a 24×24 artboard, and a member
    // sized to the drawing stretches non-uniformly into the square its host binds.
    // #3127: at Figma's precision. Width and height are stored as 32-bit floats, so an artboard not exact in binary
    // (a 34.97 × 24 logo) reads a hair off; an exact compare called that ink-sized. The box is the plan's per kind:
    // square for an icon, its own width × 24 for a logo, 32 × 20 for a payment tile. The plugin's twin is \`atArtboard\`.
    if(n.glyphViewBox&&(Math.abs(node.width-n.glyphViewBox[0])>0.001||Math.abs(node.height-n.glyphViewBox[1])>0.001))misses.push(n.name+'.glyphViewBox -> '+n.glyphViewBox[0]+'x'+n.glyphViewBox[1]+' (the imported frame reads '+node.width+'x'+node.height+'; the glyph was sized to its ink rather than to its artboard, so '+(n.glyphViewBox[0]===n.glyphViewBox[1]?'every host binding a square':'a host binding its '+n.glyphViewBox[0]+'x'+n.glyphViewBox[1]+' box')+' would distort it)');
    // SCALE rather than the importer's default, on the OUTLINE and not on the frame. The frame is resized
    // by whoever instances it — a host binds \`size.{size}.icon\` onto its own slot — and a child left at
    // Figma's MIN/MIN constraint keeps the 24px it was drawn at, so a 16px instance would show the
    // top-left corner of the glyph. This is the one property of the import we override.
    for(const v of drawn)v.constraints={horizontal:'SCALE',vertical:'SCALE'};
  }/*GLYPH>*/
  else{node=figma.createFrame();node.clipsContent=n.clipsContent===true;if(n.type==='CONTENT_SLOT')__slots.push([node,n]);}
  node.name=n.name;
  // THE LITERAL GLYPH SIZE (#1340), on a glyph or, since #2380, on the icon INSTANCE an icon-set glyph builds
  // as (image-placeholder's 180px marker). Neither is sized by a host or binds a \`size\` variable, so it stays
  // at its 24px artboard unless resized here: AFTER a glyph's artboard read-back above (which sees the
  // import's own 24px) and BEFORE the bind loop below (no dimension is bound, so the resize is never cleared —
  // resize-then-bind, the #500 order the anatomy gate checks). The outline's SCALE constraints scale the drawn
  // grid to fill it. Twin of the plugin executor's.
  if(n.glyphPx)node.resize(n.glyphPx,n.glyphPx);
  // NODE-VISIBILITY BOOLEAN (#1331): a hidden-by-default part is BUILT hidden, and its \`leading icon\`
  // switch (wired below) toggles it. Carried only when false, so every other node keeps Figma's default.
  if(n.visible===false)node.visible=false;
  // Before ANY dimension binding. See the header note — a locked node keeps only the last of the two. Except a copy that takes
  // its proportion from its component (#6882, \`keepsMainsLock\`). Lockstep with the plugin executor.
  ${UNLOCK_SLOT}
  // HELD for the re-apply after \`claimDefaults\` (#1393/#1567), which detaches the style it touches.
  let sty=null;
  if(n.textStyle){
    const st=styleByName.get(n.textStyle);
    if(!st)misses.push(n.name+'.textStyle -> '+n.textStyle);
    // A node with no text-style setter (a frame, an instance) is a miss, never a throw (#3783). Lockstep with the plugin.
    else if(!node.setTextStyleIdAsync)misses.push(n.name+'.textStyle -> '+n.textStyle+' REFUSED (not a text node)');
    else{
      // The STYLE'S OWN font, loaded before the style is applied. \`setTextStyleIdAsync\` pulls in a
      // family/style pair (\`Inter Semi Bold\`) that need not be the one \`createText\` starts on, and
      // Figma requires a font to be loaded before any text write. Loading here rather than once at the
      // top because the plan is what knows which styles it uses, and a hard-coded \`Inter Regular\`
      // would be a guess about a brand's typography.
      try{await figma.loadFontAsync(st.fontName);}catch(err){misses.push(n.name+'.font -> '+st.fontName.family+' '+st.fontName.style+' REFUSED ('+__cls(err)+': '+(err&&err.message!=null?String(err.message):String(err))+')');}
      await node.setTextStyleIdAsync(st.id);
      sty=st;
    }
  }
  // The PLACEHOLDER, after the style so the copy is set on a node already carrying the right font.
  // Both orders work (measured — the style survives a prior \`characters\` write, and vice versa), so
  // this one is chosen for reading order rather than necessity.
${LITERAL_FONT_SLOT}
  if(typeof n.characters==='string'){
    try{node.characters=n.characters;}catch(err){misses.push(n.name+'.characters -> '+JSON.stringify(n.characters)+' ('+err.message+')');}
    // READ BACK, same discipline as the bindings: a text node that silently kept nothing is exactly
    // the empty-label set this step exists to stop shipping.
    if(node.characters!==n.characters)misses.push(n.name+'.characters -> DISCARDED (set '+JSON.stringify(n.characters)+', reads '+JSON.stringify(node.characters)+')');
  }
  // AFTER the text style, because a text style does not carry it and could not overwrite it — \`TextStyle\`
  // has no alignment field on either axis (#1009, measured against \`@figma/plugin-typings\`). Ordered
  // here anyway so the sequence reads the same as every other text write in this function.
  // WRAPPING LABEL (#1424): auto-height lets a fixed-width text reflow — written only when the plan carries
  // it; \`claimDefaults\` writes WIDTH_AND_HEIGHT on every other TEXT node (#1393). One loop over the two,
  // in this order, because the chunked paste budget (\`SET_CHUNK_BYTES\`) is counted in the bytes of this code.
  for(const k of['textAlignVertical','textAutoResize'])if(n[k])node[k]=n[k];
  /*<EFFECT*/if(n.effectStyle){
    const ef=effectByName.get(n.effectStyle);
    if(!ef)misses.push(n.name+'.effectStyle -> '+n.effectStyle);
    else await node.setEffectStyleIdAsync(ef.id);
  }/*EFFECT>*/
  if(n.layoutMode){
${PLACEMENT_SLOT}
    // The five, in this order — one loop for the chunk byte budget (#1667), \`layoutMode\` first.
    ${GRID_SLOT}for(const k of['layoutMode','primaryAxisAlignItems','counterAxisAlignItems','primaryAxisSizingMode','counterAxisSizingMode'])node[k]=n[k];
    // A ROW THAT WRAPS (#3225), after \`layoutMode\` (Figma wraps a horizontal frame only). Read back. Lockstep with the plugin.
    if(n.layoutWrap){node.layoutWrap=n.layoutWrap;if(node.layoutWrap!==n.layoutWrap)misses.push(n.name+'.layoutWrap -> DISCARDED');}
    // THE MIN-WIDTH FLOOR (#1343a, #1345). Inside the \`layoutMode\` branch because Figma accepts a
    // minimum width only on an auto-layout frame (the schema refuses \`minWidth\` on a layout-less box for
    // the same reason). Written only when the plan carries it, so every other frame is untouched. A floor
    // is never 0 (the schema refuses a non-positive one), so truthiness is the presence test.
    if(n.minWidth)node.minWidth=n.minWidth;if(n.minHeight)node.minHeight=n.minHeight;
    // #1667 reserve beside a pinned icon (\`paddingPx\`), before the children; \`claimDefaults\` keeps it.
    Object.assign(node,n.paddingPx);
  }
  // WRAPPING LABEL (#1424), child-side: a text that FILLS its row's main axis so it reflows rather than
  // overflowing. Settable on any node (outside an auto-layout parent Figma ignores it), written only when
  // the plan carries it — \`claimDefaults\` below writes \`layoutGrow: 0\` on every other node (#1393).
  if(n.layoutGrow)node.layoutGrow=n.layoutGrow;
  // THE ASPECT-RATIO LOCK (#1316). Establish the proportion by resizing, THEN lock, THEN let the bind
  // loop bind the SINGLE nominal dimension — Figma derives the other axis from the lock. Ordered after
  // layoutMode and before the bind loop for that reason: a lock captured from the resized box, and a
  // single dimension bound afterward, so there is no second binding for the lock to evict.
  // A root built at a set width and height (#4392) already has its proportion, and binds neither: locked as it stands.
  /*<ASPECT*/if(n.aspectRatio){if(!n.placementHeight)node.resize(n.aspectRatio,1);node.lockAspectRatio();}
  // A HOSTED INSTANCE'S OWN PROPORTION (#2343 PR 2): the main's ratio, locked, before the height binds.
  if(n.aspectLock){const m=await node.getMainComponentAsync();if(m&&m.height){node.resize(m.width/m.height,1);node.lockAspectRatio();}else misses.push(n.name+'.aspectLock -> no main component to read a proportion from');}/*ASPECT>*/
  // \`wrote\` is what was ACTUALLY set, which is not the same as what the plan declared — a name that
  // does not resolve is skipped below. The read-back iterates this rather than the declaration, so an
  // unresolved name reports its one true cause instead of also claiming Figma discarded a write that
  // was never attempted.
  const wrote=[];
  for(const [prop,varName] of Object.entries(n.bound)){
    const v=byName.get(varName);
    if(!v){misses.push(n.name+'.'+prop+' -> '+varName);continue;}
    node.setBoundVariable(prop,v);
    wrote.push(prop);
  }
  // PAINTS — a fourth API shape. \`setBoundVariableForPaint\` RETURNS a new paint rather than mutating
  // the node, so the result must be assigned back into a fills/strokes ARRAY; forgetting the
  // assignment is a no-op that throws nothing.
  // THE BASE IS THE VARIABLE'S OWN COLOR for this node, black only where nothing resolves (#2468, the plugin's #2379
  // and #2391): the host draws the stored color. A wash's alpha is the paint's opacity; a stop keeps it in its color.
  const __rgb=v=>{try{const c=v.resolveForConsumer(node).value;if(c&&[c.r,c.g,c.b].every(x=>typeof x==='number'))return c;}catch(e){}return null;};
  const paint=(varName,where)=>{
    const v=byName.get(varName);
    if(!v){misses.push(n.name+'.'+where+' -> '+varName);return null;}
    const c=__rgb(v),p={type:'SOLID',color:c?{r:c.r,g:c.g,b:c.b}:{r:0,g:0,b:0}};
    if(c&&typeof c.a==='number'&&c.a<1)p.opacity=c.a;
    return figma.variables.setBoundVariableForPaint(p,'color',v);
  };
  // Same reason as \`wrote\` above: only a paint that was actually assigned can have been discarded.
  const painted={};
  // Every bound paint is OPAQUE — a \`solid-tint\` hover's tint lives in the wash VARIABLE it binds (#1614,
  // #1646), because the host resets a bound paint's opacity whenever Apply Theme rewrites its variable.
  if(n.paints&&n.paints.fills){const p=paint(n.paints.fills,'fills');if(p){node.fills=[p];painted.fills=1;}
  // DECLARED BUT UNRESOLVABLE -> transparent, never Figma's opaque white (#1387, ported #1393). TEXT exempt:
  // \`[]\` is invisible text. Lockstep with the plugin executor's paints branch.
  else if(node.type!=='TEXT')node.fills=[];}
${GRADIENT_SLOT}
${LITERAL_FILL_SLOT}
  if((n.paints&&n.paints.strokes)${LITERAL_STROKE_COND_SLOT}){
    const p=${LITERAL_STROKE_PAINT_SLOT}paint(n.paints.strokes,'strokes');
    // A stroke variable with no strokeWeight paints nothing visible, so the border appearance would
    // bind correctly and render as no border at all.
    // A PER-SIDE weight (#2695, \`strokeEdges\`) counts as written too: the literal would overwrite all four sides.
    // GATED ON \`wrote\` (#1266). A part that declares \`strokeWidth\` has \`strokeWeight\` BOUND a few lines
    // up, and a literal assignment after a binding unbinds it — the border would then be the right paint
    // at a hardcoded 1px, re-theming on color and frozen on width. \`wrote\` rather than \`n.bound\`, because
    // a name that failed to resolve was skipped and still needs the fallback to paint something.
    // BORDER-BOX, as the plan says (#4599, owner decisions Q1 A and Q2 A): \`n.strokeInLayout\` puts a bordered
    // frame's rest weight in layout, as CSS lays out a border, and \`claimDefaults\` writes the same value. The
    // footprint holds across \`appearance\` because an unpainted member binds \`color/border/transparent\` (#5637), so its weight is in layout too; a heavier state draws inside, with the rest
    // weight reserved in \`paddingPx\`. Without the transparent stroke an outline button measures 62 where its
    // filled sibling measures 60 — #503's defect, on the hug axis only (a bound height absorbs the 2px).
    // GATED ON AUTO-LAYOUT, the SECOND executor's copy of the plugin's fix: Figma only ALLOWS this
    // property on an auto-layout frame and THROWS on a \`layoutMode: NONE\` one — and this branch runs on
    // any STROKED node, which since PR-B includes the standalone focus ring (a stroked #1266, absolute,
    // layoutMode-NONE root frame). Unguarded, pasting the ring threw here on the real host and parked it.
    // The border-box motive is moot on an absolute node anyway: with no auto-layout there is no footprint
    // for the stroke to grow. \`&&node.layoutMode\` so an undefined layoutMode (a non-auto-layout frame) is
    // skipped, not compared true against \`'NONE'\`.
    if(p){node.strokes=[p];${CLEAR_EDGE_SLOT}${LITERAL_STROKE_MARK_SLOT}painted.strokes=1;if(!node.strokeWeight&&!['strokeWeight',...__SIDE].some(k=>wrote.indexOf(k)>=0))node.strokeWeight=1;node.strokeAlign='INSIDE';if('strokesIncludedInLayout' in node&&node.layoutMode&&node.layoutMode!=='NONE')node.strokesIncludedInLayout=${IN_LAYOUT_PAINT_SLOT};}
  }
  if(n.descendantFills){
    // The ink lives on the VECTORs INSIDE the node, never on the node itself — a fill on the wrapper is a
    // painted square behind the glyph. True of a swapped instance (a HOST pushing ink down) and true of a
    // \`GLYPH\`, whose wrapper is the artboard Figma's SVG importer returned; one field, one meaning, from
    // whichever side. Verified to survive createComponentFromNode.
    const vecs=node.findAll?node.findAll(x=>/^(VEC|BOO)/.test(x.type)):[];
    if(vecs.length===0)misses.push(n.name+'.descendantFills -> '+n.descendantFills+' (no VECTOR inside this node to paint)');
    for(const vec of vecs){const p=paint(n.descendantFills,'descendantFills');if(p)vec.fills=[p];}
  }
  // READ BACK. The name resolved and the setter did not throw, which is not the same as the binding
  // being there — see the header note. This closes \`misses[]\`'s blind spot generically, so the next
  // silently-discarded write is reported by the paste instead of being found by probing months later.
  // HOST TRUTH (#1332): a bound \`strokeWeight\` reads back on the four PER-SIDE keys, never the scalar
  // (the 2026-09-09 host-truth audit) — so a weight counts as held when EITHER the scalar OR all four
  // per-side keys are present, and a genuinely unbound weight is still reported.
  const got=node.boundVariables||{};
  const held=(prop)=>!!got[prop]||(prop==='strokeWeight'&&__SIDE.every(k=>!!got[k]));
  for(const prop of wrote)
    if(!held(prop))misses.push(n.name+'.'+prop+' -> DISCARDED (resolved, set, not retained)');
  // Paints read back too, and from the ARRAY rather than the node — a paint binding lives on the
  // paint object, so \`boundVariables.fills\` is not where it is.
  const boundPaint=(arr)=>!!(arr&&arr[0]&&arr[0].boundVariables&&arr[0].boundVariables.color);
  /*<NEST_INK*/if(n.nestTextInk){const T=node.findAll?node.findAll(x=>x.type==='TEXT'):[],p=T.length===1&&paint(n.nestTextInk,'nestTextInk');
    if(T.length!==1)misses.push(n.name+'.nestTextInk -> '+n.nestTextInk+' ('+T.length+' texts inside this node, not one)');
    else if(p){T[0].fills=[p];if(!boundPaint(T[0].fills))misses.push(n.name+'.nestTextInk -> DISCARDED (paint set, not retained)');}}/*NEST_INK>*/
  if(painted.fills&&!boundPaint(node.fills))misses.push(n.name+'.fills -> DISCARDED (paint set, not retained)');
  if(painted.strokes&&!boundPaint(node.strokes))misses.push(n.name+'.strokes -> DISCARDED (paint set, not retained)');
${LITERAL_READBACK_SLOT}
  // FLOW CHILDREN FIRST, absolute ones after — two passes, because an absolute child is positioned
  // against its parent's FINAL size and the parent hugs its flow content. Positioning inside one loop
  // would read \`node.width\` mid-append and silently make the result depend on the part's ORDER in the
  // def: correct while the ring is declared last, and quietly wrong the day someone reorders \`children\`.
  const absolutes=[],centered=[];
  // The BOX each centered child is measured on, by part name (#848). Collected in the flow pass because
  // that is where the sibling nodes exist; read in the centering pass after the parent has settled.
  const boxes=new Map();
  for(const c of n.children){
    const kid=await build(c);
    // A NESTED_INSTANCE whose shared component is missing returns null — the child is skipped and the
    // rest of the tree still builds, so the paste reports one precise miss instead of failing whole.
    if(!kid)continue;
    node.appendChild(kid);
    boxes.set(c.name,kid);
    if(c.absoluteInset)absolutes.push([c,kid]);
    if(c.absoluteCenter)centered.push([c,kid]);
    // Zero opacity, written straight rather than bound: a brand does not get to theme a label under a
    // spinner to half-visible. See the plan field's note.
    if(c.zeroOpacity)kid.opacity=0;
    // CROSS-AXIS CHILD FILL (#1503). Applied by the PARENT for the same reason the absolute lifts below are:
    // \`layoutAlign\` is a CHILD's relationship to its parent's auto-layout, and applying it here reaches a
    // nested INSTANCE (a \`nest\` row / label / message) the child neutralizer returns early on. Written only
    // when the plan carries it (a \`crossAxisFill\` part); every other child keeps Figma's \`INHERIT\`. Its
    // main-axis twin \`layoutGrow\` is written here too (#2418, a growing \`nest\`), in lockstep with the plugin
    // executor, where the parent's pass is an instance's only grow write. On this path the generic build write
    // (\`if(n.layoutGrow)node.layoutGrow=…\`) already covers an instance, so this one is redundant and kept for lockstep.
    //
    // And a filling nest's own FIXED mode beside it (#1751): without it a stretched instance hugs — see the
    // plan field. On the SAME line and unguarded (\`Object.assign\` skips an undefined source) because a
    // guard on a line of its own costs 25 bytes in every chunk's shell. (Chosen when the #536 probe grid had to
    // stay one chunk; #1798 replaced that rule with the indivisible-unit headroom and a tested split.)
    ${GRID_CELL_SLOT}if(c.layoutAlign)kid.layoutAlign=c.layoutAlign;if(c.layoutGrow)kid.layoutGrow=c.layoutGrow;Object.assign(kid,c.instanceSizing);
    /*<NEST_FILL*/if(c.nestFill){const L=kid.findAll?kid.findAll(x=>x.type==='FRAME'||x.type==='TEXT'):[];for(const f of c.nestFill){const l=L.find(x=>x.name===f);
      const h=l&&l.visible===false,k=h&&(l.componentPropertyReferences||{}).visible,show=v=>{if(k)kid.setProperties({[k]:v});else l.visible=v;};
      if(l)try{if(h)show(true);try{l.layoutSizingHorizontal='FILL';}finally{if(h)show(false);}}catch(e){misses.push(c.name+'.nestFill.'+f+' -> REFUSED ('+(e&&e.message?e.message:String(e))+')');continue;}
      if(!l||l.layoutSizingHorizontal!=='FILL')misses.push(c.name+'.nestFill.'+f+' -> '+(l?'DISCARDED (set FILL, reads '+l.layoutSizingHorizontal+')':'no such layer inside this instance; a long text in it will not wrap'));}}/*NEST_FILL>*/
${MIN_LINES_SLOT}${MAX_WIDTH_SLOT}
${PIN_LIFT_SLOT}${NEXT_LIFT_SLOT}
  }${GRID_ROWS_SLOT}
  // A CENTERED absolute child (#612's pending spinner with no visual cell to take). Applied by the
  // parent for the same reason the inset ones are — \`layoutPositioning\` only means anything inside an
  // auto-layout parent, and the centering is measured off a box the parent owns.
  /*<CENTERED*/for(const [c,kid] of centered){
    // Written via a variable so this statement is not BYTE-IDENTICAL to the ring's lift above. A test
    // mutates that one by string-replacing \`kid.layoutPositioning='ABSOLUTE';\` — and \`String.replace\`
    // with a string pattern replaces only the FIRST occurrence, so a duplicated statement here silently
    // stole the mutation and the ring's own gate went green while unmutated. Caught by that gate failing
    // when this loop was added; keep them textually distinct.
    const lift='ABSOLUTE';kid.layoutPositioning=lift;
    // THE BOX THE CENTERING IS MEASURED ON (#848). The part named in \`absoluteCenterOn\` when it is
    // there, the parent otherwise. Centering on the PARENT is right only if the overlaid part is itself
    // centered in it, and at \`leading=false, trailing=true\` the label is not: the trailing cell holds the
    // right side, so the label sits left of center and a spinner centered on the container landed 12px
    // right of the text it stands in for. Read LIVE, after the flow pass, because the label's width is
    // the designer's text and only Figma knows it.
    let on;/*<CENTER_ON*/on=c.absoluteCenterOn?boxes.get(c.absoluteCenterOn):undefined;
    // A named box that is not in the tree is REPORTED, not silently swapped for the parent — falling
    // back would reproduce the exact off-center spinner this field exists to fix, and do it quietly.
    if(c.absoluteCenterOn&&!on)misses.push(c.name+'.absoluteCenterOn -> '+c.absoluteCenterOn+' (not built; centered on the parent instead, so it will sit off-center wherever that part is not itself centered — #848)');/*CENTER_ON>*/
    // NOT resized: unlike the ring, a centered overlay keeps its own square size — the \`size\` binding
    // is already on it, and \`resize\` would CLEAR that binding (the comment on the ring's resize says
    // so, and there it is safe only because an absolute part binds no dimensions).
    // \`x\`/\`y\` are PARENT-relative, and so is a sibling's \`x\`/\`y\` — so the sibling's offset carries
    // straight into the arithmetic with no coordinate conversion.
    if(on){kid.x=on.x+(on.width-kid.width)/2;kid.y=on.y+(on.height-kid.height)/2;}
    else{kid.x=(node.width-kid.width)/2;kid.y=(node.height-kid.height)/2;}
    // Centered on both axes so the spinner stays over the label's middle when a designer resizes the
    // variant. STRETCH would distort it; CENTER is the constraint that matches the geometry. A glyph that
    // scales with its aspect-locked parent (#2345, \`absoluteScale\`) takes SCALE instead, keeping its fraction.
    const k=c.absoluteScale?'SCALE':'CENTER';kid.constraints={horizontal:k,vertical:k};
    // READ BACK, same discipline as the ring's. A centered child that quietly stayed in the flow ADDS a
    // cell — which is the precise defect this whole mechanism exists to prevent, so it must not fail
    // silently: the button would grow by the spinner's cell exactly as it did before #612.
    if(kid.layoutPositioning!=='ABSOLUTE')misses.push(c.name+'.layoutPositioning -> DISCARDED (set ABSOLUTE, reads '+kid.layoutPositioning+'; the spinner would take a cell and the button would grow on pending)');
  }/*CENTERED>*/
${CORNER_SLOT}${FIRST_LINE_SLOT}${FOOT_SLOT}  // Applied by the PARENT, because every fact here is about the child's relationship to it:
  // \`layoutPositioning\` is only meaningful inside an auto-layout parent, and the parent's size is what
  // the inset is measured from.
  /*<ABSOLUTES*/for(const [c,kid] of absolutes){
    const v=byName.get(c.absoluteInset);
    if(!v){misses.push(c.name+'.absoluteInset -> '+c.absoluteInset);continue;}
    kid.layoutPositioning='ABSOLUTE';
    // The VALUE, read from the variable, because \`x\`/\`y\` accept no binding — the one place in this
    // payload where a resolved number is written instead of a binding, and the reason the plan carries a
    // name rather than a number (the plan stays brand-invariant; the freeze happens here, per file).
    // \`resolveForConsumer\` rather than reading \`valuesByMode\`: the value is itself an ALIAS to a
    // dimension primitive, and the raw map hands back a VARIABLE_ALIAS object rather than a number.
    const gap=v.resolveForConsumer(kid).value;
    if(typeof gap!=='number'){misses.push(c.name+'.absoluteInset -> '+c.absoluteInset+' not a number');continue;}
    // THE STROKE THE GAP HAS TO CLEAR (#801). \`strokeAlign\` is INSIDE above — correct for a border,
    // since a stroke outside would grow the auto-layout footprint — so the nested ring draws its own
    // stroke back inward across the gap. At 2px offset and a 2px ring the outer edge lands exactly on the
    // host's border: gap ZERO, which is the position WCAG 1.4.11 exists to forbid. So the coordinate is
    // \`gap + strokeWidth\` and only the GAP is the design value. Absent means the nested component draws
    // nothing inside its bounds, which is right for any absolute part that is not a ring.
    let inset=gap;
    if(c.absoluteStrokeInset){
      const sv=byName.get(c.absoluteStrokeInset);
      if(!sv)misses.push(c.name+'.absoluteStrokeInset -> '+c.absoluteStrokeInset+' (#801)');
      else{
        const sw=sv.resolveForConsumer(kid).value;
        if(typeof sw!=='number')misses.push(c.name+'.absoluteStrokeInset -> '+c.absoluteStrokeInset+' not a number (#801)');
        else inset=gap+sw;
      }
    }
    // CLEAR THE INHERITED NOMINAL SIDE (#1388, #1290's prediction). The nested component's root binds
    // width AND height to its \`nominal-side\` (\`size.md.height\`, present only so it builds alone), and an
    // INSTANCE inherits that binding. \`resize\` clears the bindings this payload set but not one inherited
    // through an instance — so without this the ring carries a stale \`size/md/height\` binding that agrees
    // with the resized box only by coincidence on a \`size=small\` host (28 + 2×4 = 36 = md height) and
    // decouples the moment a brand moves its density or size ladder. Cleared BEFORE the resize; the ring's
    // own \`strokeWeight\` binding is left alone (its brand stroke, not a dimension the host overwrites).
    kid.setBoundVariable('width',null);kid.setBoundVariable('height',null);
    // Grown on every side by the full coordinate: the ring is 2×inset larger than the parent and starts
    // at -inset, which leaves \`gap\` of visible background once the stroke is drawn inward.
    // \`resize\` is safe HERE and nowhere else in this payload: it clears dimension bindings, and an
    // absolute part binds none (its size IS the parent's, so \`bound\` is empty by construction — gated).
    kid.resize(node.width+inset*2,node.height+inset*2);
    kid.x=-inset;kid.y=-inset;
    // CONCENTRIC RADIUS (#1388): the ring sits \`inset\` outside its host on every side, so its corner
    // radius must be the host's grown by that same \`inset\` — else the straight run of a radius-0 ring cuts
    // across the host's rounded corner. Read the host's four corners (a bound radius reads back resolved)
    // and add \`inset\`, per-corner because the host binds them per-corner (the scalar reads \`mixed\`). One
    // formula, three cases: a radius-0 host → \`inset\` (a rounded-rect ring, not a hard square); a full-round
    // host (radio, radius ≥ half its side) → \`host + inset ≥ ringSide/2\`, which Figma clamps to a circle;
    // an ordinary rounded host stays concentric at the constant gap. Frozen at paste like \`x\`/\`y\`/inset.
    for(const corner of ['topLeftRadius','topRightRadius','bottomLeftRadius','bottomRightRadius']){
      const hostR=node[corner];
      if(typeof hostR==='number')kid[corner]=hostR+inset;
    }
    // STRETCH on both axes so the ring tracks its target when a designer resizes a variant. Without it
    // the ring keeps the size it was pasted at and widening the button leaves it behind — silently,
    // because it looks correct at the one size it was built.
    kid.constraints={horizontal:'STRETCH',vertical:'STRETCH'};
    // READ BACK, the same discipline as every other setter here. \`layoutPositioning\` is rejected on a
    // child of a non-auto-layout parent, and an absolute child that quietly stayed in the flow ADDS a
    // cell to the row — the one thing the ring must not do to its host's geometry.
    if(kid.layoutPositioning!=='ABSOLUTE')misses.push(c.name+'.layoutPositioning -> DISCARDED (reads '+kid.layoutPositioning+'; the ring takes a cell)');
  }/*ABSOLUTES>*/
${FOOT_PLACE_SLOT}  // #1393 — AND IT HAS TO BE LAST: every write above declares something; this declares nothing else was.
${PIN_SLOT}${NEXT_SLOT}${INSET_SLOT}
  claimDefaults(node,n,'created');
  // RE-APPLY THE TEXT STYLE, because \`claimDefaults\`' \`paragraphSpacing\`/\`leadingTrim\` just detached it
  // (#1567, host-measured). No \`loadFontAsync\`: the style's font was loaded above, in this same run.
  // One miss either way — a refused re-apply and a silently dropped one leave the same unstyled node.
  if(sty){let e='';try{await node.setTextStyleIdAsync(sty.id);}catch(err){e=' ('+err.message+')';}if(node.textStyleId!==sty.id)misses.push(n.name+'.textStyle -> '+sty.name+' DISCARDED after the #865 defaults, reads '+(node.textStyleId||'no style')+e);}
  // The IMPORTED subtree: \`createNodeFromSvg\` bypasses \`createFrame()\`, so its inner nodes are claimed too,
  // in 'imported' mode (fills, strokes and constraints there are the glyph's own).
  /*<GLYPH_CLAIM*/if(n.type==='GLYPH'&&node.findAll){const ops=(n.glyphSvg||'').match(/<path\\b[^>]*>/g)||[];let vi=0;for(const d of node.findAll(()=>true)){let op;if(d.type==='VECTOR'){const e=ops[vi++];const mm=e&&/\\sopacity="([0-9.]+)"/.exec(e);op=mm?Number(mm[1]):1;}claimDefaults(d,n,'imported',op);}}/*GLYPH_CLAIM>*/
  return node;
};`;

/**
 * DECLARE the component properties on a live set. Expects `set`, `PROPS`, `one` (#1796) and `misses`
 * in scope; leaves `propIds`.
 *
 * Shared by the single-shot and the CHUNKED payload for the same reason `PAYLOAD_PREAMBLE` is shared,
 * and with more at stake: every hard-won detail below (the id must come from *after* the combine, an
 * INSTANCE_SWAP default must be a node id, a refusal must not kill the paste) is a line a second copy
 * would silently lose while passing every offline check.
 *
 * #1574 — THE PLUGIN EXECUTOR RE-RESOLVES ITS SET HANDLE BEFORE EACH `addComponentProperty`; THIS PATH
 * DOES NOT, AND THAT IS NOT AN OVERSIGHT. The plugin holds one `set` handle across a whole 648-member
 * build and hundreds of host yields, and the live `button-neutral` reached the file with one TEXT property,
 * both `INSTANCE_SWAP` properties absent and zero references on 432 members. This path has no comparable
 * window: the chunked payload re-resolves the set off the page at the top of EVERY chunk (`SET_NAME`
 * `findOne`, the same lookup the plugin's fix adds) so its handle is at most one chunk old, and the
 * single-shot payload runs combine → declare with no yield between them and binds `set` as a `const`.
 * The two REPORTING halves of the fix are ported, because those are about what a failure says rather than
 * when a handle was read: the completeness read-back no longer gates on `propIds` (see
 * `PAYLOAD_PROP_READBACK`) and the UNREADABLE miss now names its own consequence.
 */
const PAYLOAD_DECLARE_PROPS = `// COMPONENT PROPERTIES (#487 step 6). On the SET, and only after combining — measured, not read:
// \`addComponentProperty\` on a member throws "Can only set component property definitions on a product
// component", so there is no per-variant path to fall back to. Declaring before the combine works via
// the standalone-component route and the ids are then REWRITTEN by \`combineAsVariants\` (\`children#103:19\`
// became \`children#103:21\`), which is a second reason to do it after: an id captured before the combine
// is stale by the time a reference needs it.
// SKIP BY NAME, exactly as the chunked path skips members it already built — and for a sharper reason.
// Measured live: re-declaring an existing property does NOT throw. Figma silently creates a SECOND
// property (\`leadingVisual2#113:102\`) and hands back an id whose own name does not match the key it just
// made (\`leadingVisual#113:102\`). So a re-pasted final chunk would double every property and wire the
// refs to the copies, orphaning the originals — a corrupted panel reported as a clean paste. A property
// that is already present with the right type is REUSED; its id is what the refs need anyway.
let declared={};
// The catch is empty: an unreadable set was already reported as UNREADABLE above.
try{declared=set.componentPropertyDefinitions||{};}catch(err){}
const byBareName=new Map();
for(const k of Object.keys(declared))if(declared[k].type!=='VARIANT')byBareName.set(k.split('#')[0],k);
const propIds=new Map();
/*__SLOT_NAMES__*/for(const p of PROPS){
  const already=byBareName.get(p.name);
  if(already){
    if(declared[already].type===p.type){propIds.set(p.name,already);continue;}
    misses.push('property '+p.name+' -> ALREADY on the set as '+declared[already].type+' but this paste declares '+p.type+' (left alone; declaring it again would silently create a second property called '+p.name+'2)');
    continue;
  }
  // A SLOT is declared by its node and merged by name at the combine (#2417); one not on the set was never made.
  if(p.type==='SLOT'){misses.push('property '+p.name+" -> SLOT not on the set (no member's slot was made, so the combine had none to merge; see the slot misses above)");continue;}
  let def;
  if(p.type==='INSTANCE_SWAP'){
    // Figma demands a NODE ID here. \`key\`, \`''\`, \`null\` and \`undefined\` are each rejected with
    // "Property value is incompatible with component property type" — so an unresolvable target is not
    // a missing default, it is a property that cannot be created at all.
    const target=one.get(p.swapTarget);
    // "not found" was the wrong claim for three of the four states this reaches (#1288): a set, an instance
    // and a frame of that name are all FOUND. The consequence clause is the property loop's own — the slot
    // is not swappable at all, where the node loop above leaves a box a designer can still fill.
    if(!target){misses.push('property '+p.name+' -> swap target '+p.swapTarget+' ('+swapAdvice(p.swapTarget)+'; '+${JSON.stringify(SWAP_NO_PROPERTY)}+')');continue;}
    def=target.id;
  }else def=p.default;
  try{propIds.set(p.name,set.addComponentProperty(p.name,p.type,def));}
  catch(err){misses.push('property '+p.name+' -> '+p.type+' REFUSED ('+err.message+')');}
}`;

/**
 * NATIVE SLOT CONSTRAINTS (#2646), the paste twin of the plugin executor's pass of the same name: each SLOT property
 * that declares constraints gets them, its preferred def ids resolved to the sets built under them, any not built named
 * in the same words. Expects `set`, `PROPS`, `propIds` and `misses`. Shipped only in a payload whose properties declare
 * some (`hasSlotConstraints`), the `MIN_LINES_SLOT` budget decision again, so unlike the plugin's pass a re-paste does
 * not clear constraints an earlier paste set and the def has since dropped; the plugin's Update does.
 */
const PAYLOAD_SLOT_SETTINGS = `// #2646 — NATIVE SLOT CONSTRAINTS on each SLOT property; a preferred def not in this file is named, never dropped.
for(const p of PROPS){if(p.type!=='SLOT'||(!p.slotSettings&&!p.preferred&&!p.preferredWhenBuilt))continue;const key=propIds.get(p.name);if(!key)continue;
const pv=[];const opt=p.preferredWhenBuilt||[];const ids=(p.preferred||[]).concat(opt);if(ids.length){const sets=figma.root.findAllWithCriteria({types:['COMPONENT_SET']});const singles=figma.root.findAllWithCriteria({types:['COMPONENT']});
for(const id of ids){const asSet=sets.filter(x=>x.name===id);const named=asSet.length?asSet:singles.filter(x=>x.name===id);
if(named.length===1&&named[0].key){pv.push({type:asSet.length?'COMPONENT_SET':'COMPONENT',key:named[0].key});continue;}
if(!named.length&&opt.includes(id))continue;
misses.push(named.length>1?'property '+p.name+'.preferred -> '+id+' (found '+named.length+' components named '+id+'; not offered in the slot. Rename or remove the stale copy, then rebuild)':named.length===1?'property '+p.name+'.preferred -> '+id+' (the set carries no key on this host; not offered in the slot)':'property '+p.name+'.preferred -> '+id+' (not in this file — build '+id+' first, then rebuild this one; until then the slot does not offer it)');}}
const ss=p.slotSettings||{};const only=ss.allowPreferredValuesOnly===true&&pv.length>0;
if(ss.allowPreferredValuesOnly&&!only)misses.push('property '+p.name+'.slotSettings.allowPreferredValuesOnly -> WRITTEN false (none of its preferred sets is in this file, and preferred-only with nothing preferred would flag every child)');
const w={minChildren:ss.minChildren!=null?ss.minChildren:null,maxChildren:ss.maxChildren!=null?ss.maxChildren:null,allowPreferredValuesOnly:only,displayEmptyByDefault:ss.displayEmptyByDefault===true};
try{set.editComponentProperty(key,{slotSettings:w,preferredValues:pv});}catch(err){misses.push('property '+p.name+'.slotSettings -> REFUSED ('+(err&&err.message?err.message:String(err))+')');continue;}
let b;try{b=(set.componentPropertyDefinitions||{})[key];}catch(e){b=undefined;}const bs=(b&&b.slotSettings)||{};
const g={minChildren:bs.minChildren!=null?bs.minChildren:null,maxChildren:bs.maxChildren!=null?bs.maxChildren:null,allowPreferredValuesOnly:bs.allowPreferredValuesOnly===true,displayEmptyByDefault:bs.displayEmptyByDefault===true};const gk=((b&&b.preferredValues)||[]).map(v=>String(v.key));
if(JSON.stringify(g)!==JSON.stringify(w)||JSON.stringify(gk)!==JSON.stringify(pv.map(v=>v.key)))misses.push('property '+p.name+'.slotSettings -> NOT KEPT (wrote '+JSON.stringify(w)+' with '+pv.length+' preferred; the set holds '+JSON.stringify(g)+' with '+gk.length+')');}`;
// #4164 (owner decision A) — the plugin executor's twin is the ICON SWAPS pass in `apps/plugin/src/write-components.ts`.
const PAYLOAD_ICON_SWAPS = `// #4164 — ICON SWAPS: every icon component the file holds but the placeholder is a swap's preferred value, offered first; none is a named miss.
{const isw=PROPS.filter(p=>p.type==='INSTANCE_SWAP'&&p.preferIcons===true);if(isw.length){const all=figma.root.findAllWithCriteria({types:['COMPONENT']});
for(const p of isw){const key=propIds.get(p.name);if(!key)continue;const prefix=p.swapTarget.slice(0,p.swapTarget.indexOf('/')+1);const by=new Map();
for(const c of all)if(c.name.startsWith(prefix))by.set(c.name,(by.get(c.name)||[]).concat([c]));const names=[...by.keys()].filter(n=>n!==${JSON.stringify(ICON_PLACEHOLDER)}).sort();const twice=names.filter(n=>by.get(n).length>1);
const pv=names.filter(n=>by.get(n).length===1&&by.get(n)[0].key).map(n=>({type:'COMPONENT',key:by.get(n)[0].key}));
if(twice.length)misses.push('property '+p.name+'.preferred -> '+twice.length+' icon name(s) held by more than one component ('+twice.slice(0,3).join(', ')+'; not offered in the swap. Rename or remove the stale copies, then rebuild)');
if(!pv.length){if(!by.size)misses.push('property '+p.name+'.preferred -> no '+prefix+'* component in this file (build the icons first, then rebuild this one; until then the swap lists no icons first)');continue;}
try{set.editComponentProperty(key,{preferredValues:pv});}catch(err){misses.push('property '+p.name+'.preferred -> REFUSED ('+(err&&err.message?err.message:String(err))+')');continue;}
let b;try{b=(set.componentPropertyDefinitions||{})[key];}catch(e){b=undefined;}const gk=((b&&b.preferredValues)||[]).map(v=>String(v.key));
if(JSON.stringify(gk)!==JSON.stringify(pv.map(v=>v.key)))misses.push('property '+p.name+'.preferred -> NOT KEPT (wrote '+pv.length+' icons; the set holds '+gk.length+')');}}}`;
/** Does any INSTANCE_SWAP in a set prefer the core icons (#4164)? Gates `PAYLOAD_ICON_SWAPS` into a payload. */
export const hasIconSwaps = (props: readonly FigmaPropertyPlan[]): boolean => props.some((p) => p.type === 'INSTANCE_SWAP' && p.preferIcons === true);
/** #5577 — the paste twin of the plugin executor's slot rename: Figma names a slot's property for its layer, so one the
 *  plan names otherwise (`layer`) is renamed in place. A second one, which a re-paste of a deleted member adds, is named as
 *  a miss; the plugin's Update merges it. Placed
 *  inside `PAYLOAD_DECLARE_PROPS`, after its guarded read of the definitions (an unreadable set reaches here with none)
 *  and before its loop, which then finds the property under its planned name. Kept short: the last chunk is pinned (#2884). */
const PAYLOAD_SLOT_NAMES = `for(const p of PROPS){const b=byBareName.get(p.layer);if(b)try{if(byBareName.has(p.name))throw Error('a second slot property');const k=set.editComponentProperty(b,{name:p.name});byBareName.set(p.name,k);declared[k]=declared[b];}catch(e){misses.push('property '+p.layer+' -> NOT RENAMED '+p.name+' ('+e.message+')');}}
`;
/** Does any SLOT property's name differ from its layer's (#5577)? Gates `PAYLOAD_SLOT_NAMES` into a payload. */
const hasSlotNames = (props: readonly FigmaPropertyPlan[]): boolean => props.some((p) => p.type === 'SLOT' && p.layer !== undefined);
const declarePropsFor = (props: readonly FigmaPropertyPlan[]): string => PAYLOAD_DECLARE_PROPS.replace('/*__SLOT_NAMES__*/', () => (hasSlotNames(props) ? PAYLOAD_SLOT_NAMES : ''));
/** #5789 — the wiring, reading a part by its name or, on a slot the rename above gave the arrow, by its property's: Figma names a
 *  slot's layer for its property. The plugin's twin is `layerPart` in `findOwnPart`. Only a set with such a slot carries it. */
const wireRefsFor = (props: readonly FigmaPropertyPlan[]): string => (hasSlotNames(props)
  ? PAYLOAD_WIRE_REFS.replace('findOne(x=>x.name===name&&', () => "findOne(x=>(x.name===name||x.type==='SLOT'&&x.name==='↳ '+name)&&") : PAYLOAD_WIRE_REFS);
/** Does any SLOT property in a set declare constraints (#2646)? Gates `PAYLOAD_SLOT_SETTINGS` into a payload. */
export const hasSlotConstraints = (props: readonly FigmaPropertyPlan[]): boolean =>
  props.some((p) => p.type === 'SLOT' && (p.slotSettings !== undefined || p.preferred !== undefined || p.preferredWhenBuilt !== undefined));

/**
 * WIRE the part→property references, per member, then read every one back. Expects `set`, `REFS`, `PROPS`
 * (for each TEXT property's DECLARED default — #1567's drift check), `propIds` and `misses`; leaves
 * `wiredRefs`.
 *
 * #1567 — THIS SEAM CARRIED TWO POST-WIRE RE-ASSERTS AND BOTH RESTED ON A MODEL THE HOST DISPROVED. The model
 * (#1513/#1514): wiring `componentPropertyReferences.characters` makes Figma adopt the set-level TEXT property's
 * one `defaultValue` onto the node, discarding `build`'s per-coordinate copy (#1018 `byVariant`) and detaching
 * the applied `textStyleId`. So this path re-asserted each member's own caption and style after wiring, the
 * plugin executor did the same, and a parity gate held them in lockstep. Measured on the host (2026-09-22,
 * Figma console) neither half holds:
 *
 *   • THE BIND DETACHES NO STYLE. What detaches `textStyleId` is writing `paragraphSpacing`, `leadingTrim`,
 *     `fontSize`, `fontName`, `lineHeight`, `letterSpacing` or `textCase` — even to the value the node already
 *     holds — so the re-apply here was repairing nothing. Both executors' `claimDefaults` (#865; the paste
 *     twin since #1393) write two of the seven, unguarded, on every TEXT node after the style, and each
 *     re-applies the style at THAT source, in `build`, rather than at this seam.
 *   • A BOUND NODE'S `characters` IS A VIEW ONTO THE PROPERTY, NOT A COPY. Reading it returns that one
 *     `defaultValue`; WRITING it writes THROUGH to the property, so every sibling bound to it immediately reads
 *     the new value. The re-assert was therefore not restoring four captions — it was overwriting one shared
 *     cell four times, leaving the LAST member's string on the whole set. Live, all four `field-message`
 *     statuses rendered "All set.", which is `status=success`, wired last: the fix made the symptom worse and
 *     the read-back could not see it, because it compared the value it had just written against the node it had
 *     just written to (docs/34).
 *
 * A component set holds ONE default per TEXT property, so a per-member caption behind a bound part is not
 * expressible on this host. Whether `field-message`'s `text` should keep its `characters` reference (one shared,
 * instance-overridable caption) or drop it (four authored captions, no property) is a change to the def's
 * declared API and therefore the owner's call — see `docs/00-progress.md`. Until it is taken, this path REPORTS
 * the collapse by name, once per part, and writes nothing, exactly as `write-components.ts` does; the two
 * wordings are compared as strings at the parity gate.
 *
 * The in-payload comments are kept SHORT for this change on purpose: the payload ships to a designer's console
 * and counts against the per-chunk byte budget (a full narrative here pushed `icon-button` from 11 chunks to
 * 12). What the pasted script needs is the rule it follows; the history belongs to whoever edits this emitter.
 */
const PAYLOAD_WIRE_REFS = `// WIRE the references, per MEMBER. They do NOT propagate: setting one on the first variant left every
// sibling's \`componentPropertyReferences\` empty, so a set wired once looks correct on the variant a
// designer happens to inspect and is inert on the other twenty.
// PER-MEMBER OVERRIDES (#1203). \`REFS\` is deduped by part, but an overlay part — the pending spinner —
// takes whichever visual cell its member has, so its property is \`leadingVisual\` on some members and
// \`trailingVisual\` on others (#848). \`REF_OVERRIDES\` carries the members whose per-member prop differs
// from the deduped entry, keyed member -> part, and the wire below reads the member's OWN prop/field
// where one exists. This is the paste-path half of #1202, which fixed \`applyComponentPlan\` the same way
// (its \`refByMember\`); the two executors now wire the same property, gated at the parity gate.
const refOv=new Map();
// Keyed member -> part+field (#1331): one part can carry two refs (a swap + a node-visibility boolean), so
// a part-only key would hand the visible ref the swap's override and vice versa.
for(const o of REF_OVERRIDES){let m=refOv.get(o.member);if(!m){m=new Map();refOv.set(o.member,m);}m.set(o.part+'|'+o.field,o);}
// #1428 — a member's OWN part by name, EXCLUDING any node INSIDE a nested INSTANCE. A def that COMPOSES
// other components (select nests field-label AND field-message, both carrying a \`text\` part — colliding
// with select's own value \`text\`) has same-named nodes inside those instances; a bare \`findOne\` crosses
// that boundary and returns one, a sublayer of ANOTHER component that cannot hold this set's reference —
// Figma throws "Could not create a new component property reference". A referenced part is always the
// member's own layer (Figma forbids referencing a nested instance's internals), so rejecting an
// instance-internal match by ancestry only ever drops the WRONG node. Routed THROUGH \`findOne\` so the
// search is scoped, not replaced. The plugin executor's \`findOwnPart\` is the same fix; the two must stay
// in lockstep or the parity gate diverges.
const inInst=(node,stop)=>{for(let p=node.parent;p&&p!==stop;p=p.parent)if(p.type==='INSTANCE')return true;return false;};
const findOwnPart=(member,name)=>member.findOne(x=>x.name===name&&!inInst(x,member));
// #1567 — EVERY MEMBER BOUND TO ONE TEXT PROPERTY SHOWS THAT PROPERTY'S SINGLE DEFAULT, so a per-member
// caption is not expressible and this reports the collapse rather than writing. Captured BEFORE any reference
// is wired, from the live built nodes (a chunk's \`PLANS\` holds only its own slice), and read only to COUNT the
// distinct captions the one default swallows. Excludes nested-instance internals (\`inInst\`).
const textCap=new Map();
for(const member of set.children)for(const n of [member].concat(member.findAll(()=>true)))if(n.type==='TEXT'&&!inInst(n,member))textCap.set(member.name+'|'+n.name,{chars:n.characters});
// #1567 — the DECLARED default of each TEXT property, by property id, and the parts whose collapse has
// already been reported (once per part, not once per member — the collapse is a fact about the property).
const declaredDefault=new Map();
for(const p of PROPS)if(p.type==='TEXT'&&propIds.get(p.name))declaredDefault.set(propIds.get(p.name),p.default);
const capDone=new Set();
const wiredRefs=[];
// #1568 — references the wire loop could not place, retried ONCE after a host yield. See the pass below.
const deferredRefs=[];
for(const member of set.children){
  const own=refOv.get(member.name);
  for(const r of REFS){
    const node=findOwnPart(member,r.part);
    // An optional part absent from THIS variant builds no node, so there is nothing to wire — the
    // legitimate case, not an error. \`planSetProperties\` only ever declares a property some node
    // references, so a part missing everywhere would leave the property undeclared instead.
    if(!node)continue;
    // The member's own prop/field where it diverges from the deduped entry, else the deduped one.
    const o=own&&own.get(r.part+'|'+r.field);
    const field=o?o.field:r.field;
    const prop=o?o.prop:r.prop;
    const id=propIds.get(prop);
    // No id: the property itself failed above and already reported its own cause.
    if(!id)continue;
    try{
      node.componentPropertyReferences=Object.assign({},node.componentPropertyReferences||{},{[field]:id});
      wiredRefs.push([member.name,r.part,field,id]);
    // #1568 — DEFER rather than report: a refusal here can be TRANSIENT and clear on its own. The miss moves
    // to the retry pass below, which names the property ACTUALLY attempted (\`prop\`), not the deduped
    // \`r.prop\` — on a spinner member wiring \`leadingVisual\` a deduped name would misreport
    // \`trailingVisual\` (the write-components nit #1204's review caught, applied to this executor too).
    }catch(err){deferredRefs.push({member:member.name,part:r.part,field:field,id:id,prop:prop,cause:err.message});}
  }
}
// #1568 — ONE retry, after ONE host yield, for every reference the loop could not place. Re-resolves the part
// rather than reusing the handle, so a refusal that WAS an identity change is covered by the same pass. Inert
// when nothing was deferred.
if(deferredRefs.length){
  await new Promise(r=>setTimeout(r,0));
  for(const d of deferredRefs){
    const lm=set.children.find(c=>c.name===d.member);
    const live=lm?findOwnPart(lm,d.part):null;
    if(live){
      try{
        live.componentPropertyReferences=Object.assign({},live.componentPropertyReferences||{},{[d.field]:d.id});
        wiredRefs.push([d.member,d.part,d.field,d.id]);
        continue;
      // Still refused after the yield: report the ORIGINAL cause below, as the wire loop would have.
      }catch(err){}
    }
    misses.push('ref '+d.member+'/'+d.part+'.'+d.field+' -> '+d.prop+' ('+d.cause+')');
  }
}
// READ BACK every reference. Figma throws on a reference naming an unknown property, so this covers the
// other direction — a reference the setter ACCEPTED and did not retain, the same blind spot \`misses\`
// had for variable bindings before #503.
for(const [mName,part,field,id] of wiredRefs){
  const member=set.children.find(c=>c.name===mName);
  // #1428: read back the member's OWN part, not a nested twin.
  const node=member?findOwnPart(member,part):null;
  // #1567 — REPORT the caption collapse, once per part, and write NOTHING. More than one distinct caption at
  // this part means the property's ONE default swallows all but one, with no host mechanism to keep them apart.
  if(field==='characters'&&node&&!capDone.has(part)){
    const seen=new Set();
    for(const m of set.children){const c=textCap.get(m.name+'|'+part);if(c&&typeof c.chars==='string')seen.add(c.chars);}
    if(seen.size>1){
      capDone.add(part);
      misses.push('text '+part+'.characters -> COLLAPSED ('+seen.size+' distinct captions are declared across this set\\'s members ['
        +[...seen].map(s=>JSON.stringify(s)).join(', ')+'], and a set-level TEXT property holds ONE default that every bound member '
        +'displays; all of them will read '+JSON.stringify(declaredDefault.get(id))+'. Writing per member would overwrite that shared '
        +'default, so the last member written would reach all of them. Resolving this means either dropping the characters reference '
        +'for this part or settling on one caption — a change to the def\\'s declared properties)');
    }
  }
  const got=node&&node.componentPropertyReferences?node.componentPropertyReferences[field]:undefined;
  if(got!==id)misses.push('ref '+mName+'/'+part+'.'+field+' -> DISCARDED (set '+id+', reads '+got+')');
}
// #1567 — INDEPENDENTLY, whether each TEXT property still holds the default it was DECLARED with. Reads
// \`componentPropertyDefinitions\` off the SET, fresh, after the whole wire phase — a different object at a
// later time than anything written above, which is the point (docs/34). Wrapped because Figma throws reading
// definitions off a set with duplicate member names, a condition already reported upstream.
if(declaredDefault.size){
  let finalDefs=null;
  try{finalDefs=set.componentPropertyDefinitions;}catch(err){}
  if(finalDefs)for(const [pid,want] of declaredDefault){
    const cur=finalDefs[pid]?finalDefs[pid].defaultValue:undefined;
    if(cur!==want)misses.push('property '+pid+'.default -> DRIFTED (declared '+JSON.stringify(want)+', the set now holds '+JSON.stringify(cur)
      +'; every member bound to this property displays the set\\'s value, so all of them show the second string)');
  }
}`;

/**
 * READ BACK the component properties. Expects `set`, `PROPS`, `propIds` and `defs` (the definitions
 * already read off the set); leaves `bare` and `propMiss`.
 *
 * #1574 — THE FIRST CHECK'S EXPECTED SET IS `PROPS`, NOT `propIds`. It read
 * `propIds.has(p.name)&&!bare.has(p.name)` — gated on this payload's own record of what it SUCCEEDED in
 * declaring, so a property that was never created was excluded from the completeness check by the very
 * failure the check exists to find (`docs/34` shape 1). `propIds` now only chooses which sentence.
 */
const PAYLOAD_PROP_READBACK = `// READ BACK the component properties. Two failures live here that nothing else in this payload sees.
const propMiss=[];
// ONE: a DUPLICATE name is accepted silently and RENAMED — declaring \`children\` twice produced
// \`children\` and \`children2\`, no throw. So the check is that each declared name came back verbatim
// (the \`#nodeId\` suffix stripped), not that the count matches.
const bare=new Map();
for(const k of Object.keys(defs))if(defs[k].type!=='VARIANT')bare.set(k.split('#')[0],k);
for(const p of PROPS)if(!bare.has(p.name))propMiss.push('property '+p.name+' -> '+(propIds.has(p.name)?'declared but absent from the set (Figma may have renamed it)':'DECLARED BY THE PLAN BUT NEVER CREATED and absent from the set (#1574) — every reference naming it was skipped'));
// TWO: an ORPHAN — a property no node references. Figma shows it in the properties panel and changing
// it does nothing, which is indistinguishable from a broken component to the designer holding it.
const referenced=new Set();
for(const member of set.children)
  for(const n of [member].concat(member.findAll(()=>true)))
    for(const id of Object.values(n.componentPropertyReferences||{}))referenced.add(id);
for(const [name,key] of bare)if(!referenced.has(key))propMiss.push('property '+name+' -> ORPHAN (declared on the set, referenced by no node — it appears in the panel and does nothing)');`;

/**
 * A plan SET → one payload that pastes every variant and combines them into a COMPONENT_SET.
 *
 * `combineAsVariants` derives the variant axes from the component NAMES, which is why
 * `planComponentName` emits `key=value, key=value` — the name is the wire format between the paste
 * and the set, not decoration. Combining requires every member to declare the SAME axis keys, so this
 * refuses a heterogeneous set offline (a structure-only plan mixed in with skinned ones would
 * otherwise produce a set whose `state` property exists on some variants and not others, which Figma
 * accepts and no designer can use).
 *
 * ONE payload, not N. Twenty-one round trips would each re-resolve every variable, style and
 * component in the file — and, worse, a failure halfway leaves an uncombinable pile of loose
 * components that the next attempt then collides with by name. Building and combining in a single
 * call makes the whole set atomic from the caller's point of view.
 *
 * COMPONENT PROPERTIES ARE PART OF THE DELIVERABLE TOO, and for the same reason (#487 step 6). The set
 * #510 pasted was correct on every check this payload had — 21 variants, all bindings resolved, axes
 * clean, no coincidence, no footprint drift — and every button in it was BLANK, because nothing wrote
 * `characters` and nothing declared a TEXT property. The four things measured live before writing this,
 * each of which the obvious implementation gets wrong:
 *
 *  - `addComponentProperty` is legal on a SET and on a standalone component, and THROWS on a member
 *    ("Can only set component property definitions on a product component"). So it runs after the
 *    combine, which also avoids the id rewrite the combine performs on properties declared before it.
 *  - an `INSTANCE_SWAP` default must be a node **id**. The component `key`, `''`, `null` and
 *    `undefined` are each rejected, so an unresolved target means no property rather than a blank one.
 *  - `componentPropertyReferences` do NOT propagate across members. Wiring the first variant leaves the
 *    other twenty inert — visibly fine on whichever variant a designer inspects first.
 *  - non-variant keys come back from `componentPropertyDefinitions` with a `#nodeId` SUFFIX, variant
 *    keys do not. The pre-existing axis read-back compared all keys, so adding one TEXT property made
 *    it report an axis mismatch on a correct set. It now filters `type === 'VARIANT'`.
 *
 * LAYOUT IS PART OF THE DELIVERABLE, learned the hard way: `combineAsVariants` PRESERVES each member's
 * position, so appending twenty-one roots without setting one produced a set 21 variants deep and one
 * button tall, every member at the origin. Nothing was wrong with it — every binding resolved, `misses`
 * came back empty, the axes derived cleanly — and it was unusable. The grid below is computed offline
 * (the engine knows the coordinate; the payload only knows widths) and `coincident` reads it back, so
 * the next stacking bug is reported rather than seen.
 */
export const planSetToPluginJs = (plans: AnatomyPlan[]): string => {
  const { cells, props, refs, refOverrides, axes, rows, cols } = planSetLayout(plans, 'planSetToPluginJs');

  return stripPayloadComments(`const PLANS=${JSON.stringify(cells)};
const PROPS=${JSON.stringify(props)};
const REFS=${JSON.stringify(refs)};
const REF_OVERRIDES=${JSON.stringify(refOverrides)};
${payloadPreambleFor(true)}
${payloadBuildFor(cells.map((c) => c.root))}
const built=[];
for(const spec of PLANS){
  const root=await build(spec.root);
  figma.currentPage.appendChild(root);
  const comp=figma.createComponentFromNode(root);
  __exposeNow(spec.name);
  __slotsNow(comp,spec.name);
  comp.name=spec.name;
  built.push(comp);
}
// MEASURE. Column pitch is measured rather than assumed because the widths are only known here: a
// hug-width button is as wide as its label, so a fixed pitch either overlaps the long ones or strands the
// short ones. PAD is the set's inner padding (owner, 2026-09-27): the grid starts at (PAD,PAD) so no member
// covers #1714's INSIDE border. Same number as \`write-components.ts\`.
const GAP=24,PAD=24;
const colW=[],rowH=[];
built.forEach((c,i)=>{
  const {row,col}=PLANS[i];
  colW[col]=Math.max(colW[col]||0,c.width);
  rowH[row]=Math.max(rowH[row]||0,c.height);
});
const at=(arr,n)=>arr.slice(0,n).reduce((a,b)=>a+(b||0)+GAP,PAD);
// COMBINE. The axes come from the names above; \`combineAsVariants\` throws rather than degrading if
// they disagree, so the offline check in \`planSetToPluginJs\` is what keeps that from being the
// caller's first sign of trouble — by then twenty-one loose components are already in the file.
const set=figma.combineAsVariants(built,figma.currentPage);
set.name=${JSON.stringify(must(plans[0], 'a plan').component)};
// #1393 — THE SET'S DEFAULTS, claimed as the plugin executor claims them (\`n\` null: the variant-set border, #1430).
claimDefaults(set,null,'created');
// LAY OUT AND RESIZE, after the combine as both other scripts do. Live, \`combineAsVariants\` sizes the set
// to its members' bounds, so an offset placed before it is not padding; the padding is the resize to the
// grid plus 2×PAD, with every member placed from (PAD,PAD).
built.forEach((c,i)=>{const {row,col}=PLANS[i];c.x=at(colW,col);c.y=at(rowH,row);});
set.resize(at(colW,colW.length)-GAP+PAD,at(rowH,rowH.length)-GAP+PAD);
${declarePropsFor(props)}
${hasSlotConstraints(props) ? PAYLOAD_SLOT_SETTINGS + '\n' : ''}${hasIconSwaps(props) ? PAYLOAD_ICON_SWAPS + '\n' : ''}${wireRefsFor(props)}
// READ BACK the axes Figma actually derived. A name it cannot parse is dropped silently, so a set can
// come back with fewer properties than the names claimed — present is not parsed.
const defs=set.componentPropertyDefinitions||{};
// VARIANT ONLY, and this is load-bearing rather than tidiness: non-variant properties come back with a
// NODE-ID SUFFIX (\`children#104:25\`) while variant keys do not, so the moment step 6 added a TEXT
// property this comparison started reporting an axis mismatch on a perfectly correct set. Measured live.
const derived=Object.keys(defs).filter(k=>defs[k].type==='VARIANT').sort();
const expected=${JSON.stringify(axes.split(','))}.sort();
const axisMiss=JSON.stringify(derived)!==JSON.stringify(expected)?['axes -> derived ['+derived.join(',')+'] but the names declared ['+expected.join(',')+']']:[];
${PAYLOAD_PROP_READBACK}
// READ BACK the LAYOUT too. Two variants at one position is the signature of a set that combined
// perfectly and is unusable, and it is invisible to every other check in this payload.
const seen=new Map();
const coincident=[];
for(const c of set.children){
  const pos=c.x+','+c.y;
  if(seen.has(pos))coincident.push('layout -> '+c.name+' sits on top of '+seen.get(pos)+' at '+pos);
  else seen.set(pos,c.name);
}
// READ BACK the FOOTPRINT. Changing \`state\` or \`appearance\` must not move the box: an outline button
// two pixels wider than its filled sibling makes a row of buttons fail to align, and nothing else here
// notices because both variants are individually correct. Caught exactly this — Figma's
// \`strokesIncludedInLayout\` defaults to adding the border to the auto-layout size.
const sizeByGroup=new Map();
const footprint=[];
built.forEach((c,i)=>{
  const g=PLANS[i].group;
  const box=Math.round(c.width)+'x'+Math.round(c.height);
  const first=sizeByGroup.get(g);
  if(!first)sizeByGroup.set(g,{box,name:PLANS[i].name});
  else if(first.box!==box)footprint.push('footprint -> '+PLANS[i].name+' measures '+box+' but '+first.name+' measures '+first.box+' (same '+g+')');
});
// \`wiredMembers\` alongside \`refs\` because the two answer different questions and only the second one
// matters: \`refs\` is a push-count, so 42 writes onto ONE member satisfies it as readily as 42 spread
// across twenty-one. Since the whole point of the per-member loop is that references do NOT propagate,
// the number worth reporting is how many members were reached — SPREAD, not volume (#513 review).
return {set:set.name,id:set.id,variants:built.length,size:[set.width,set.height],grid:[${JSON.stringify(rows)},${JSON.stringify(cols)}],axes:derived.map(k=>k+':'+(defs[k].variantOptions||[]).length),properties:[...bare.keys()].map(k=>k+':'+defs[bare.get(k)].type),refs:wiredRefs.length,wiredMembers:[...new Set(wiredRefs.map(r=>r[0]))].length,misses:misses.concat(axisMiss,coincident,footprint,propMiss)};
`);
};

/**
 * The body of a CHUNK payload: find-or-create the set, append this chunk's members, re-lay-out and
 * re-size the whole set, then read back everything a chunk can see. Expects the emitted `PLANS`,
 * `PROPS_ALL`, `REFS_ALL`, `SET_NAME`, `CHUNK`, `TOTAL`, `EXPECTED_AXES`, `ROW_KEYS`, `ROW_LABELS`,
 * `COL_KEY`, `COL_VALS`, `FOOTPRINT_VARIES` and the two shared payload halves.
 *
 * WHY IT RE-LAYS-OUT MEMBERS IT DID NOT BUILD. The column pitch is measured, not computed — a
 * hug-width button is as wide as its label, and only Figma knows that. A chunk measures its own
 * members and no others, so a chunk that positioned only its own would place them against a pitch
 * derived from a fifth of the set and overlap everything already there. Measuring the union
 * (`set.children` ∪ the new members) and re-writing every position makes each chunk's layout correct
 * for the members present and self-correcting as later chunks widen a column: the last chunk lays out
 * the finished grid. It also means the set's box is derived rather than predicted, so nothing offline
 * has to guess a final size.
 *
 * WHY IT DERIVES EACH CELL FROM THE MEMBER NAME. The alternative is shipping a name→cell map, and the
 * map is the one thing that does not fit — 756 entries is ~121KB into a 45KB payload. The name already
 * IS the coordinate (that is what `planComponentName` is for), so only the axis ORDERING has to travel,
 * which is four short arrays. As a side effect a member this generator never built — a designer's
 * manual copy — parses to no cell and is reported instead of being silently dragged somewhere.
 */
/**
 * #2610 — THE NEW-SET PLACEMENT SHIPS IN CHUNK 1 ONLY. Only chunk 1 can create a set (a later chunk that finds none returns
 * NOT FOUND before the build), so `__prior` and `__place` are dead code everywhere else, and every byte of the shell ships in
 * every chunk: main's indivisible unit sat 26 bytes under the #1798 ceiling when the header rule needed about 240. So chunk
 * 1 defines them and every later chunk ships the two no-op stubs below, and `planSetChunks` measures chunk 1's shell on its
 * own. (The trade runs the other way for `__over`, #1856: every later chunk carries the overlap check, chunk 1 a no-op.)
 * `__prior` reads the page's top-level boxes before the build loop appends members; `__place` is the plugin's
 * `placeNewSet`: under a `_section-header` (found by name, in any case, as an instance or a frame) the row's top is the sets'
 * top, else the header's bottom + 80 (PAGE_HEADER_GAP), and the set takes the first free slot scanning right from the header's
 * left edge, a slot being free when the set's box widened 160 (SET_GAP) on each side meets no node in the row (#2405, #2598).
 * With no header, top-aligned with the sets (else all content) and 160 right of everything in its row (#1750). No reach: the
 * paste draws no labels.
 */
const PAYLOAD_PLACE_FIRST = `const __prior=()=>figma.currentPage.children.map(n=>({t:n.type,x:n.x||0,y:n.y||0,w:n.width||0,h:n.height||0,hd:/^(INSTANCE|FRAME)$/.test(n.type)&&/^_section-header$/i.test(n.name)}));
const __place=(set,prior)=>{const S=prior.filter(b=>b.t==='COMPONENT_SET'&&!b.hd),H=prior.find(b=>b.hd),y=H&&!S.length?H.y+H.h+80:Math.min(...(S.length?S:prior).map(b=>b.y)),B=prior.filter(b=>b.y<y+set.height&&b.y+b.h>y);let x=H?H.x:Math.max(...(B.length?B:prior).map(b=>b.x+b.w))+160;if(H)for(let p=1;p;){p=0;for(const b of B)if(b.x<x+set.width+160&&b.x+b.w+160>x){x=b.x+b.w+160;p=1;}}set.x=x;set.y=y;},__over=()=>{};`;
const PAYLOAD_PLACE_LATER = `const __prior=()=>[],__place=()=>{},__over=s=>{if(s.parent.type!=='PAGE')return;const R=Math.round,X=s.x||0,Y=s.y||0,b=R(X)+','+R(Y)+'–'+R(s.width)+'x'+R(s.height);for(const n of figma.currentPage.children){const x=n.x||0,y=n.y||0;if(n!==s&&x<X+s.width&&x+(n.width||0)>X&&y<Y+s.height&&y+(n.height||0)>Y)misses.push(s.name+" -> OVERLAPS '"+n.name+"' at "+R(x)+','+R(y)+' ('+s.name+' now spans '+b+'; nothing was moved: move one of them clear)');}};`;
/**
 * #2884 (owner decision A, 2026-12-07) — THE TWO ENDS OF FIND-OR-CREATE SHIP WHERE THEY CAN RUN. Only chunk 1 can create
 * the set, and only a later chunk can find none and stop, so each half was dead code in the other's chunks. `FIRST` was
 * read nowhere else, so the header no longer carries it.
 *  - `PAYLOAD_NOT_FOUND`, every chunk but the first. It used to read `if(!set&&!FIRST)`, and `FIRST` is false there.
 *  - `PAYLOAD_COMBINE`, the first chunk. A later chunk reaches the combine with `set` always found (it returned above
 *    otherwise), so there it is `PAYLOAD_APPEND`, the `else` branch alone.
 */
const PAYLOAD_NOT_FOUND = `if(!set){
  // RETURN, not continue. Every read-back below reasons about \`set.children\`, so carrying on would
  // bury one legible cause under a dozen null-dereference consequences.
  misses.push('set -> '+SET_NAME+' NOT FOUND on this page (chunk '+(CHUNK+1)+' of '+TOTAL+' appends into the set chunk 1 creates — paste the chunks in order)');
  return {set:null,chunk:CHUNK+1,of:TOTAL,added:0,variants:0,misses};
}`;
const PAYLOAD_COMBINE = `if(!set){
  if(fresh.length===0){
    misses.push('set -> nothing to combine (chunk 1 built no members)');
    return {set:null,chunk:CHUNK+1,of:TOTAL,added:0,variants:0,misses};
  }
  // COMBINE, once, on the first chunk only. Every later member joins by \`appendChild\`, which re-derives
  // the axes correctly — measured: appending \`state=pressed\` to a \`state=rest|hover\` set extends that
  // axis, and appending \`size=lg\` extends the other one.
  set=figma.combineAsVariants(fresh,figma.currentPage);
  set.name=SET_NAME;
  // #1393 — the FRESH set only; a set an earlier chunk made was claimed then.
  claimDefaults(set,null,'created');
}else for(const c of fresh)set.appendChild(c);`;
const PAYLOAD_APPEND = 'for(const c of fresh)set.appendChild(c);';
/**
 * #2884 (owner decision A, 2026-12-07) — THE PROPERTY AND REFERENCE PASSES SHIP IN THE LAST CHUNK ONLY. Every earlier
 * chunk is emitted with `PROPS_ALL`, `REFS_ALL` and `REF_OVERRIDES_ALL` empty, so there `PAYLOAD_DECLARE_PROPS` declares
 * nothing (its loop is over `PROPS`) and `PAYLOAD_WIRE_REFS` wires, retries and reads back nothing (its loops are over
 * `REFS`, `deferredRefs` and `wiredRefs`, and its drift check over `declaredDefault`, all empty). What the two leave
 * behind for the rest of the chunk is `propIds` (read by `PAYLOAD_PROP_READBACK`, only inside its loop over `PROPS`) and
 * `wiredRefs` (the report's `refs` and `wiredMembers`): an empty Map and an empty array, which is what this stub binds.
 * Their other work on an earlier chunk was reads: the definitions, and every member's text nodes for a caption count
 * nothing consumed. So the file, and the report, are the same, and about 4.5 KB comes out of every chunk but the last,
 * which is where #1798's indivisible unit sat within 144 B of its ceiling. The re-read of the definitions and
 * `PAYLOAD_PROP_READBACK` stay in every chunk: the orphan check reads properties already on the set, which a re-paste
 * reaches before the last chunk. The trade is the one #2610 made for chunk 1's placement.
 */
const PAYLOAD_PROPS_IDLE = 'const propIds=new Map(),wiredRefs=[];';
const PAYLOAD_CHUNK_BODY = `// FIND OR CREATE. Append mode is chosen by what is in the FILE, not by the chunk index: a re-run of
// chunk 0 against a set that already exists must append (and then skip everything by name) rather than
// combine a second set beside the first.
let set=figma.currentPage.findOne(n=>n.type==='COMPONENT_SET'&&n.name===SET_NAME);
__NOT_FOUND__
// #1780 — A SET WHOSE VARIANT AXES DIFFER FROM THE PLAN'S IS REFUSED, NOT ADDED INTO (#1809 ports the
// plugin's refusal here). A name match says nothing about the axes: when a def gains, loses or renames an
// axis every planned member name is new, SKIP BY NAME below skips nothing, and every member lands in the
// old set beside members on the other axis list — a set Figma reports as broken. So refuse and write
// nothing. Read off the MEMBER NAMES, as the plugin's \`memberAxisLists\` does: the definitions getter
// throws on exactly the mixed set this check most needs to read. Only coordinate-shaped names count, so a
// designer's hand-made copy does not refuse the build. AXIS NAMES ONLY: a new VALUE on an existing axis is
// the append path this payload has always had.
// ON EVERY CHUNK, not only FIRST. On a set chunk 1 made from this plan the check passes (every member
// carries every axis key). But when chunk 1 was refused, chunk 2 finds the OLD set by name, and without
// the check there it would append into it — the defect, one chunk later.
// The miss is the plugin's string, character for character; test.ts compares the two.
// COMPACT, as the rest of this body is: every byte here ships in every chunk. Measured at #1809: the first,
// indented spelling of these two blocks cost 1,511 bytes of shell and this one 1,176, and icon-button's set
// packs into 16 chunks either way, from 14.
if(set){const L=new Map();for(const c of set.children){const g=String(c.name).split(', ');if(g.every(s=>s.includes('='))){const l=g.map(s=>s.slice(0,s.indexOf('='))).sort();L.set(l.join(),l);}}
const existing=[...L.values()],planned=EXPECTED_AXES.slice().sort(),sh=l=>'['+l.join(', ')+']';
if(existing.some(l=>l.join()!==planned.join())){misses.push("set -> AXES CHANGED: '"+SET_NAME+"' on this page varies by "+existing.map(sh).join(' and ')+', and this build varies by '+sh(planned)+'. Nothing was added to it, because members on two axis lists leave a set Figma reports as broken. Rename the existing set (its instances keep pointing at it) and build again to get a new set beside it.');
return {set:null,chunk:CHUNK+1,of:TOTAL,added:0,variants:0,axesChanged:{set:SET_NAME,existing,planned},misses};}}
// #1750 — WHAT IS ALREADY ON THE PAGE, read BEFORE the build loop appends this chunk's members to it. Only
// when this chunk CREATES the set, which is chunk 1 (a later chunk that finds no set returned above); a set
// that already exists keeps its position, the "designer's placement wins" rule. Hidden nodes count.
const created=!set;
const prior=created?__prior():[];
// SKIP BY NAME. \`combineAsVariants\` accepts a DUPLICATE member name silently, and the set it returns
// then THROWS on \`componentPropertyDefinitions\` and \`variantGroupProperties\` while
// \`addComponentProperty\` still succeeds — so a re-run without this produces a set that looks buildable
// and dies on read-back. Skipping makes a re-paste idempotent; the guarded read below catches a
// duplicate that arrives any other way.
const have=new Set(set?set.children.map(c=>c.name):[]);
const fresh=[];
for(const spec of PLANS){
  if(have.has(spec.name)){misses.push('member '+spec.name+' -> ALREADY PRESENT (skipped; this chunk has run before)');continue;}
  const root=await build(spec.root);
  figma.currentPage.appendChild(root);
  const comp=figma.createComponentFromNode(root);
  __exposeNow(spec.name);
  __slotsNow(comp,spec.name);
  comp.name=spec.name;
  fresh.push(comp);
}
__COMBINE__
let members=set.children.slice();
// LAY OUT. Cells derived from the names — see the header note. PAD is the set's inner padding (owner,
// 2026-09-27): the grid starts at (PAD,PAD) so no member covers #1714's INSIDE border. Same number as
// \`write-components.ts\`.
const GAP=24,PAD=24;
const cellOf=(name)=>{
  const v={};
  for(const kv of name.split(', ')){const i=kv.indexOf('=');if(i>0)v[kv.slice(0,i)]=kv.slice(i+1);}
  const row=ROW_LABELS.indexOf(ROW_KEYS.map(k=>v[k]).join(' '));
  const col=COL_KEY?COL_VALS.indexOf(v[COL_KEY]):0;
  // Same "absent means omit" rule as \`planSetLayout\`'s \`group\` (#795), on EVERY segment — a def that
  // declares no size axis and no slot axes writes neither into the name, so there is nothing to parse
  // back out here. This side was always right; the engine side wrote \`leading=false\` unconditionally and
  // the two disagreed for every def but Button. Must produce the byte-identical string that side does or
  // the cohorts do not line up, and a per-member cohort compares nothing and reports nothing.
  const seg=(k)=>v[k]===undefined?[]:[k+'='+v[k]];
  // \`SLOT_KEYS\` and \`FOOTPRINT_VARIES\` are both per-DEF lists (#1309/#1380, #1010), shipped rather than
  // hardcoded so a payload does not answer for Button only. \`SLOT_KEYS\` carries the slot axes' FIGMA
  // display names in leading-then-trailing order — the member name now spells \`leading icon\`, so
  // \`seg('leading')\` would find nothing and drop the cohort segment this side of the comparison.
  return {row,col,group:seg('size').concat(...SLOT_KEYS.map(seg),...FOOTPRINT_VARIES.map(seg),PIN_AT?['pinned='+(PIN_AT.values.includes(v[PIN_AT.axis])&&PIN_AT.slots.some(k=>v[k]=='true'))]:[]).join(', ')};
};
const cells=members.map(c=>cellOf(c.name));
const colW=[],rowH=[];
members.forEach((c,i)=>{
  const {row,col}=cells[i];
  if(row<0||col<0)return;
  colW[col]=Math.max(colW[col]||0,c.width);
  rowH[row]=Math.max(rowH[row]||0,c.height);
});
const at=(arr,n)=>arr.slice(0,n).reduce((a,b)=>a+(b||0)+GAP,PAD);
const stray=[];
members.forEach((c,i)=>{
  const {row,col}=cells[i];
  // A member whose name is not a coordinate this generator emits. Left where it is rather than moved
  // to a guessed cell, and reported — it is someone's manual edit, and silently relocating it is worse
  // than leaving it visible.
  if(row<0||col<0){stray.push('member '+c.name+' -> NOT A GENERATED VARIANT (left in place; it will not follow the grid)');return;}
  c.x=at(colW,col);c.y=at(rowH,row);
});
// RESIZE, because appending does NOT grow the set's frame. Measured: appending a member at x=208 to a
// 184-wide set leaves the set 184 wide, with the new member outside its own box — nothing throws, and
// no read-back in the single-shot payload would ever notice, because that payload never appends.
const wantW=Math.max(1,at(colW,colW.length)-GAP+PAD),wantH=Math.max(1,at(rowH,rowH.length)-GAP+PAD);
if(colW.length&&rowH.length)set.resize(wantW,wantH);
// READ BACK THE BOX, because \`resize\` is the one call here with no other witness. Appending does not
// grow the frame, so a set that is never resized ends up SMALLER than its own contents — members
// sitting outside the box that owns them — and every binding, property, axis and footprint check in
// this payload passes on it. Compared against the offline expectation rather than against the members,
// so it also catches a resize that ran and landed somewhere else.
const boxMiss=[];
if(colW.length&&rowH.length&&(Math.round(set.width)<Math.round(wantW)||Math.round(set.height)<Math.round(wantH)))
  boxMiss.push('set -> BOX '+Math.round(set.width)+'x'+Math.round(set.height)+' does not contain its '+members.length+' members ('+Math.round(wantW)+'x'+Math.round(wantH)+' needed; appending does NOT grow the frame)');
// #1750 — PLACE A NEW SET CLEAR OF THE PAGE'S CONTENT, the plugin's \`placeNewSet\` rule: an empty page
// leaves the set at the origin; otherwise top-aligned with the sets already there (or with all content when
// there is none), then 160 (the plugin's SET_GAP, the visible gap of #2723) right of everything that overlaps the
// set's row. The plugin measures that gap from each set's labels; the paste draws none, so its new set's edge is its
// frame, and another set's labels already on the page push it as any node does. A node wholly above or below the row does not push it. AFTER the resize, because the row is
// the set's height. Written again here rather than shared: the paste script cannot import the plugin, and
// test.ts compares the two placements. The code is \`__place\`, shipped in chunk 1 only (#2610, PAYLOAD_PLACE_FIRST).
// THE ROW IS CHUNK 1'S HEIGHT. Later chunks grow the set down and right from where this put it, and do not
// move it; the plugin places once, at the finished height. So a node below chunk 1's rows but inside the
// finished set's can be covered by a later chunk where the plugin would have pushed the set past it.
// NO POSITION READ-BACK, unlike the plugin: the stub stores x/y as plain fields, so the read-back could not
// fail in any gate, and it would cost bytes in every chunk.
if(created&&prior.length)__place(set,prior);
// #1856 (owner, 2026-11-20, option 2) — SO EVERY LATER CHUNK REPORTS AN OVERLAP AS A MISS, after the resize, and
// moves nothing: the designer may have moved the set on purpose. \`__over\` checks the grown set's box against every
// other top-level node on the page, hidden ones too, as \`__prior\` counts them; edges that only touch do not overlap.
// A TOP-LEVEL SET ONLY: \`findOne\` above searches descendants, so a set a designer moved into a section or frame is
// found too, and its x/y are relative to that parent while the page's children are in page coordinates. Comparing the
// two would name the set's own section, or a node nowhere near it, so a nested set is not checked at all.
// Chunk 1 ships a no-op (it placed the set clear of everything a moment ago), every later chunk the check
// (PAYLOAD_PLACE_LATER), so the bytes land where chunk 1's placement helpers no longer do. The miss names the set, the node
// and its position, and the set's box, rounded to whole pixels (owner decision B on #5063, 2026-12-07).
__over(set);
// READ BACK the definitions, GUARDED. A duplicate member name poisons this getter (see above), so an
// unguarded read throws with no indication of which member caused it — and takes the whole paste's
// report with it, including the misses already collected.
let defs={},readable=false;
try{defs=set.componentPropertyDefinitions||{};readable=true;}
catch(err){misses.push('set -> UNREADABLE ('+err.message+') — so NONE of the '+PROPS_ALL.length+' declared properties were created and no references were wired at all; two members almost certainly share a name, which combineAsVariants accepts silently');}
// The axes are checked on EVERY chunk, not just the last: each member declares the full set of axis
// KEYS (only the values are partial), so a name Figma cannot parse is visible from the first chunk on —
// which is where it is cheap to fix, rather than after thirty-five more have landed.
const derived=readable?Object.keys(defs).filter(k=>defs[k].type==='VARIANT').sort():[];
const axisMiss=readable&&JSON.stringify(derived)!==JSON.stringify(EXPECTED_AXES.slice().sort())?['axes -> derived ['+derived.join(',')+'] but the names declared ['+EXPECTED_AXES.join(',')+']']:[];
// PROPERTIES AND REFS ARE THE LAST CHUNK'S JOB, and only on a readable set. \`combineAsVariants\`
// REWRITES property ids, so anything declared before the final member joins holds ids that the
// combine has already invalidated. Emptied rather than skipped when unreadable: the UNREADABLE miss
// above is the single cause, and declaring properties on a poisoned set would bury it under a dozen
// consequences.
const PROPS=readable?PROPS_ALL:[];
const REFS=readable?REFS_ALL:[];
const REF_OVERRIDES=readable?REF_OVERRIDES_ALL:[];`;

/**
 * The tail of a CHUNK payload: the two layout read-backs and the report.
 *
 * #1579's PERSISTED BUILD REPORT IS NOT HERE, and that is a decision rather than an oversight — the same
 * shape as #1578's D3 note on `PAYLOAD_DECLARE_PROPS`, and recorded in a TS comment for the same reason
 * (prose inside the template literal ships to the designer's console and is charged against the chunk
 * budget). The plugin's `applyComponentPlan` writes its report to `setSharedPluginData('prism3', 'build')`
 * on the set; this payload returns the same facts to whoever pasted it, and three things separate the two:
 *
 *  - THE DEFECT IS NOT HERE. #1579 is about a report that reaches a UI and then the UI goes away. A pasted
 *    payload returns its object to the agent or console that pasted it, which is a channel that persists on
 *    its own. The plugin's report had nowhere to go; this one already has somewhere.
 *  - KEEP-LAST AND CHUNKING DISAGREE. Refs and properties are the FINAL chunk's job, so a last-chunk write
 *    would carry whole-set counters — but `misses` is per-chunk, so eleven chunks' miss lists would be
 *    overwritten by the twelfth's and the entry would read `0 misses` on a build that reported plenty. A
 *    report that is confidently wrong about the thing it exists to preserve is worse than an absent one,
 *    which is the exact failure the plugin-side `#1579b` arm exists to catch. Fixing it means reading the
 *    previous entry back and merging at each chunk — more logic, and more bytes, inside a template literal.
 *  - IT WOULD BE UNGATED. `figmaStub` (`test.ts`) models no `setSharedPluginData` at all, so the write
 *    would sit behind the `try` every payload host call needs and never execute in any gate — a write to
 *    the designer's file that reports its own absence as a pass (docs/34: a gate that cannot fail is
 *    silence). Gating it means teaching `figmaStub` a plugin-data store and writing the arms.
 *
 * MEASURED, so the byte question is answered rather than assumed: a minimal single-line write costs 350
 * bytes of shell and the `anatomy/icon-button` set still packs into **12** chunks (fullest 41,953 of
 * 42,000; the slack lands in the short final chunk, 28,392 → 34,734). So bytes are NOT the blocker here
 * and a later port does not have to fight the packer — the two reasons above are the blockers, and both
 * are about correctness. Filed as its own issue rather than left in this comment.
 */
const PAYLOAD_CHUNK_RETURN = `// READ BACK the LAYOUT. Two variants at one position is the signature of a set that combined perfectly
// and is unusable, and it is invisible to every other check here.
const seen=new Map();
const coincident=[];
for(const c of members){
  const pos=c.x+','+c.y;
  if(seen.has(pos))coincident.push('layout -> '+c.name+' sits on top of '+seen.get(pos)+' at '+pos);
  else seen.set(pos,c.name);
}
// READ BACK the FOOTPRINT, across the WHOLE set rather than this chunk. That is the point of doing it
// here: \`state\` and \`appearance\` must not move the box, and those siblings are exactly the members a
// chunk boundary is likely to separate — a cohort split across two chunks is one no single-chunk check
// would ever compare.
const sizeByGroup=new Map();
const footprint=[];
members.forEach((c,i)=>{
  const g=cells[i].group;
  const box=Math.round(c.width)+'x'+Math.round(c.height);
  const first=sizeByGroup.get(g);
  if(!first)sizeByGroup.set(g,{box,name:c.name});
  else if(first.box!==box)footprint.push('footprint -> '+c.name+' measures '+box+' but '+first.name+' measures '+first.box+' (same '+g+')');
});
// \`added\` and \`variants\` both, because a chunk that skipped everything and a chunk that built its
// whole slice are indistinguishable from the running total alone — and the first is the one worth
// noticing, since it means this chunk had already been pasted.
return {set:set.name,id:set.id,chunk:CHUNK+1,of:TOTAL,added:fresh.length,variants:members.length,size:[set.width,set.height],axes:derived.map(k=>k+':'+(defs[k].variantOptions||[]).length),properties:[...bare.keys()].map(k=>k+':'+defs[bare.get(k)].type),refs:wiredRefs.length,wiredMembers:[...new Set(wiredRefs.map(r=>r[0]))].length,misses:misses.concat(stray,boxMiss,axisMiss,coincident,footprint,propMiss)};`;

/**
 * The per-payload BYTE budget for a chunked paste, against `figma_execute`'s ~45KB ceiling.
 *
 * BYTES, NOT A VARIANT COUNT — and that is a correction, not a preference. The obvious constant is "21
 * variants", the size proven clean live twice (#513's grid, #528's BOOLEAN set, 42,040 B; 24 measured
 * 45,804 and was already over). It does not survive contact with the chunked payload, for two
 * independent reasons measured while writing this:
 *
 *  - the CHUNK shell is 21.3KB where the single-shot shell is 15.6KB (a chunk carries the find-or-skip
 *    logic, the axis ordering and the guarded read-back), so 21 slot-less variants measure 45,066 —
 *    over, on the very set the count was inherited from;
 *  - a variant's own cost swings ~60% with the plan. A slot-less button serializes to ~1,188 bytes and
 *    a leading+trailing one to ~1,940, so 18 variants of the FULL button measure 56,276 while 18 of
 *    the 4-state set measure 41,702. No single count is right for both.
 *
 * So a count cannot bound the thing the ceiling is actually about, and the failure mode is the bad one:
 * an over-budget payload is rejected by the transport *after* the caller has already pasted the chunks
 * before it, leaving a half-built set. `planSetChunks` packs to this budget instead, so a chunk that
 * would not fit becomes two chunks that do — decided offline, where it costs nothing.
 *
 * 42,000 rather than 45,000 because 42,040 is the largest payload with a *proven* live paste behind it,
 * and the remaining ~3KB is the margin for what the byte count cannot see (transport framing, and the
 * one variant whose label is longer than any measured here).
 *
 * WHAT THE BUDGET BOUNDS, AND WHAT IT DOES NOT (#1798). It bounds one CALL, so the number that can break
 * a paste is the INDIVISIBLE UNIT: one variant plus the shell every chunk carries. A shell that grows
 * costs chunks, not correctness. `test.ts` gates that unit by name at 37,800 (90% of this budget) across
 * the registry, and runs the #536 probe grid split across chunks to prove a split builds what one chunk
 * does. Measured at #1798: the shell was ~27.8KB of the probe grid's 41,827, and the worst unit was
 * textarea's 32,090 (76.4%). The other transport is `use_figma`, whose `code` parameter declares
 * `maxLength: 50000` (read off the tool schema, 2026-09-30). `apps/plugin/mcp-paste.ts` packs to its own
 * `SCRIPT_CEILING` (45,000) minus the step bundle, not to this constant. The budget stays at 42,000: the
 * `figma_execute` ceiling it protects was never measured as a rejection point, so nothing here proves it
 * looser. A one-time preamble chunk for the shared helpers was also ruled out: every call is a fresh
 * plugin run, so a later chunk could only reach code an earlier one stored by evaluating text read back
 * out of the file.
 */
export const SET_CHUNK_BYTES = 42_000;

/**
 * A plan set → N payloads that build the same COMPONENT_SET across SEPARATE `figma_execute` calls.
 *
 * WHY THIS EXISTS. `planSetToPluginJs` is one payload, and #487 §6 measured the ceiling it runs
 * into: the full Button is 756 variants ≈ 944KB against a 45KB paste limit. So the set has to
 * accumulate across calls, and the two hard parts are both things the single-shot payload gets for
 * free — the LAYOUT (a chunk handed a slice would place its members as though the slice were the
 * whole set, so chunk 2 lands on top of chunk 1) and the PROPERTIES (declared once, at the end,
 * because `combineAsVariants` rewrites property ids and `addComponentProperty` throws on a member).
 *
 * THE SHAPE, chosen after measuring both candidates live:
 *
 *   chunk 0     build its members → `combineAsVariants` → the set exists and is READABLE
 *   chunk 1..n  find the set by name → skip members already present → append → `set.resize(…)`
 *   final       declare the properties, wire every member, read everything back
 *
 * The alternative — stage every chunk's components in a frame and combine at the very end — also
 * works (measured), but leaves no usable set until the last call, so a half-finished run is a frame
 * of loose components rather than a partial button a designer can open. Appending into the live set
 * keeps every intermediate state valid.
 *
 * FIVE live measurements this rests on, none of which the docs state:
 *
 *  - APPENDING EXTENDS THE AXES. `set.appendChild(comp)` with a new value on an existing axis
 *    (`state=pressed`) or a new value on another axis (`size=lg`) both re-derive correctly:
 *    `size:md → size:md|lg`. So a set does not have to be built in one combine to be coherent.
 *  - THE SET'S FRAME DOES NOT GROW. Appending a member at x=208 to a 184-wide set leaves it 184
 *    wide — the member is outside its own set's box. Nothing throws and no read-back in the
 *    single-shot payload would notice, because that payload never appends. Hence the explicit
 *    `resize` per chunk.
 *  - A DUPLICATE NAME IS ACCEPTED AND POISONS THE SET. `combineAsVariants` takes two members named
 *    `state=rest` without complaint, and the resulting set then THROWS on both
 *    `componentPropertyDefinitions` and `variantGroupProperties` ("Component set has existing
 *    errors") while `addComponentProperty` still SUCCEEDS. So a re-run produces a set that looks
 *    buildable and dies on read-back. Two defenses, because either alone is insufficient: each
 *    chunk skips names already present (so a re-run is idempotent), AND the read-back is guarded so
 *    a duplicate arriving any other way — a designer's manual copy, a rename — is reported as a
 *    miss instead of throwing with no indication of which member caused it.
 *  - POSITIONS SURVIVE. `combineAsVariants` preserves each member's x/y, and so does `appendChild`
 *    followed by setting them. That is what makes a computed grid usable at all.
 *  - A STAGING FRAME ALSO WORKS. Positions survive the eventual combine and duplicates are skippable
 *    by name across separate calls — the option was measured, not assumed away, and rejected for the
 *    reason above.
 *
 * Returns one payload per chunk with its measured byte size — measured, because the size a chunk turns
 * out to be is the one number this function exists to control, and reporting the estimate it packed
 * against instead would hide exactly the case worth seeing.
 */
export const planSetChunks = (
  plans: AnatomyPlan[],
  budgetBytes: number = SET_CHUNK_BYTES,
  /** A right-to-left set's script mode (#5510): what it's measured and left in. The caller says so, never the set's name. */
  scriptMode?: ScriptModeRef,
): { index: number; total: number; variants: string[]; js: string; bytes: number }[] => {
  // The FULL plan list, so the ordering every chunk derives its cells from is the whole set's. Calling
  // `setLayout` per slice instead would compute `rowLabels`/`colVals` from a fifth of the members, so a
  // later chunk's `col` indices would restart at 0 and it would land on top of the first — #510's
  // stacking bug, reintroduced one chunk at a time.
  const { cells, props, refs, refOverrides, axes, component, rowKeys, colKey, rowLabels, colVals, footprintVaries, slotKeys, pinAt } = planSetLayout(plans, 'planSetChunks');

  // `name` + `root` only. `row`/`col`/`group` are all derivable from the name inside the payload, and
  // the payload's bytes are the budget this whole function exists to respect.
  const specs = cells.map((c) => ({ name: c.name, root: c.root }));
  // STRIPPED INSIDE `emit`, not around it, because every byte the packing loop reasons about has to be a
  // byte that ships. Stripping the finished payloads afterwards would pack against a 25.9KB shell and
  // then ship a 14.8KB one — correct, but a third more chunks than the budget allows, and the `bytes`
  // this function reports (the one number it exists to control) would be measuring a different string
  // from the one it packed.
  const emit = (slice: typeof specs, index: number, total: number, last: boolean) =>
    stripPayloadComments(`const PLANS=${JSON.stringify(slice)};
const SET_NAME=${JSON.stringify(component)};
const CHUNK=${index};
const TOTAL=${total};
const EXPECTED_AXES=${JSON.stringify(axes.split(','))};
const ROW_KEYS=${JSON.stringify(rowKeys)};
const ROW_LABELS=${JSON.stringify(rowLabels)};
const COL_KEY=${JSON.stringify(colKey)};
const COL_VALS=${JSON.stringify(colVals)};
const FOOTPRINT_VARIES=${JSON.stringify(footprintVaries)};
const PIN_AT=${JSON.stringify(pinAt ?? null)};
// The slot axes FIGMA display names (#1309/#1380), in the fixed leading-then-trailing order the cohort
// group writes. cellOf seg()s these so the chunk cohort key matches the member name Figma carries
// (leading icon), not the old hardcoded leading. Empty for a def with no slot axes.
const SLOT_KEYS=${JSON.stringify(slotKeys)};
// Empty until the FINAL chunk: \`combineAsVariants\` rewrites property ids, so anything declared before
// the last member joins holds ids the combine has already invalidated.
const PROPS_ALL=${JSON.stringify(last ? props : [])};
const REFS_ALL=${JSON.stringify(last ? refs : [])};
const REF_OVERRIDES_ALL=${JSON.stringify(last ? refOverrides : [])};
${payloadPreambleFor((slice.length ? slice : specs).some((x) => hasSwapNode(x.root)) || (last && props.some((p) => p.type === 'INSTANCE_SWAP')))}
${payloadBuildFor((slice.length ? slice : specs).map((x) => x.root), scriptMode)}
${index === 0 ? PAYLOAD_PLACE_FIRST : PAYLOAD_PLACE_LATER}
${PAYLOAD_CHUNK_BODY.replace('__NOT_FOUND__', () => (index === 0 ? '' : PAYLOAD_NOT_FOUND)).replace('__COMBINE__', () => (index === 0 ? PAYLOAD_COMBINE : scriptMode ? PAYLOAD_APPEND.replace('set.appendChild(c)', 'await __faced(()=>set.appendChild(c))') : PAYLOAD_APPEND) + (scriptMode ? '\nawait __scriptSet(set);' : ''))}
${last ? declarePropsFor(props) : PAYLOAD_PROPS_IDLE}
${last && hasSlotConstraints(props) ? PAYLOAD_SLOT_SETTINGS + '\n' : ''}${last && hasIconSwaps(props) ? PAYLOAD_ICON_SWAPS + '\n' : ''}${last ? wireRefsFor(props) : ''}
// RE-READ the definitions, because the read above happened BEFORE the properties existed.
// The single-shot payload reads once, after declaring, and gets this for free; the chunked one
// has to read early — the guarded read is how it learns whether the set is coherent enough to declare
// anything at all — so the snapshot it took is a set with no properties on it. Left stale, the read-back
// reported both properties "declared but absent from the set (Figma may have renamed it)" on a perfectly
// correct paste, and, worse, that noise MASKED two mutations that were supposed to fail loudly for
// entirely different reasons. A read-back is only as good as the moment it samples.
// The catch is empty: an unreadable set was already reported as UNREADABLE above.
try{defs=set.componentPropertyDefinitions||{};}catch(err){}
${PAYLOAD_PROP_READBACK}
${PAYLOAD_CHUNK_RETURN}
`);

  // PACK BY MEASURED BYTES. The shell is emitted and measured rather than estimated, then variants are
  // added while they fit — because a per-variant average is wrong by 60% between a slot-less plan and a
  // leading+trailing one, and the point is to be right about the payload that actually ships.
  // Chunk 1 is packed to its OWN shell (`first`): it alone carries the new-set placement (#2610, PAYLOAD_PLACE_FIRST).
  const pack = (shell: number, first: number) => {
    const groups: (typeof specs)[] = [];
    let cur: typeof specs = [];
    let size = first;
    for (const spec of specs) {
      // `+1` for the comma this variant adds to the `PLANS` array literal. One byte per variant, and it
      // is the only part of a chunk's size that is not inside `spec` itself.
      const cost = JSON.stringify(spec).length + 1;
      // ALWAYS at least one variant per chunk, even one that does not fit. A single plan bigger than the
      // whole budget is a real if distant possibility, and an empty chunk would loop forever — whereas a
      // one-variant over-budget chunk is reported by its own `bytes` and fails visibly at the transport.
      if (cur.length && size + cost > budgetBytes) { groups.push(cur); cur = []; size = shell; }
      cur.push(spec);
      size += cost;
    }
    if (cur.length) groups.push(cur);
    return groups;
  };
  // THE SHELL CARRIES THE SET'S SPLICES. It is measured from an EMPTY slice, and `payloadBuildFor` splices
  // the reserved-lines and corner-pin code only where a plan needs it — so an empty slice measured the shell
  // WITHOUT them and every textarea chunk shipped ~1KB over the budget it was packed to (45,963 characters
  // against the MCP paste's 45,000 ceiling, `apps/plugin/test-mcp-paste.ts`). So `emit` splices from the
  // WHOLE set's plans when handed no slice: the worst case, and the same case for every chunk of a set
  // whose plans all carry the field.
  //
  // THE SHELL IS NOT A CONSTANT, and this cost four bytes at 121 chunks before it was measured. The
  // header interpolates `CHUNK`, `TOTAL` and (until #2884) `FIRST`, so a payload's own index widens it: measuring the
  // shell as chunk 1-of-1 charged `0`, `1` and `true`, while chunk 108-of-121 spent two more digits on
  // each number and one more character on `false`. Five bytes, invisible below ~10 chunks and enough to
  // push the full 756-variant button's worst chunk to 42,004 against a 42,000 budget.
  //
  // So the shell is measured at the WORST case for a given total — a non-first chunk at the widest index
  // — and that total is what packing produces, hence the fixpoint. It converges because a wider shell
  // only ever yields more chunks, `String(n).length` grows in steps, and the loop is bounded by that
  // width; the cap is a backstop, not a limit anything real reaches.
  let groups = pack(emit([], 1, 2, false).length, emit([], 0, 1, false).length);
  for (let guard = 0; guard < 8; guard++) {
    const shell = emit([], Math.max(1, groups.length - 1), Math.max(2, groups.length), false).length;
    const next = pack(shell, emit([], 0, groups.length, false).length);
    if (next.length === groups.length) { groups = next; break; }
    groups = next;
  }

  // RE-MEASURE THE CHUNKS THAT SHIP, AND MOVE A VARIANT ON UNTIL EVERY ONE FITS (#1814). Packing works from
  // an estimate, and two things it cannot see change a chunk after it is packed:
  //  - THE LAST chunk declares the properties, so it carries `PROPS_ALL`/`REFS_ALL` and is heavier than the
  //    packing loop assumed. Measured at #1814: the textarea set packed at 124 budgets, 30,000 to 42,000 in
  //    97-byte steps, needs a move at 14 of them, each time off the last chunk.
  //  - A MOVE ADDS A CHUNK, so `TOTAL` can gain a digit, which widens every chunk's header by a byte.
  // This loop used to move one variant off the last chunk and never measure again. Now every chunk is
  // emitted as it will ship, at its final index and total; the first multi-variant chunk over budget
  // passes its last variant to the front of the next chunk (or to a new last chunk), and the whole set is
  // measured again. Plan order is kept. A single-variant chunk over budget stays, as the packing loop
  // allows: it cannot be split, and its own `bytes` reports it.
  //
  // THE DIGIT HAS PUSHED NO CHUNK OVER IN ANY CASE MEASURED, and the reason is one byte nobody wrote
  // down: the estimate charges a comma for every variant, and a chunk of k variants ships k - 1. So each
  // packed chunk measures at least one byte under its estimate, and that byte absorbs the wider `TOTAL`.
  // The loop, `settleChunks` below, does not rely on it.
  return settleChunks(groups, budgetBytes, (slice, i, total, last) => {
    const js = emit(slice, i, total, last);
    return { index: i, total, variants: slice.map((c) => c.name), js, bytes: js.length };
  });
};

/**
 * THE RE-MEASURE LOOP `planSetChunks` ends with (#1814), apart from it so `test.ts` can drive it with a
 * made-up `ship` and reach the branch real sets never do: a move out of a MIDDLE chunk. Its variant goes to
 * the FRONT of the next chunk, so plan order holds; a move out of the last chunk starts a new one.
 *
 * `ship` measures one chunk as it will ship, at its final index, total and last-ness. Each pass ships every
 * chunk, returns them if every chunk of more than one item fits, and otherwise moves the last item of the
 * first chunk that does not. A single-item chunk is never split: it cannot be, and taking its item would
 * leave an empty chunk. Each pass moves one item one chunk later, so the loop ends; the bound turns a bug
 * into an error instead of a hang. `groups` is moved in place.
 */
export const settleChunks = <T, C extends { bytes: number }>(
  groups: T[][],
  budgetBytes: number,
  ship: (slice: T[], index: number, total: number, last: boolean) => C,
): C[] => {
  const items = groups.reduce((n, g) => n + g.length, 0);
  const bound = items * (items + 1);
  for (let pass = 0; ; pass++) {
    const out = groups.map((slice, i) => ship(slice, i, groups.length, i === groups.length - 1));
    // `out` is `groups` mapped one to one, so `k` and `i` index both.
    const i = out.findIndex((c, k) => must(groups[k], `chunk ${k}`).length > 1 && c.bytes > budgetBytes);
    if (i < 0) return out;
    if (pass >= bound)
      throw new Error(`settleChunks: chunk ${i + 1} of ${out.length} still measures ${must(out[i], `chunk ${i}`).bytes} bytes against a ${budgetBytes}-byte budget after ${pass} moves`);
    const moved = must(groups[i], `chunk ${i}`).pop()!;
    if (i === groups.length - 1) groups.push([moved]);
    else must(groups[i + 1], `chunk ${i + 1}`).unshift(moved);
  }
};
