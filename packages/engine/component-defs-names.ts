/**
 * THE COMPONENT-DEFS EXPORT'S FILE NAMES (#3429), apart from the export itself.
 *
 * `component-defs-export.ts` reaches the definitions' projector, so the web studio's main bundle cannot import it. The
 * web Studio lists these names in the Export dialog before it loads the definitions on demand, so the names and the
 * stems they use live here, with no imports, and both the export and the web reach them.
 */

/**
 * THE PUBLISHED NAME (#1325, owner decision Q-CC1 A item 2). Each entry in the export is one component's COMPONENT
 * CONTRACT, its spec as data (Nathan Curtis, *Component Contracts and Schemas*), so the file is published under a
 * contract name. The exact name is the owner's: `component-contracts` is the recommendation built here, held in this one
 * constant so a rename is a one-line change. The `ComponentDef` type keeps its name (decision item 3).
 */
export const COMPONENT_CONTRACTS_STEM = 'component-contracts';

/** The file names an export is written under: the contract-named file and its Specs projection, brand-neutral
 *  (`component-contracts.json`) or prefixed with a brand id (`<brand>.component-contracts.json`). The projection keeps the
 *  export's old stem. The old name itself, `component-defs.json`, went in #5484 (Q-EX14 A). */
export const componentDefsFileNames = (brandId: string | null): { contracts: string; specs: string } => {
  const pre = brandId ? `${brandId}.` : '';
  return {
    contracts: `${pre}${COMPONENT_CONTRACTS_STEM}.json`,
    specs: `${pre}component-defs.specs.json`,
  };
};
