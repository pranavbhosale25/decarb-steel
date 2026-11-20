/**
 * Mirrors '7. Hydrogen Options & Inputs' — a literal cost/emissions
 * reference table for off-site (purchased) and on-site H2 production
 * pathways (rows 27-49), looked up via XLOOKUP against the user's
 * Off-Site/On-Site Production Method selectors (B68/B69) and blended by
 * bound (B71 cost / B74 emissions) and on-site production share (B70).
 *
 * IMPORTANT: off-site and on-site emissions do NOT blend into one number.
 * Confirmed by reading '2. Direct Reduction' row 27 (D27=B96 cost, E27=B111
 * on-site Scope1, F27=B115 on-site Scope2, G27=B130 off-site Scope3) — every
 * H2-consuming row in that sheet multiplies its H2 quantity by these three
 * *separately*. On-site production becomes the STEEL PLANT's own Scope1/2
 * (it's happening at the plant); off-site (purchased) H2 stays Scope3. An
 * earlier version of this module wrongly blended everything into one
 * "emissionsKgPerKg" field — invisible while on-site share (B70) was 0 in
 * every tested scenario, but wrong the moment it isn't.
 *
 * On-site production's own cost/Scope1/Scope2 mid-values come from sheet 8
 * (see sheet08-hydrogenProduction.ts); this module applies the bound
 * (upper/mid/lower = mid*1.1/mid/mid*0.9, confirmed via '7. Hydrogen Options
 * & Inputs'!C39:E42 and C46:H49 — a uniform +-10% sensitivity band, unlike
 * off-site's genuinely distinct researched low/mid/high data points) and the
 * on-site production share.
 */
import { computeOnsiteH2Production, type OnsiteH2Result } from './sheet08-hydrogenProduction.ts';
import type { MaterialPrices } from '../constants/materialPrices.ts';

export type H2CostBound = 'Assume Upper Bound' | 'Assume Middle Value' | 'Assume Lower Bound' | 'Enter Custom Value Below';

export interface OffsiteH2Option {
  method: string;
  costLowUsdPerKg: number;
  costMidUsdPerKg: number;
  costHighUsdPerKg: number;
  emissionsLowKgPerKg: number;
  emissionsMidKgPerKg: number;
  emissionsHighKgPerKg: number;
}

/** Rows 27-35 — 'Purchased/Offsite Production' table. */
export const OFFSITE_H2_OPTIONS: readonly OffsiteH2Option[] = [
  { method: 'Coal Gasification', costLowUsdPerKg: 2.61, costMidUsdPerKg: 2.93, costHighUsdPerKg: 4.65, emissionsLowKgPerKg: 18, emissionsMidKgPerKg: 20, emissionsHighKgPerKg: 28.6 },
  { method: 'Coal Gasification (+CCS)', costLowUsdPerKg: 3.18, costMidUsdPerKg: 3.5, costHighUsdPerKg: 5.22, emissionsLowKgPerKg: 0, emissionsMidKgPerKg: 4.1, emissionsHighKgPerKg: 0 },
  { method: 'Steam Methane Reformation', costLowUsdPerKg: 0.57, costMidUsdPerKg: 1.2, costHighUsdPerKg: 2.27, emissionsLowKgPerKg: 9.8, emissionsMidKgPerKg: 10, emissionsHighKgPerKg: 10.1 },
  { method: 'Steam Methane Reformation (+CCS)', costLowUsdPerKg: 1.13, costMidUsdPerKg: 1.86, costHighUsdPerKg: 3.52, emissionsLowKgPerKg: 4, emissionsMidKgPerKg: 4.6, emissionsHighKgPerKg: 4.8 },
  { method: 'Electrolysis (Green Sources)', costLowUsdPerKg: 2.93, costMidUsdPerKg: 4.68 * 1.13, costHighUsdPerKg: 7.22, emissionsLowKgPerKg: 0, emissionsMidKgPerKg: 0, emissionsHighKgPerKg: 0 },
  { method: 'Electrolysis (Nuclear Electricity)', costLowUsdPerKg: 3.19, costMidUsdPerKg: (2.18 + 5.92) / 2, costHighUsdPerKg: 4.33, emissionsLowKgPerKg: 0, emissionsMidKgPerKg: 0, emissionsHighKgPerKg: 0 },
  { method: 'Electrolysis (Conventional Sources)', costLowUsdPerKg: 2.93, costMidUsdPerKg: ((2.93 + 7.22) / 2) * 1.22, costHighUsdPerKg: 7.22, emissionsLowKgPerKg: (39 * 364.2) / 1000, emissionsMidKgPerKg: 17.52, emissionsHighKgPerKg: (55 * 364.2) / 1000 },
  { method: 'Geological/Stimulated Geological Hydrogen', costLowUsdPerKg: 0.54, costMidUsdPerKg: (0.54 + 0.92) / 2 / 1.07, costHighUsdPerKg: 0.92, emissionsLowKgPerKg: 0.4 * 0.9, emissionsMidKgPerKg: 0.4, emissionsHighKgPerKg: 0.4 * 1.1 },
  { method: 'Methane Pyrolysis', costLowUsdPerKg: 1.59 * 1.08, costMidUsdPerKg: 2, costHighUsdPerKg: 3.25 * 1.08, emissionsLowKgPerKg: 0, emissionsMidKgPerKg: 0, emissionsHighKgPerKg: 0 },
];

