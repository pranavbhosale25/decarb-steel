/**
 * Mirrors '1. Blast Furnace' — six blocks: Conventional BF (no CCS, rows
 * 5-25), Conventional BF + CCS (27-38), BF with Scrap (43-65), BF with DRI
 * (69-149, both pellet grades x 6 DRI-source variants each, blended with a
 * DRI-ratio-scaled base), BF with H2 injection (151-173).
 *
 * DRI and H2-supply cost/emissions are taken as parameters (from
 * '2. Direct Reduction' and sheet07's computeH2Supply respectively) rather
 * than computed here — each sheet module is independently verifiable
 * against the workbook's cached values without requiring its full upstream
 * chain to exist.
 *
 * Every block includes a fixed Scope1 credit (D24/D64/D90/D172 in the
 * source): the carbon that ends up dissolved in hot metal (rather than
 * oxidized to CO2 during coke combustion) is subtracted out once per block.
 */
import type { MaterialPrices } from '../constants/materialPrices.ts';
import { MW } from '../constants/molecularWeights.ts';
import { rollupMaterials, type MaterialRollup } from './materialsCostHelper.ts';
import { DEFAULT_CCS_ASSUMPTIONS } from '../constants/carbonCapture.ts';

export interface BfBlockResult extends MaterialRollup {}

/** Rows 5-8 — NG/Coal/LumpOre/SinteredOre, identical across all 6 blocks. */
function fixedBurdenRows(p: MaterialPrices) {
  return [
    { quantity: 0.068, price: p.naturalGasPricePerTon, scope1Factor: p.naturalGasScope1PerTon, scope3Factor: p.naturalGasScope3 },
    { quantity: 0.049, price: p.coalPrice, scope1Factor: p.coalScope1, scope3Factor: p.coalScope3 },
    { quantity: 0.01, price: p.lumpOrePrice, scope1Factor: p.ironOreScope1, scope3Factor: p.ironOreScope3 },
    { quantity: 0.075, price: p.sinteredOrePrice, scope3Factor: p.sinterScope3 },
  ];
}

/** D24/D64/D90/D172 — dissolved-carbon Scope1 credit, applied once per block. */
function carbonCreditScope1(cContentOfHotMetal: number): number {
  return (-cContentOfHotMetal * MW.co2 * 1000) / MW.c;
}

// --------------------------------------------------------------------------
// Conventional BF, no CCS (rows 5-25)
// --------------------------------------------------------------------------

export function computeBfConventional(p: MaterialPrices, cContentOfHotMetal: number): BfBlockResult {
  const rollup = rollupMaterials([
    ...fixedBurdenRows(p),
    { quantity: 0.38, price: p.cokePrice, scope1Factor: p.cokeScope1, scope3Factor: p.cokeScope3 }, // row9
    { quantity: 1.4, price: p.bfGradePelletPrice, scope3Factor: p.bfGradePelletScope3 }, // row10
    { quantity: 0.035, price: p.scrapPrice, scope3Factor: p.scrapScope3 }, // row11
    { quantity: 0.08667, price: p.limestonePrice, scope1Factor: p.limestoneScope1 }, // row12
  ]);
  rollup.scope1 += carbonCreditScope1(cContentOfHotMetal); // D24
  return rollup;
}

// --------------------------------------------------------------------------
// Conventional BF + CCS (rows 27-38)
// --------------------------------------------------------------------------

