/**
 * Mirrors '5. Electric Arc Furnace' — the cost/emissions rollup for the four
 * EAF charge types computed by sheet 12 (mass/energy balance): Scrap-only
 * (rows 5-24), DRI-direct (rows 27-124, "constant" materials common to all
 * 6 DRI variants x 2 pellet grades, blended with the DRI variant material
 * itself from sheet 2), Hot-Metal-from-ESF (rows 127-207, same shape using
 * sheet 3's ESF-blended DRI variants), and Pig Iron (rows 209-233, single
 * flat rollup pulling the Pig Iron material straight from sheet 1's
 * conventional BF block).
 *
 * Two workbook quirks preserved verbatim (not "corrected"):
 * - The DR-grade DRI-direct instance's Oxygen quantity ('I273') is actually
 *   a MASS (moles O2 * 32) mislabeled as Nm3 — every other block/grade uses
 *   the real ideal-gas Nm3 conversion. See EafBlockResult.totalMolesO2PerTls.
 * - The Pig Iron block's Electrodes Scope1 factor references a blank cell
 *   (Model Inputs & Outputs!B303) instead of the standard electrodes-price
 *   cell every other block uses, making it 0 instead of ~0.00367.
 */
import type { MaterialPrices } from '../constants/materialPrices.ts';
import { MW } from '../constants/molecularWeights.ts';
import { rollupMaterials, type MaterialRollup } from './materialsCostHelper.ts';
import type { EafBlockResult } from './sheet12-eafMassEnergyBalance.ts';

export type PelletGrade = 'BF-Grade' | 'DR-Grade';

// NG quantity is a fixed 0.44 MMBtu/tLS for every block except Hot-Metal-from-ESF
// (always 0, D356 in the workbook). Its Scope1 (mass CO2 from NG-carbon combustion)
// is therefore also a fixed constant wherever NG is used, independent of any
// per-block mass balance — computed once here rather than threaded through sheet 12.
const NG_QUANTITY_STANDARD = 0.44; // MMBtu/tLS
const MJ_PER_MMBTU = 1055;
const CH4_LHV = 50;
const NG_SCOPE1_STANDARD = (() => {
  const massCNg = ((NG_QUANTITY_STANDARD * MJ_PER_MMBTU) / CH4_LHV) * (MW.c / MW.ch4);
  const molesCNg = massCNg / MW.c;
  return molesCNg * MW.co2;
})(); // 25.531

const CO_TO_CO2_RATIO = MW.co2 / MW.co; // 44/28, converts CO mass -> CO2-equivalent Scope1

function electricityTerms(p: MaterialPrices, greenElectricity: boolean) {
  return {
    price: greenElectricity ? p.electricityGreenPrice : p.electricityConventionalPrice,
    scope2: greenElectricity ? p.electricityGreenScope2 : p.electricityConventionalScope2,
  };
}

/** Rows 8/33/133/215 — Electrodes, identical everywhere except Pig Iron's Scope1 quirk. */
function electrodesRow(p: MaterialPrices, scope1Factor: number) {
  return { quantity: 2, price: p.electrodesPrice, scope1Factor, scope3Factor: p.eafBofElectrodesScope3 / 1000 };
}

/** The 8-material table shared by every block's "constant" section (rows 16-23 / 50-57 /
 * 60-67 / 142-149 / 224-232), differing only in oxygen quantity, NG quantity/Scope1
 * eligibility, electrodes Scope1 factor, and the two carbon-derived Scope1 add-ons. */