function findOffsiteOption(method: string): OffsiteH2Option {
  const option = OFFSITE_H2_OPTIONS.find((o) => o.method === method);
  if (!option) throw new Error(`Unknown off-site H2 production method: ${method}`);
  return option;
}

function selectOffsiteBound(option: OffsiteH2Option, bound: H2CostBound, kind: 'cost' | 'emissions', customValue: number | null): number {
  if (kind === 'cost') {
    if (bound === 'Assume Upper Bound') return option.costHighUsdPerKg;
    if (bound === 'Assume Middle Value') return option.costMidUsdPerKg;
    if (bound === 'Assume Lower Bound') return option.costLowUsdPerKg;
    return customValue ?? 0; // 'Enter Custom Value Below'
  }
  if (bound === 'Assume Upper Bound') return option.emissionsHighKgPerKg;
  if (bound === 'Assume Middle Value') return option.emissionsMidKgPerKg;
  if (bound === 'Assume Lower Bound') return option.emissionsLowKgPerKg;
  return customValue ?? 0;
}

/** On-site table's bound is always mid*0.9/mid/mid*1.1 (a uniform sensitivity band), not
 * distinct researched data points like the off-site table. 'Enter Custom Value Below'
 * uses ONE shared custom cell for both Scope1 and Scope2 (confirmed: '7. Hydrogen
 * Options & Inputs'!D46 and D49's "Custom" branches both reference the same B76). */
function selectOnsiteBound(mid: number, bound: H2CostBound, customValue: number | null): number {
  if (bound === 'Assume Upper Bound') return mid * 1.1;
  if (bound === 'Assume Middle Value') return mid;
  if (bound === 'Assume Lower Bound') return mid * 0.9;
  return customValue ?? 0;
}

export interface H2SupplyResult {
  /** Model Inputs & Outputs!B96 — blended $/kg H2 cost (off-site and on-site both contribute). */
  costUsdPerKg: number;
  /** Model Inputs & Outputs!B111 — on-site H2 Scope1 x on-site share. Becomes the STEEL
   *  PLANT's own Scope1 (on-site production happens at the plant), not Scope3. */
  onsiteScope1KgPerKg: number;
  /** Model Inputs & Outputs!B115 — on-site H2 Scope2 x on-site share. Becomes the plant's own Scope2. */
  onsiteScope2KgPerKg: number;
  /** Model Inputs & Outputs!B130 — off-site (purchased) H2 Scope3 x (1 - on-site share). */
  offsiteScope3KgPerKg: number;
}

/**
 * @param offsiteMethod Model Inputs & Outputs!B68
 * @param costBound Model Inputs & Outputs!B71 (also selects the on-site cost bound)
 * @param emissionsBound Model Inputs & Outputs!B74 (also selects the on-site Scope1/Scope2 bound)
 * @param onsiteShare Model Inputs & Outputs!B70 (0-1)
 * @param onsiteMethod Model Inputs & Outputs!B69 — required only if onsiteShare > 0
 * @param materialPrices needed to compute on-site Electrolysis (Green)'s Scope2 (see sheet08)
 * @param customOffsiteCost Model Inputs & Outputs!B72 (used only if costBound is 'Enter Custom Value Below')
 * @param customOffsiteEmissions Model Inputs & Outputs!B75
 * @param customOnsiteCost Model Inputs & Outputs!B73
 * @param customOnsiteEmissions Model Inputs & Outputs!B76 (shared by both on-site Scope1 and Scope2)
 */
export function computeH2Supply(
  offsiteMethod: string,
  costBound: H2CostBound,
  emissionsBound: H2CostBound,
  onsiteShare: number,
  onsiteMethod: string | null = null,
  materialPrices: MaterialPrices | null = null,
  customOffsiteCost: number | null = null,
  customOffsiteEmissions: number | null = null,
  customOnsiteCost: number | null = null,
  customOnsiteEmissions: number | null = null,
): H2SupplyResult {
  const option = findOffsiteOption(offsiteMethod);
  const offsiteCost = selectOffsiteBound(option, costBound, 'cost', customOffsiteCost);
  const offsiteEmissions = selectOffsiteBound(option, emissionsBound, 'emissions', customOffsiteEmissions);

  let onsite: OnsiteH2Result = { costUsdPerKg: 0, scope1KgPerKg: 0, scope2KgPerKg: 0 };
  if (onsiteShare > 0 && onsiteMethod && materialPrices) {
    onsite = computeOnsiteH2Production(onsiteMethod, materialPrices);
  }
  const onsiteCostBounded = selectOnsiteBound(onsite.costUsdPerKg, costBound, customOnsiteCost);
  const onsiteScope1Bounded = selectOnsiteBound(onsite.scope1KgPerKg, emissionsBound, customOnsiteEmissions);
  const onsiteScope2Bounded = selectOnsiteBound(onsite.scope2KgPerKg, emissionsBound, customOnsiteEmissions);

  return {
    costUsdPerKg: offsiteCost * (1 - onsiteShare) + onsiteCostBounded * onsiteShare,
    onsiteScope1KgPerKg: onsiteScope1Bounded * onsiteShare,
    onsiteScope2KgPerKg: onsiteScope2Bounded * onsiteShare,
    offsiteScope3KgPerKg: offsiteEmissions * (1 - onsiteShare),
  };
}
