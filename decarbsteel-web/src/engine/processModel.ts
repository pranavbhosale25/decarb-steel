/**
 * The per-sheet intermediates behind the 53-pathway rollup, surfaced so the
 * UI's "Process model (sheets 1-14)" drill-down can show the math each
 * pathway result is built from.
 *
 * This is pure plumbing, not new computation: calculate() already derives
 * every value here as a local while assembling the pathway rows — this bundle
 * just stops throwing them away. Each sheet module was deliberately written to
 * return a named struct rather than bare numbers so this could be added later
 * without reworking any of them.
 *
 * Sheet 14 ('Enthalpy Calculations') has no entry of its own: it is a Shomate
 * coefficient table that sheets 10/11/12 call into, not a stage of the process.
 * Its contribution surfaces inside those sheets' energy terms instead.
 */
import type { MaterialRollup } from './sheets/materialsCostHelper.ts';
import type { BfOperationalConstraints } from './sheets/sheet09-bfOperationalConstraints.ts';
import type { BofMassBalanceResult } from './sheets/sheet13-bofMassBalance.ts';
import type {
  DriCompositionResult, NgH2SplitResult, H2PreheatEnergyResult,
} from './sheets/sheet10-driMassEnergyBalance.ts';
import type { EsfMassBalanceResult } from './sheets/sheet11-esfMassEnergyBalance.ts';
import type { EafBlocksResult } from './sheets/sheet12-eafMassEnergyBalance.ts';
import type { H2SupplyResult } from './sheets/sheet07-hydrogenOptions.ts';
import type { OnsiteH2Result } from './sheets/sheet08-hydrogenProduction.ts';
import type { ProductionCostSizing, ProductionCostResult } from './sheets/sheet06-productionCost.ts';

/** The six DRI reduction variants every DRI-fed route is computed for. */
export interface DriVariantRollups {
  ng: MaterialRollup;
  ngCcs: MaterialRollup;
  h2Elec: MaterialRollup;
  h2Ng: MaterialRollup;
  h2H2: MaterialRollup;
  flex: MaterialRollup;
}

/** Display order + labels for DriVariantRollups, shared by every sheet page that shows them. */
export const DRI_VARIANT_KEYS = ['ng', 'ngCcs', 'h2Elec', 'h2Ng', 'h2H2', 'flex'] as const;
export const DRI_VARIANT_LABELS: Record<(typeof DRI_VARIANT_KEYS)[number], string> = {
  ng: 'NG-DRI',
  ngCcs: 'NG(CCS)-DRI',
  h2Elec: 'H₂-DRI (elec. preheat)',
  h2Ng: 'H₂-DRI (NG preheat)',
  h2H2: 'H₂-DRI (H₂ preheat)',
  flex: 'Flex-DRI',
};

export interface ProcessModel {
  /** '9. BF Operational Constraints' — resolves the MAX scrap/DRI sentinels. */
  bfConstraints: BfOperationalConstraints;
  /** '13. BOF Mass Balance' */
  bofMassBalance: BofMassBalanceResult;
  /** '10. DRI Mass & Energy Balance' */
  driMassEnergy: {
    bfGrade: DriCompositionResult;
    drGrade: DriCompositionResult;
    ngH2Split: NgH2SplitResult;
    h2PreheatBfGrade: H2PreheatEnergyResult;
    h2PreheatDrGrade: H2PreheatEnergyResult;
  };
  /** '11. ESF Mass & Energy Balance' (electricity term via sheet 14's enthalpies). */
  esfMassEnergy: {
    bfGrade: { mass: EsfMassBalanceResult; electricityKwhPerTls: number };
    drGrade: { mass: EsfMassBalanceResult; electricityKwhPerTls: number };
  };
  /** '12. EAF Mass & Energy Balance' */
  eafMassEnergy: EafBlocksResult;
  /** '7. Hydrogen Options & Inputs' — the blended on/off-site supply actually consumed. */
  h2Supply: H2SupplyResult;
  /** '8. Hydrogen Production' — the on-site production option's own unblended figures. */
  onsiteH2: OnsiteH2Result;
  /** '1. Blast Furnace' */
  blastFurnace: {
    conventional: MaterialRollup;
    withCcs: MaterialRollup;
    withScrap: MaterialRollup;
    withH2Injection: MaterialRollup;
    withDriBfGrade: DriVariantRollups;
    withDriDrGrade: DriVariantRollups;
  };
  /** '2. Direct Reduction' */
  directReduction: { bfGrade: DriVariantRollups; drGrade: DriVariantRollups };
  /** '3. Electric Smelting Furnace' */
  esf: { bfGrade: DriVariantRollups; drGrade: DriVariantRollups };
  /** '4. Basic Oxygen Furnace' — the charge-side base before a hot-metal source is blended in. */
  bof: { base: MaterialRollup };
  /** '5. Electric Arc Furnace' — per charge type, before the DRI/ESF variant is blended in. */
  eaf: {
    scrapOnly: MaterialRollup;
    driCommonBfGrade: MaterialRollup;
    driCommonDrGrade: MaterialRollup;
    hotMetalCommon: MaterialRollup;
    pigIron: MaterialRollup;
  };
  /** '6. Production Cost' — CAPEX/maintenance/labor per plant configuration row (4-21). */
  productionCost: {
    sizing: ProductionCostSizing;
    byConfigRow: Record<number, ProductionCostResult>;
  };
}
