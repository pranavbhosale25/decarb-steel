/**
 * Mirrors '3. Electric Smelting Furnace' — a base (flux + carbon + electricity
 * + electrodes, rows 5-18 for BF-grade / 54-67 for DR-grade) blended with one
 * of the 6 DRI-source variants from '2. Direct Reduction', scaled by the
 * ESF's DRI mass basis (from '11. ESF Mass & Energy Balance').
 */
import type { MaterialPrices } from '../constants/materialPrices.ts';
import { MW } from '../constants/molecularWeights.ts';
import { rollupMaterials, type MaterialRollup } from './materialsCostHelper.ts';

export type PelletGrade = 'BF-Grade' | 'DR-Grade';

/** Rows 5-18 (BF-grade) / 54-67 (DR-grade) — flux + carbon + electricity + electrodes base. */
export function computeEsfBase(
  p: MaterialPrices,
  massSlagNet: number, // '11. ESF...'!D104 (BF) / E104 (DR)
  massFluxTotal: number, // '11. ESF...'!D103 (BF) / E103 (DR)
  massCarbonTotal: number, // '11. ESF...'!D77 (BF) / E77 (DR)
  massCoGas: number, // '11. ESF...'!D79 (BF, ='F130') / E79 (DR, ='I130')
  esfElectricityKwh: number, // '11. ESF...'!G139 (BF) / J134 (DR)
  greenElectricity: boolean,
  corrected = false,
): MaterialRollup {
  // Workbook quirk: the ESF electricity row's PRICE cell (D8/D57) is a bare
  // '=Model Inputs & Outputs'!B94 (conventional price), NOT an
  // IF(B16,B95,B94) conditional like every other sheet's electricity price —
  // only the emissions-factor cell (F8/F57) actually toggles with Green
  // Electricity. Confirmed by reading D8/D57's raw formula directly.
  // In workbook-v5, ESF's electricity COST never reflects the Green Electricity
  // toggle, only its Scope2 emissions do (WB-002). corrected-v1 applies the same
  // IF(B16, B95, B94) used by every other electricity price.
  const electricityPrice = corrected && greenElectricity ? p.electricityGreenPrice : p.electricityConventionalPrice;
  const electricityScope2 = greenElectricity ? p.electricityGreenScope2 : p.electricityConventionalScope2;
  const carbonQty = massCarbonTotal / 0.889 / 1000; // rows 7/56 — 0.889 = coke fixed-carbon fraction assumption
  const carbonScope1FromCoGas = (massCoGas * MW.co2) / MW.co; // D15/D65 — CO-gas-mass-based Scope1, not qty x factor

  const rollup = rollupMaterials([
    { quantity: massSlagNet / 1000, price: p.burntLimePrice, scope3Factor: p.burntLimeScope3 }, // row5/54
    { quantity: massFluxTotal / 1000, price: p.burntDolomaPrice, scope3Factor: p.burntDolomaScope3 }, // row6/55
    { quantity: carbonQty, price: p.cokePrice, scope3Factor: p.cokeScope3 }, // row7/56 (Scope1 handled separately below)
    { quantity: esfElectricityKwh, price: electricityPrice, scope2Factor: electricityScope2 }, // row8/57
    { quantity: 3, price: p.soderbergElectrodesPrice, scope3Factor: p.eafBofElectrodesScope3 / 1000 }, // row9/58
  ]);
  rollup.scope1 += carbonScope1FromCoGas;
  return rollup;
}

export interface DriPurchaseCostEmissions {
  variableCost: number;
  scope1: number;
  scope2: number;
  scope3: number;
}

/** Rows 32-48 (BF-grade) / 82-98 (DR-grade) — blend the ESF base with one DRI-source
 * variant, scaled by the ESF's DRI mass basis. */
export function computeEsfWithDriVariant(
  base: MaterialRollup,
  driMassBasisQty: number, // '11. ESF...'!D42/1000 (BF) / E42/1000 (DR)
  driVariant: DriPurchaseCostEmissions,
): MaterialRollup {
  return {
    variableCost: base.variableCost + driMassBasisQty * driVariant.variableCost,
    scope1: base.scope1 + driMassBasisQty * driVariant.scope1,
    scope2: base.scope2 + driMassBasisQty * driVariant.scope2,
    scope3: base.scope3 + driMassBasisQty * driVariant.scope3,
  };
}