export function computeBfWithCcs(
  base: BfBlockResult,
  p: MaterialPrices,
  greenElectricity: boolean,
  captureRate: number, // Model Inputs & Outputs!B37
  offGasToCaptureShare: number, // Model Inputs & Outputs!B38
  electricityKwhPerTco2: number = DEFAULT_CCS_ASSUMPTIONS.electricityKwhPerTco2,
  operatingCostUsdPerTco2: number = DEFAULT_CCS_ASSUMPTIONS.operatingCostUsdPerTco2,
): BfBlockResult {
  const electricityPrice = greenElectricity ? p.electricityGreenPrice : p.electricityConventionalPrice;
  const electricityScope2 = greenElectricity ? p.electricityGreenScope2 : p.electricityConventionalScope2;
  const captureFraction = captureRate * offGasToCaptureShare; // E30

  const electricityForCaptureKwh = (electricityKwhPerTco2 * base.scope1 * captureFraction) / 1000; // C30
  const co2CapturedKg = captureFraction * base.scope1; // C31

  const capturedScope1 = base.scope1 * (1 - captureFraction); // D35
  const captureElectricityCost = electricityForCaptureKwh * electricityPrice; // C36
  const captureElectricityScope2 = electricityScope2 * electricityForCaptureKwh; // E36
  const ccsOpexCost = co2CapturedKg * (operatingCostUsdPerTco2 / 1000); // C37; D31 converts $/t to $/kg

  return {
    variableCost: base.variableCost + captureElectricityCost + ccsOpexCost,
    scope1: capturedScope1,
    scope2: captureElectricityScope2,
    scope3: base.scope3,
  };
}

// --------------------------------------------------------------------------
// BF with Scrap (rows 43-65)
// --------------------------------------------------------------------------

export interface BfBurdenFromConstraints {
  /** '9. BF Operational Constraints'!B19 (or B20 if combineWithH2Injection), /1000 */
  cokeQtyPerThm: number;
  /** C19 (or C20), /1000 */
  limestoneQtyPerThm: number;
}

export function computeBfWithScrap(
  p: MaterialPrices,
  cContentOfHotMetal: number,
  burden: BfBurdenFromConstraints,
  pelletQtyPerThm: number, // '9. BF Operational Constraints'!C9/1000
  scrapQtyPerThm: number, // '9. BF Operational Constraints'!B9/1000
  h2InjectedQtyKgPerThm: number, // '9. BF Operational Constraints'!B14
  h2Supply: { costUsdPerKg: number; scope1: number; scope2: number; scope3: number },
): BfBlockResult {
  const rollup = rollupMaterials([
    ...fixedBurdenRows(p),
    { quantity: burden.cokeQtyPerThm, price: p.cokePrice, scope1Factor: p.cokeScope1, scope3Factor: p.cokeScope3 },
    { quantity: pelletQtyPerThm, price: p.bfGradePelletPrice, scope3Factor: p.bfGradePelletScope3 },
    { quantity: scrapQtyPerThm, price: p.scrapPrice, scope3Factor: p.scrapScope3 },
    { quantity: h2InjectedQtyKgPerThm, price: h2Supply.costUsdPerKg, scope1Factor: h2Supply.scope1, scope2Factor: h2Supply.scope2, scope3Factor: h2Supply.scope3 },
    { quantity: burden.limestoneQtyPerThm, price: p.limestonePrice, scope1Factor: p.limestoneScope1 },
  ]);
  rollup.scope1 += carbonCreditScope1(cContentOfHotMetal); // D64
  return rollup;
}

// --------------------------------------------------------------------------
// BF with DRI (rows 69-149) — base burden (rows 69-91) blended with one of
// 6 DRI-source variants (from '2. Direct Reduction'), for either pellet grade.
// --------------------------------------------------------------------------