function commonMaterialsRollup(
  p: MaterialPrices,
  block: EafBlockResult,
  oxygenNm3: number,
  ngQuantityMmbtu: number,
  electrodesScope1Factor: number,
  greenElectricity: boolean,
  /** Defaults to the pure lime mass. The Hot-Metal-from-ESF block passes
   *  massDolomaPerTls + massLimePerTls instead — its 'Burnt Lime' row (D390,
   *  labeled "Amount of flux" at its own source row) references the combined
   *  doloma+lime flux total rather than pure lime, a genuine workbook quirk
   *  (D389, "Amount of lime", is never actually referenced by sheet 5). */
  limeQuantityPerTls: number = block.massLimePerTls,
): MaterialRollup {
  const elec = electricityTerms(p, greenElectricity);
  const rollup = rollupMaterials([
    { quantity: oxygenNm3, price: p.oxygenPrice, scope3Factor: p.oxygenScope3 },
    { quantity: block.electricityKwhPerTls, price: elec.price, scope2Factor: elec.scope2 },
    { quantity: ngQuantityMmbtu, price: p.naturalGasPricePerMmbtu, scope3Factor: p.naturalGasScope3 },
    electrodesRow(p, electrodesScope1Factor),
    { quantity: block.massScrapPerTls / 1000, price: p.scrapPrice, scope3Factor: p.scrapScope3 },
    { quantity: block.massInjectedCarbonPerTls / 0.806 / 1000, price: p.coalPrice, scope3Factor: p.coalScope3 },
    { quantity: block.massDolomaPerTls / 1000, price: p.burntDolomaPrice, scope3Factor: p.burntDolomaScope3 },
    { quantity: limeQuantityPerTls / 1000, price: p.burntLimePrice, scope3Factor: p.burntLimeScope3 },
  ]);
  const ngScope1 = ngQuantityMmbtu > 0 ? NG_SCOPE1_STANDARD : 0;
  rollup.scope1 +=
    ngScope1 + block.massCoFromPrimaryPerTls * CO_TO_CO2_RATIO + block.massCoFromInjectedCarbonPerTls * CO_TO_CO2_RATIO;
  return rollup;
}

/**
 * Electrodes Scope 1 factor (kg CO2 per kg electrode). The workbook's E8 is
 * B97/1000, the electrode PRICE divided by 1000 (~0.0037), and never reads the
 * stated factor B110 = 3.663 (WB-005). corrected-v1 uses B110.
 */
function electrodesScope1Factor(p: MaterialPrices, corrected: boolean): number {
  return corrected ? p.eafBofElectrodesScope1 : p.electrodesPrice / 1000;
}

// --------------------------------------------------------------------------
// Scrap-only (rows 5-24)
// --------------------------------------------------------------------------

/** Row 24 ('Total'). */
export function computeEafScrapCostEmissions(
  p: MaterialPrices,
  block: EafBlockResult,
  greenElectricity: boolean,
  corrected = false,
): MaterialRollup {
  return commonMaterialsRollup(p, block, block.nm3O2PerTls, NG_QUANTITY_STANDARD, electrodesScope1Factor(p, corrected), greenElectricity);
}

// --------------------------------------------------------------------------
// DRI-direct (rows 27-124)
// --------------------------------------------------------------------------

/** Rows 58/68 ('Total', "constant across all with DRI in feed"). */
export function computeEafDriCommonCostEmissions(
  p: MaterialPrices,
  grade: PelletGrade,
  block: EafBlockResult,
  greenElectricity: boolean,
  corrected = false,
): MaterialRollup {
  // WB-003: the workbook's DR-grade oxygen row reads I273 = moles O2 x 32 (kg), not
  // Nm3 like every other block. corrected-v1 uses the ideal-gas Nm3 for both grades.
  const oxygenNm3 = corrected || grade === 'BF-Grade' ? block.nm3O2PerTls : block.totalMolesO2PerTls * MW.o2;
  return commonMaterialsRollup(p, block, oxygenNm3, NG_QUANTITY_STANDARD, electrodesScope1Factor(p, corrected), greenElectricity);
}

