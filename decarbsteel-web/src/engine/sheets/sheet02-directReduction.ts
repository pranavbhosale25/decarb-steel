/**
 * Mirrors '2. Direct Reduction' — a shared base (pellet consumption +
 * oxygen + electricity, rows 5-14 for BF-grade / 69-78 for DR-grade) plus
 * six DRI-source variants (NG-DRI, NG-DRI+CCS, H2-DRI x3 preheat sources,
 * Flex-DRI), each adding its own rows on top of the base.
 *
 * Takes sheet 10's (DRI mass/energy balance) and sheet 7's (H2 supply)
 * outputs as parameters rather than importing those modules directly, so
 * this sheet is independently verifiable against cached values.
 */
import type { MaterialPrices } from '../constants/materialPrices.ts';
import { rollupMaterials, type MaterialRollup } from './materialsCostHelper.ts';

export type PelletGrade = 'BF-Grade' | 'DR-Grade';

export interface H2SupplyCostEmissions {
  costUsdPerKg: number;
  /** Model Inputs & Outputs!B111 — on-site H2 Scope1 (sheet07's onsiteScope1KgPerKg). */
  scope1: number;
  /** Model Inputs & Outputs!B115 — on-site H2 Scope2 (sheet07's onsiteScope2KgPerKg). */
  scope2: number;
  /** Model Inputs & Outputs!B130 — off-site H2 Scope3 (sheet07's offsiteScope3KgPerKg). */
  scope3: number;
}

/** Rows 5-14 (BF-grade) / 69-78 (DR-grade) — pellet + oxygen + electricity base. */
export function computeDriBase(
  p: MaterialPrices,
  grade: PelletGrade,
  driYieldPerBasis: number, // '10. DRI Mass & Energy Balance'!B9 (BF) or H9 (DR)
  greenElectricity: boolean,
  corrected = false,
): MaterialRollup {
  // TS-003: D5 ('Pelletized Iron Ore - BF Grade') prices from B83 (Sintered Ore), not
  // B84 (BF-grade pellets). Both default to 163.2, so it only shows when one is edited.
  const pelletPrice = grade === 'BF-Grade' ? (corrected ? p.bfGradePelletPrice : p.sinteredOrePrice) : p.drGradePelletPrice;
  const pelletScope3 = grade === 'BF-Grade' ? p.bfGradePelletScope3 : p.drGradePelletScope3;
  const electricityPrice = greenElectricity ? p.electricityGreenPrice : p.electricityConventionalPrice;
  const electricityScope2 = greenElectricity ? p.electricityGreenScope2 : p.electricityConventionalScope2;

  return rollupMaterials([
    { quantity: driYieldPerBasis / 1000, price: pelletPrice, scope3Factor: pelletScope3 }, // row5/69
    { quantity: 15, price: p.oxygenPrice, scope3Factor: p.oxygenScope3 }, // row6/70
    { quantity: 105, price: electricityPrice, scope2Factor: electricityScope2 }, // row7/71
  ]);
}

function addToBase(base: MaterialRollup, delta: Partial<MaterialRollup>): MaterialRollup {
  return {
    variableCost: base.variableCost + (delta.variableCost ?? 0),
    scope1: base.scope1 + (delta.scope1 ?? 0),
    scope2: base.scope2 + (delta.scope2 ?? 0),
    scope3: base.scope3 + (delta.scope3 ?? 0),
  };
}

/** Rows 20/38-39 (BF) or 84/102-103 (DR) — NG-DRI variant. */
export function computeDriNg(
  base: MaterialRollup,
  p: MaterialPrices,
  reformerGasQty: number, // '10. DRI...'!C9 (BF) / I9 (DR)
  finalNgQty: number, // '10. DRI...'!D9 (BF) / J9 (DR) — already CO2-mass-equivalent, used directly as Scope1
): MaterialRollup {
  const cost = reformerGasQty * (p.naturalGasPricePerTon / 1000);
  return addToBase(base, { variableCost: cost, scope1: finalNgQty });
}

