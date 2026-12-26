/**
 * THE REVIEW MODEL (#2075 S1, owner decisions Q-SR1 to Q-SR12 A, 2026-12-11): the engine half of the screen where a
 * designer approves or corrects what a file scan proposed before it becomes a brand. It holds no UI; S2 draws it.
 *
 *   reviewFromSeed(seed)          → Review     // each pick with its class, band, top three evidence lines and state
 *   confirmPick / changePick / acceptAll        // the confirm state, each returning a new Review
 *   canUse(review)                → boolean    // Q-SR6 A: false while any pick (or conflict) is open
 *   confirmedInput(review)        → BrandInput // the confirmed draft; refused while canUse is false
 *   checkDraft(input)             → DraftCheck // the normal compile and contrast checks, failures listed
 *   reviewSidecar(review)         → object     // the `prism3-inference/0.1` sidecar (spike §3.2)
 *   reviewDesignMd(review)        → string     // the draft `design.md`, one provenance comment per value (Q4 A)
 *
 * BANDS (Q-SR5 A). A pick's seed confidence falls in one of three bands, shown with no number: strong at
 * `BAND_FLOOR.strong` or more, likely at `BAND_FLOOR.likely` or more, check below. The seed's numbers are not
 * calibrated (spike §5.5), so a pick's band is then CAPPED by its corpus record, in `BAND_CAPS`, the one table a
 * rescored corpus moves.
 *
 * SECTIONS AND STATE (Q-SR3 A, Q-SR6 A). The weak picks (every pick `BAND_CAPS` names) and any other pick in the check
 * band sit in `check` and start OPEN, the proposal preselected. A pick with no evidence in the file sits in `default`,
 * and every other pick in `found`; both start CONFIRMED. A pick is confirmed one by one, changed (which confirms it), or
 * confirmed with every other open pick by `acceptAll`, which the screen calls only on an explicit press. The draft can
 * be used only when nothing is open.
 *
 * CLASS. `observed` is a value read as found from a named variable or style (the colors and the families); `inferred`
 * is a rule over evidence (density, radius, the action palette, and any pick read from layer usage alone);
 * `defaulted` has no evidence, so the engine default stands. The classes map onto #3022's ledger (spike §3.2).
 *
 * The neutral cast is carried, not reviewed: a compiling input needs it, the seed does not score it, and the screen
 * offers no control for it (Q-SR9 lists the picks). The sidecar and the `design.md` still record its provenance.
 *
 * Conflicts and no-home values ship as empty lists in the spike §3.2 shape (Q-SR10 A); the seed does not emit them yet.
 *
 * Every user-facing string here (`BAND_LABEL`, `EVIDENCE_SOURCE`, `NO_EVIDENCE`, `layersLabel`, the provenance comments)
 * is DRAFT, for the owner's voice pass before merge (Q-SR12 A).
 *
 * PURE: no `node:` import, so both surfaces can bundle it.
 */
import { brandTheme, type BrandInput, type OKLCH } from './theme';
import { buildTree } from './tree';
import { contrastChecks } from './modes';
import { toDesignMd } from './design-md';
import { inputFromPicks, type ActionPalette, type ColorCandidate, type Density, type Evidence, type Families, type FileColor, type FileSeed, type PickValues } from './file-seed';

export const FILE_REVIEW_FORMAT = 'prism3-inference/0.1';

export type PickKey = 'primary' | 'accent' | 'actionPalette' | 'families' | 'density' | 'radiusScale';
/** The order the screen lists the picks in: the weak picks first (Q-SR3 A). */
export const PICK_ORDER: readonly PickKey[] = ['primary', 'accent', 'actionPalette', 'families', 'density', 'radiusScale'];
/** The sidecar's provenance ids, one per value, the neutral last. */
const PROVENANCE_ID: Record<PickKey | 'neutral', string> = {
  primary: 'P-01', accent: 'P-02', actionPalette: 'P-03', families: 'P-04', density: 'P-05', radiusScale: 'P-06', neutral: 'P-07',
};

export type Band = 'strong' | 'likely' | 'check';
const BAND_RANK: Record<Band, number> = { check: 0, likely: 1, strong: 2 };
/** The seed confidence each band starts at. */
export const BAND_FLOOR = { strong: 0.7, likely: 0.4 } as const;
/**
 * THE CORPUS CAPS (Q-SR5 A). The highest band a pick may show until a scored corpus shows it reliable. From the engine
 * path on corpus rows A–E, 2026-12-11 (#2853): accent passed 0/2 and the action palette 1/4, so both never show above
 * check; primary passed 3/6, so it never shows above likely. Families (5/5), density (2/2) and radius (2/3) are uncapped.
 */