/** Rows 90/93/96/99/102/105 (BF-grade) or 109/112/115/118/121/124 (DR-grade) — one per DRI variant. */
export function computeEafDriVariantCostEmissions(
  common: MaterialRollup,
  massPrimaryPerTls: number, // '12. EAF...'!$D$31 (BF) or $E$31 (DR)
  driVariant: MaterialRollup, // '2. Direct Reduction' variant output for the matching grade
): MaterialRollup {
  const driQtyTons = massPrimaryPerTls / 1000;
  return {
    variableCost: common.variableCost + driQtyTons * driVariant.variableCost,
    scope1: common.scope1 + driQtyTons * driVariant.scope1,
    scope2: common.scope2 + driQtyTons * driVariant.scope2,
    scope3: common.scope3 + driQtyTons * driVariant.scope3,
  };
}

// --------------------------------------------------------------------------
// Hot-Metal-from-ESF (rows 127-207) — same shape as DRI-direct, but fed by an
// ESF-blended DRI variant (sheet 3) instead of sheet 2's DRI-direct variant,
// and with NG quantity fixed at 0 (D132/C132 always 0 in the workbook).
// --------------------------------------------------------------------------

/** Row 150 ('Total', "constant across all with Hot Metal in feed from ESF"). */
export function computeEafHotMetalCommonCostEmissions(
  p: MaterialPrices,
  block: EafBlockResult,
  greenElectricity: boolean,
  corrected = false,
): MaterialRollup {
  // WB-006: the workbook's Burnt Lime row reads D390 (lime + doloma) instead of
  // D389 (lime only). corrected-v1 uses the lime mass.
  const limeQuantity = corrected ? block.massLimePerTls : block.massDolomaPerTls + block.massLimePerTls;
  return commonMaterialsRollup(p, block, block.nm3O2PerTls, 0, electrodesScope1Factor(p, corrected), greenElectricity, limeQuantity);
}

/** Rows 173/176/179/182/185/188 (BF-grade) or 192/195/198/201/204/207 (DR-grade). */
export function computeEafHotMetalVariantCostEmissions(
  common: MaterialRollup,
  massPrimaryPerTls: number, // '12. EAF...'!$D$37/1000-equivalent basis, driven by the ESF's own DRI mass
  esfVariant: MaterialRollup, // '3. Electric Smelting Furnace' variant output for the matching grade
): MaterialRollup {
  const qtyTons = massPrimaryPerTls / 1000;
  return {
    variableCost: common.variableCost + qtyTons * esfVariant.variableCost,
    scope1: common.scope1 + qtyTons * esfVariant.scope1,
    scope2: common.scope2 + qtyTons * esfVariant.scope2,
    scope3: common.scope3 + qtyTons * esfVariant.scope3,
  };
}

// --------------------------------------------------------------------------
// Pig Iron (rows 209-233) — single flat rollup, no DRI-style variants; the
// Pig Iron material itself comes straight from sheet 1's conventional BF.
// --------------------------------------------------------------------------

/** Row 233 ('Total'). */
export function computeEafPigIronCostEmissions(
  p: MaterialPrices,
  block: EafBlockResult,
  pigIronMaterial: MaterialRollup, // '1. Blast Furnace' conventional-BF output (computeBfConventional)
  greenElectricity: boolean,
  corrected = false,
): MaterialRollup {
  // WB-004: the workbook's E215 references blank cell B303, so pig-iron electrode
  // Scope 1 is 0. corrected-v1 uses the same factor as every other EAF block.
  const electrodesScope1 = corrected ? p.eafBofElectrodesScope1 : 0;
  const common = commonMaterialsRollup(p, block, block.nm3O2PerTls, NG_QUANTITY_STANDARD, electrodesScope1, greenElectricity);
  const qtyTons = block.massPrimaryPerTls / 1000;
  return {
    variableCost: common.variableCost + qtyTons * pigIronMaterial.variableCost,
    scope1: common.scope1 + qtyTons * pigIronMaterial.scope1,
    scope2: common.scope2 + qtyTons * pigIronMaterial.scope2,
    scope3: common.scope3 + qtyTons * pigIronMaterial.scope3,
  };
}