/** Rows 22-24/44 (BF) or 86-88/108 (DR) — NG-DRI + CCS variant. */
export function computeDriNgCcs(
  base: MaterialRollup,
  p: MaterialPrices,
  greenElectricity: boolean,
  reformerGasQty: number,
  finalNgQty: number,
  captureRate: number, // Model Inputs & Outputs!B44
): MaterialRollup {
  const electricityPrice = greenElectricity ? p.electricityGreenPrice : p.electricityConventionalPrice;
  const electricityScope2 = greenElectricity ? p.electricityGreenScope2 : p.electricityConventionalScope2;

  const ngCost = reformerGasQty * (p.naturalGasPricePerTon / 1000); // C41
  const scope1AfterCapture = finalNgQty * (1 - captureRate); // D41
  const electricityForCaptureQty = (390 * finalNgQty * captureRate) / 1000; // C23
  const electricityCost = electricityForCaptureQty * electricityPrice; // C42
  const electricityScope2Contribution = electricityForCaptureQty * electricityScope2; // E42
  const co2CapturedKg = captureRate * finalNgQty; // C24
  const ccsOpexCost = co2CapturedKg * 0.0129; // C43 (D24 = 12.9/1000)

  return addToBase(base, {
    variableCost: ngCost + electricityCost + ccsOpexCost,
    scope1: scope1AfterCapture,
    scope2: electricityScope2Contribution,
  });
}

/** Rows 26-28/49 (BF) or 90-92/113 (DR) — H2-DRI, electricity-preheated variant. */
export function computeDriH2ElectricityPreheat(
  base: MaterialRollup,
  p: MaterialPrices,
  greenElectricity: boolean,
  coEquivalent: number, // '10. DRI...'!C12 (BF) / I12 (DR)
  h2MassForReduction: number, // '10. DRI...'!D12 (BF) / J12 (DR) = 2 x row88Value
  h2Supply: H2SupplyCostEmissions,
  h2PreheatEnergyLowScenario: number, // '10. DRI...'!D154 (BF) / E154 (DR)
): MaterialRollup {
  const electricityPrice = greenElectricity ? p.electricityGreenPrice : p.electricityConventionalPrice;
  const electricityScope2 = greenElectricity ? p.electricityGreenScope2 : p.electricityConventionalScope2;

  const co2EquivCost = coEquivalent * (p.naturalGasPricePerTon / 1000); // C46 (D26 = NG price/1000, per source)
  const h2Cost = h2MassForReduction * h2Supply.costUsdPerKg; // C47
  const h2Scope1 = h2MassForReduction * h2Supply.scope1; // D47
  const h2Scope2 = h2MassForReduction * h2Supply.scope2; // E47
  const h2Scope3 = h2MassForReduction * h2Supply.scope3; // F47
  const preheatElectricityCost = h2PreheatEnergyLowScenario * electricityPrice; // C48
  const preheatElectricityScope2 = h2PreheatEnergyLowScenario * electricityScope2; // E48

  return addToBase(base, {
    variableCost: co2EquivCost + h2Cost + preheatElectricityCost,
    scope1: h2Scope1,
    scope2: preheatElectricityScope2 + h2Scope2,
    scope3: h2Scope3,
  });
}

/** Rows 26-27,29/54 (BF) or 90-91,93/118 (DR) — H2-DRI, NG-preheated variant. */
export function computeDriH2NgPreheat(
  base: MaterialRollup,
  p: MaterialPrices,
  coEquivalent: number,
  h2MassForReduction: number,
  h2Supply: H2SupplyCostEmissions,
  ngEquivalentEnergy: number, // '10. DRI...'!D157 (BF) / E157 (DR)
): MaterialRollup {
  const co2EquivCost = coEquivalent * (p.naturalGasPricePerTon / 1000); // C51
  const h2Cost = h2MassForReduction * h2Supply.costUsdPerKg; // C52
  const h2Scope1 = h2MassForReduction * h2Supply.scope1; // D52
  const h2Scope2 = h2MassForReduction * h2Supply.scope2; // E52
  const h2Scope3 = h2MassForReduction * h2Supply.scope3; // F52
  const ngPreheatCost = ngEquivalentEnergy * (p.naturalGasPricePerTon / 1000); // C53
  const ngPreheatScope1 = ngEquivalentEnergy * (p.naturalGasScope1PerTon / 1000); // D53

  return addToBase(base, {
    variableCost: co2EquivCost + h2Cost + ngPreheatCost,
    scope1: ngPreheatScope1 + h2Scope1,
    scope2: h2Scope2,
    scope3: h2Scope3,
  });
}