export const BAND_CAPS: Partial<Record<PickKey, Band>> = { accent: 'check', actionPalette: 'check', primary: 'likely' };
/** DRAFT (Q-SR5 A): the band names the screen shows. */
export const BAND_LABEL: Record<Band, string> = { strong: 'Strong', likely: 'Likely', check: 'Check' };

/** DRAFT (Q-SR4 A): where an evidence line's value came from. */
export const EVIDENCE_SOURCE: Record<Evidence['from'], string> = { variable: 'Variable', style: 'Style', usage: 'Layer usage' };
/** DRAFT (Q-SR4 A): what a defaulted pick says in place of evidence. */
export const NO_EVIDENCE = 'Nothing in the file pointed to a value';
/** DRAFT: a layer count. */
export const layersLabel = (n: number): string => `${n} ${n === 1 ? 'layer' : 'layers'}`;

export type PickClass = 'observed' | 'inferred' | 'defaulted';
export type Section = 'check' | 'found' | 'default';
export type PickState = 'open' | 'confirmed' | 'changed';
export type EvidenceLine = { from: Evidence['from']; name: string; value: string; layers: number; text: string };

type ValueOf = { primary: OKLCH | null; accent: OKLCH | null; actionPalette: ActionPalette; families: Families; density: Density; radiusScale: number };
export type ReviewPick<K extends PickKey = PickKey> = {
  key: K;
  id: string;
  /** The value the draft uses: the proposal, or the designer's change. */
  value: ValueOf[K];
  proposed: ValueOf[K];
  class: PickClass;
  confidence: number;
  /** The band shown, after the cap; `seedBand` is the band before it. */
  band: Band;
  seedBand: Band;
  capped: boolean;
  /** The top three evidence lines (Q-SR4 A); empty for a defaulted pick, which shows `NO_EVIDENCE`. */
  evidence: EvidenceLine[];
  section: Section;
  state: PickState;
  /** Primary and accent only (Q-SR7 A): the seed's ranked candidates, the pick first. */
  candidates?: ColorCandidate[];
};
export type Review = {
  format: typeof FILE_REVIEW_FORMAT;
  factsFormat: string;
  seedRule: string;
  id: string;
  picks: { [K in PickKey]: ReviewPick<K> };
  neutral: { id: string; value: PickValues['neutral']; class: PickClass; confidence: number; evidence: EvidenceLine[] };
  /** Every color the scan saw, for "Pick another color from this file" (Q-SR7 A). */
  fileColors: FileColor[];
  /** Spike §3.2 shapes, empty until the seed emits them (Q-SR10 A). */
  conflicts: { id: string; status: 'open' | 'accepted' | 'overridden' | 'kept-as-brand' }[];
  noHome: { what: string; layers: number }[];
};

const bandOf = (confidence: number): Band => (confidence >= BAND_FLOOR.strong ? 'strong' : confidence >= BAND_FLOOR.likely ? 'likely' : 'check');
const capBand = (key: PickKey, b: Band): Band => {
  const cap = BAND_CAPS[key];
  return cap && BAND_RANK[b] > BAND_RANK[cap] ? cap : b;
};

const evidenceText = (e: Evidence): string => `${EVIDENCE_SOURCE[e.from]} · ${e.name} · ${e.value} · ${layersLabel(e.layers)}`;
const linesOf = (ev: Evidence[]): EvidenceLine[] =>
  ev.slice(0, 3).map((e) => ({ from: e.from, name: e.name, value: e.value, layers: e.layers, text: evidenceText(e) }));

const classOf = (key: PickKey | 'neutral', p: { confidence: number; evidence: Evidence[] }): PickClass => {
  if (!p.evidence.length) return 'defaulted';
  const named = p.evidence.some((e) => e.from !== 'usage');
  return named && (key === 'primary' || key === 'accent' || key === 'families') ? 'observed' : 'inferred';
};

