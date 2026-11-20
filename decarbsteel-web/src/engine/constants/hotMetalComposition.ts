/**
 * Hot metal (from BF/ESF) composition assumption, shared across sheets 11
 * (ESF), 12 (EAF), and 13 (BOF) — each references this same figure via a
 * chain of cross-sheet lookups (e.g. '13. BOF Mass Balance'!D13 ->
 * '12. EAF Mass & Energy Balance'!D18 -> '11. ESF Mass & Energy Balance'!D24).
 * Si content is a fixed assumption (Hage et al. 2021); C content comes from
 * the 'Carbon Content of Hot Metal' input (B31, aliased as B56 elsewhere in
 * the workbook, default 4%).
 */
export function hotMetalFeFraction(cContentOfHotMetal: number, siContentOfHotMetal = 0.004): number {
  return 1 - siContentOfHotMetal - cContentOfHotMetal;
}

export const HOT_METAL_SI_FRACTION_DEFAULT = 0.004;