/** Rows 26-27,30/59 (BF) or 90-91,94/123 (DR) — H2-DRI, H2-preheated variant. */
export function computeDriH2H2Preheat(
  base: MaterialRollup,
  p: MaterialPrices,
  coEquivalent: number,
  h2MassForReduction: number,
  h2Supply: H2SupplyCostEmissions,
  h2EquivalentEnergy: number, // '10. DRI...'!D158 (BF) / E158 (DR)
): MaterialRollup {
  const co2EquivCost = coEquivalent * (p.naturalGasPricePerTon / 1000); // C56
  const h2Cost = h2MassForReduction * h2Supply.costUsdPerKg; // C57
  const h2Scope1ForReduction = h2MassForReduction * h2Supply.scope1; // D57
  const h2Scope2ForReduction = h2MassForReduction * h2Supply.scope2; // E57
  const h2ScopeForReduction = h2MassForReduction * h2Supply.scope3; // F57
  const h2PreheatCost = h2EquivalentEnergy * h2Supply.costUsdPerKg; // C58
  const h2PreheatScope1 = h2EquivalentEnergy * h2Supply.scope1; // D58
  const h2PreheatScope2 = h2EquivalentEnergy * h2Supply.scope2; // E58
  const h2PreheatScope3 = h2EquivalentEnergy * h2Supply.scope3; // F58

  return addToBase(base, {
    variableCost: co2EquivCost + h2Cost + h2PreheatCost,
    scope1: h2Scope1ForReduction + h2PreheatScope1,
    scope2: h2Scope2ForReduction + h2PreheatScope2,
    scope3: h2ScopeForReduction + h2PreheatScope3,
  });
}

/** Rows 32-33/63 (BF) or 96-97/127 (DR) — Flex-DRI variant. */
export function computeDriFlex(
  base: MaterialRollup,
  p: MaterialPrices,
  combinedSplitOutput: number, // '10. DRI...'!C15 (BF) / (DR equivalent)
  ngSplitOutput: number, // '10. DRI...'!E15 — used directly as Scope1
  electricitySplitOutput: number, // '10. DRI...'!D15
  h2Supply: H2SupplyCostEmissions,
  /** '10. DRI...'!D12 (BF) / J12 (DR) — the H2-Electricity-Preheat variant's OWN
   *  h2MassForReduction quantity. Row 62's Scope1 (D62) is a literal '=D47' reference
   *  to that other variant's Scope1 result, not '=C33*E33' like the rest of the row's
   *  pattern (E62/F62 correctly use electricitySplitOutput). A genuine copy-paste bug
   *  in the source workbook, preserved verbatim. */
  h2MassForReductionFromH2ElecPreheatVariant: number,
  corrected = false,
): MaterialRollup {
  const combinedCost = combinedSplitOutput * (p.naturalGasPricePerTon / 1000); // C61
  const h2EquivCost = electricitySplitOutput * h2Supply.costUsdPerKg; // C62
  // WB-001: D62 = D47 (the H2-Electricity-Preheat variant). corrected-v1 uses C33, Flex's own H2 quantity, like E62/F62.
  const h2Scope1Quirk = (corrected ? electricitySplitOutput : h2MassForReductionFromH2ElecPreheatVariant) * h2Supply.scope1;
  const h2Scope2 = electricitySplitOutput * h2Supply.scope2; // E62
  const h2Scope3 = electricitySplitOutput * h2Supply.scope3; // F62

  return addToBase(base, {
    variableCost: combinedCost + h2EquivCost,
    scope1: ngSplitOutput + h2Scope1Quirk,
    scope2: h2Scope2,
    scope3: h2Scope3,
  });
}