/** The review model for a seed. Pure and deterministic: the same seed gives the same bytes. */
export const reviewFromSeed = (seed: FileSeed): Review => {
  const pick = <K extends PickKey>(key: K): ReviewPick<K> => {
    const p = seed.picks[key] as { value: ValueOf[K]; confidence: number; evidence: Evidence[] };
    const cls = classOf(key, p);
    const seedBand = bandOf(p.confidence);
    const band = capBand(key, seedBand);
    const weak = BAND_CAPS[key] !== undefined;
    const section: Section = weak || (band === 'check' && cls !== 'defaulted') ? 'check' : cls === 'defaulted' ? 'default' : 'found';
    return {
      key, id: PROVENANCE_ID[key], value: p.value, proposed: p.value, class: cls, confidence: p.confidence,
      band, seedBand, capped: band !== seedBand, evidence: linesOf(p.evidence), section,
      state: section === 'check' ? 'open' : 'confirmed',
      ...(key === 'primary' || key === 'accent' ? { candidates: seed.candidates[key as 'primary' | 'accent'] } : {}),
    };
  };
  const n = seed.picks.neutral;
  return {
    format: FILE_REVIEW_FORMAT, factsFormat: seed.factsFormat, seedRule: seed.rule, id: seed.input.id,
    picks: {
      primary: pick('primary'), accent: pick('accent'), actionPalette: pick('actionPalette'),
      families: pick('families'), density: pick('density'), radiusScale: pick('radiusScale'),
    },
    neutral: { id: PROVENANCE_ID.neutral, value: n.value, class: classOf('neutral', n), confidence: n.confidence, evidence: linesOf(n.evidence) },
    fileColors: seed.fileColors, conflicts: [], noHome: [],
  };
};

const withPick = <K extends PickKey>(r: Review, key: K, next: Partial<ReviewPick<K>>): Review =>
  ({ ...r, picks: { ...r.picks, [key]: { ...r.picks[key], ...next } } });

/** Confirm a pick as proposed (or as changed). */
export const confirmPick = (r: Review, key: PickKey): Review =>
  r.picks[key].state === 'open' ? withPick(r, key, { state: 'confirmed' }) : r;

/** Change a pick's value, which confirms it. `null` on the accent is "No accent" (Q-SR7 A). */
export const changePick = <K extends PickKey>(r: Review, key: K, value: ValueOf[K]): Review =>
  withPick(r, key, { value, state: 'changed' } as Partial<ReviewPick<K>>);

/** Confirm every open pick and conflict. The screen calls it only on an explicit press (Q-SR6 A). */
export const acceptAll = (r: Review): Review => {
  let out = r;
  for (const k of PICK_ORDER) out = confirmPick(out, k);
  return { ...out, conflicts: out.conflicts.map((c) => (c.status === 'open' ? { ...c, status: 'accepted' as const } : c)) };
};

/** The picks still open, in screen order. */
export const openPicks = (r: Review): PickKey[] => PICK_ORDER.filter((k) => r.picks[k].state === 'open');

/** Q-SR6 A, and #2853 Q6 A for conflicts: the draft is usable only when no pick and no conflict is open. */
export const canUse = (r: Review): boolean => openPicks(r).length === 0 && r.conflicts.every((c) => c.status !== 'open');

const valuesOf = (r: Review): PickValues => ({
  primary: r.picks.primary.value, accent: r.picks.accent.value, actionPalette: r.picks.actionPalette.value,
  families: r.picks.families.value, density: r.picks.density.value, radiusScale: r.picks.radiusScale.value, neutral: r.neutral.value,
});

/** The confirmed draft as a `BrandInput`. Refused, naming the open picks, while anything is open. */
export const confirmedInput = (r: Review): BrandInput => {
  if (!canUse(r)) throw new Error(`review: the draft has open picks (${openPicks(r).join(', ') || 'none'}) or open conflicts; confirm them first`);
  return inputFromPicks(valuesOf(r), r.id);
};

export type ContrastFailure = { mode: string; role: string; ratio: number; against: string; min: number };
export type DraftCheck = { ok: boolean; refused: string | null; brokenAliases: number; modeChecks: number; modePass: number; failures: ContrastFailure[] };

/** The normal compile and contrast checks on a draft input: the engine compiles it (a refusal is reported, not
 *  thrown), every alias resolves, and every mode contrast contract holds. The same counts `cli.ts` gates on. */