export function computeBfWithDriBase(
  p: MaterialPrices,
  cContentOfHotMetal: number,
  burden: BfBurdenFromConstraints,
  driRatioQtyPerThm: number, // '9. BF Operational Constraints'!C41/1000
  h2ForDriCombineQtyPerThm: number, // '9. BF Operational Constraints'!B34/1000 — always 0 (dead cell in source)
  h2InjectedQtyKgPerThm: number, // '9. BF Operational Constraints'!B46
  h2Supply: { costUsdPerKg: number; scope1: number; scope2: number; scope3: number },
  driScope3PurchaseFactor: number, // Model Inputs & Outputs!B126 (Sinter Scope3, reused for this row per the workbook)
): BfBlockResult {
  const rollup = rollupMaterials([
    ...fixedBurdenRows(p),
    { quantity: burden.cokeQtyPerThm, price: p.cokePrice, scope1Factor: p.cokeScope1, scope3Factor: p.cokeScope3 },
    { quantity: driRatioQtyPerThm, price: p.bfGradePelletPrice, scope3Factor: p.bfGradePelletScope3 }, // row74
    { quantity: h2ForDriCombineQtyPerThm, price: driScope3PurchaseFactor }, // row75 (always 0 qty in source)
    { quantity: h2InjectedQtyKgPerThm, price: h2Supply.costUsdPerKg, scope1Factor: h2Supply.scope1, scope2Factor: h2Supply.scope2, scope3Factor: h2Supply.scope3 },
    { quantity: burden.limestoneQtyPerThm, scope1Factor: p.limestoneScope1 }, // row77 (price ref is B127=0 in source)
  ]);
  rollup.scope1 += carbonCreditScope1(cContentOfHotMetal); // D90
  return rollup;
}

export interface DriPurchaseCostEmissions {
  variableCost: number;
  scope1: number;
  scope2: number;
  scope3: number;
}

/** Rows 112-147 — blend the DRI-with-BF base with one DRI-source variant's
 * per-unit cost/emissions (from sheet 2), scaled by the DRI mass_iron quantity
 * ('9. BF Operational Constraints'!B41/1000, B72/1000, etc — NOT mass_pellet,
 * which is what the base burden's own row74 uses). */
export function computeBfWithDriVariant(
  base: BfBlockResult,
  massIronQtyPerThm: number,
  driVariant: DriPurchaseCostEmissions,
): BfBlockResult {
  const driRatioQtyPerThm = massIronQtyPerThm;
  return {
    variableCost: base.variableCost + driRatioQtyPerThm * driVariant.variableCost,
    scope1: base.scope1 + driRatioQtyPerThm * driVariant.scope1,
    scope2: base.scope2 + driRatioQtyPerThm * driVariant.scope2,
    scope3: base.scope3 + driRatioQtyPerThm * driVariant.scope3,
  };
}

// --------------------------------------------------------------------------
// BF with H2 injection (rows 151-173)
// --------------------------------------------------------------------------

export function computeBfWithH2Injection(
  p: MaterialPrices,
  cContentOfHotMetal: number,
  cokeQtyPerThm: number, // '9. BF Operational Constraints'!B85/1000
  massPelletQtyPerThm: number, // '9. BF Operational Constraints'!C74/1000 (mass_pellet)
  massIronQtyPerThm: number, // '9. BF Operational Constraints'!B74/1000 (mass_iron)
  h2InjectedQtyKgPerThm: number, // '9. BF Operational Constraints'!B79
  limestoneQtyPerThm: number, // '9. BF Operational Constraints'!C85/1000
  h2Supply: { costUsdPerKg: number; scope1: number; scope2: number; scope3: number },
): BfBlockResult {
  const rollup = rollupMaterials([
    ...fixedBurdenRows(p),
    { quantity: cokeQtyPerThm, price: p.cokePrice, scope1Factor: p.cokeScope1, scope3Factor: p.cokeScope3 },
    { quantity: massPelletQtyPerThm, price: p.bfGradePelletPrice, scope3Factor: p.bfGradePelletScope3 }, // row156
    { quantity: massIronQtyPerThm, price: p.sinterScope3 }, // row157 — D157 references B126 (Sinter Scope3=262) but used as a price here, a workbook quirk preserved verbatim
    { quantity: h2InjectedQtyKgPerThm, price: h2Supply.costUsdPerKg, scope1Factor: h2Supply.scope1, scope2Factor: h2Supply.scope2, scope3Factor: h2Supply.scope3 },
    { quantity: limestoneQtyPerThm, price: p.scrapScope3, scope1Factor: p.limestoneScope1 }, // row159 — D159 references B127 (Scrap Scope3=0) as price
  ]);
  rollup.scope1 += carbonCreditScope1(cContentOfHotMetal); // D172
  return rollup;
}
