/**
 * Mirrors '13. BOF Mass Balance' (rows 4-32). Fixed 80% hot-metal charge
 * share (D17). Only the cells on the critical path from 'Exhaustive
 * Results' are ported — D10 ('mass_pct_Fe_scrap') is a mislabeled, unused
 * cell in the source workbook (it references B26, the C-content-of-steel
 * input, not B27 as its variable name implies) and is not referenced
 * downstream, so it's intentionally omitted here.
 */
import { hotMetalFeFraction } from '../constants/hotMetalComposition.ts';

export interface BofMassBalanceResult {
  /** D19 — kg hot metal per ton liquid steel. */
  massHmPerTls: number;
  /** D20 — kg scrap per ton liquid steel. */
  massScrapPerTls: number;
}

const SHARE_HM_IN_CHARGE = 0.8; // D17

/**
 * @param pctCInSteel Model Inputs & Outputs!B26 (Carbon Content of Steel, default 0.001)
 * @param feFractionScrap Model Inputs & Outputs!B27 (Fe Content of Scrap, default 0.94) — this is
 *   what D11 ('mass_pct_SiO2_scrap', a mislabeled variable name) actually references and feeds
 *   into the Fe mass balance.
 * @param cContentOfHotMetal Model Inputs & Outputs!B31 (Carbon Content of Hot Metal, default 0.04)
 */
export function computeBofMassBalance(
  pctCInSteel: number,
  feFractionScrap: number,
  cContentOfHotMetal: number,
): BofMassBalanceResult {
  const feFractionHotMetal = hotMetalFeFraction(cContentOfHotMetal);

  const massBasisHm = 1000; // D24
  const massScrapFromBasis = (massBasisHm - massBasisHm * SHARE_HM_IN_CHARGE) / SHARE_HM_IN_CHARGE; // D25
  const feMassFromHmAndScrap = massBasisHm * feFractionHotMetal + massScrapFromBasis * feFractionScrap; // D27
  const steelMassFromHmAndScrap = feMassFromHmAndScrap / (1 - pctCInSteel); // D28

  const massHmPerTls = (massBasisHm / steelMassFromHmAndScrap) * 1000; // D31 (== D19)
  const massScrapPerTls = (massScrapFromBasis / steelMassFromHmAndScrap) * 1000; // D32 (== D20)

  return { massHmPerTls, massScrapPerTls };
}