export const checkDraft = (input: BrandInput): DraftCheck => {
  let theme: ReturnType<typeof brandTheme>, built: ReturnType<typeof buildTree>;
  try { theme = brandTheme(input); built = buildTree(theme); }
  catch (e) { return { ok: false, refused: (e as Error).message, brokenAliases: 0, modeChecks: 0, modePass: 0, failures: [] }; }
  const { stats, modes } = built;
  // The list `stats` counts (#6220), so a draft is never refused with no reason. A ratio that isn't a number reads 0 there (#5805).
  const failures: ContrastFailure[] = modes.flatMap((mr) => contrastChecks(mr, theme.colorFormat).filter((c) => c.ratio < c.min)
    .map((c) => ({ mode: mr.mode, role: c.role, ratio: c.ratio, against: c.against, min: c.min })));
  return {
    ok: stats.broken.length === 0 && stats.modePass === stats.modeChecks, refused: null,
    brokenAliases: stats.broken.length, modeChecks: stats.modeChecks, modePass: stats.modePass, failures,
  };
};

/** The sidecar (spike §3.2): every value with its provenance, the confirm state, and the empty conflict lists. */
export const reviewSidecar = (r: Review) => ({
  format: r.format,
  factsFormat: r.factsFormat,
  seedRule: r.seedRule,
  usable: canUse(r),
  values: [
    ...PICK_ORDER.map((k) => {
      const p = r.picks[k];
      return {
        id: p.id, lever: k, value: p.value, proposed: p.proposed, class: p.class, confidence: p.confidence, band: p.band,
        seedBand: p.seedBand, capped: p.capped, state: p.state, rule: r.seedRule,
        evidence: p.evidence.map(({ from, name, value, layers }) => ({ from, name, value, layers })),
        ...(p.candidates ? { candidates: p.candidates } : {}),
      };
    }),
    { id: r.neutral.id, lever: 'neutral', value: r.neutral.value, class: r.neutral.class, confidence: r.neutral.confidence, state: 'carried', rule: r.seedRule,
      evidence: r.neutral.evidence.map(({ from, name, value, layers }) => ({ from, name, value, layers })) },
  ],
  conflicts: r.conflicts,
  noHome: r.noHome,
});

/** The frontmatter key each value is written under. */
const KEY_OF: Record<PickKey | 'neutral', string> = {
  primary: 'primary', accent: 'brandColors', actionPalette: 'actionPalette', families: 'typography', density: 'density', radiusScale: 'radiusScale', neutral: 'neutral',
};

/** DRAFT: one provenance comment. */
const provenance = (id: string, cls: PickClass, band: string, confidence: number, state: string, ev: EvidenceLine[]): string =>
  `# ${id} ${cls} · ${band} ${confidence} · ${state} · ${ev[0]?.text ?? NO_EVIDENCE}`;

/**
 * The draft `design.md` (Q4 A): the review's current values as engine-native frontmatter, which `cli.ts` compiles, with
 * one `#` provenance comment per value, on the value's own line. A value the input leaves to the engine default (no
 * accent, the `primary` action palette) has no line, so its comment stands on a line of its own. Every value is
 * written, defaulted ones marked `defaulted`, so the file compiles to exactly `confirmedInput`'s input.
 */
export const reviewDesignMd = (r: Review): string => {
  const md = toDesignMd(inputFromPicks(valuesOf(r), r.id),
    `Drafted from a file facts report (${r.factsFormat}) by ${r.seedRule}. Each value's comment names its provenance; the sidecar holds the evidence.`);
  const lines = md.split('\n');
  const close = lines.indexOf('---', 1);
  const notes: Record<string, string> = {};
  for (const k of PICK_ORDER) {
    const p = r.picks[k];
    notes[KEY_OF[k]] = provenance(p.id, p.class, p.capped ? `${p.band} (capped)` : p.band, p.confidence, p.state, p.evidence);
  }
  notes.neutral = provenance(r.neutral.id, r.neutral.class, 'not scored', r.neutral.confidence, 'carried', r.neutral.evidence);
  const head = lines.slice(0, close).map((l) => {
    const key = l.slice(0, l.indexOf(':'));
    const note = notes[key];
    if (!note) return l;
    delete notes[key];
    return `${l}   ${note}`;
  });
  const orphans = PICK_ORDER.filter((k) => notes[KEY_OF[k]]).map((k) => `${notes[KEY_OF[k]]} · ${k} left to the engine default`);
  return [...head, ...orphans, ...lines.slice(close)].join('\n');
};
