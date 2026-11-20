/**
 * Mirrors '4. Basic Oxygen Furnace' — a shared base (scrap addition + burnt
 * lime + oxygen + NG + electrodes, rows 5-19) added to a hot-metal source's
 * cost/emissions (pulled from '1. Blast Furnace' or '3. Electric Smelting
 * Furnace', scaled by the BOF's hot-metal-per-tLS ratio). One base serves
 * every BOF-fed pathway (BF-BOF, BF-CCS-BOF, BF(Scrap)-BOF, all BF(DRI)-BOF
 * variants, BF(H2)-BOF, and both DRI-ESF-BOF grade families).
 */
import type { MaterialPrices } from '../constants/materialPrices.ts';
import { MW } from '../constants/molecularWeights.ts';
import { rollupMaterials, type MaterialRollup } from './materialsCostHelper.ts';

/** Rows 5-19 — shared base, added to every hot-metal source below. */
export function computeBofBase(
  p: MaterialPrices,
  massScrapPerTls: number, // '13. BOF Mass Balance'!D20/1000
  massHmPerTls: number, // '13. BOF Mass Balance'!D19/1000 — used for the D18 carbon-oxidation Scope1 term
  cContentOfHotMetal: number, // Model Inputs & Outputs!B31
  pctCInSteel: number, // Model Inputs & Outputs!B26
  greenElectricity: boolean,
  electrodeQty: number, // 0.11 * Model Inputs & Outputs!C134 (a fixed constant, ~32.23)
): MaterialRollup {
  const electricityPrice = greenElectricity ? p.electricityGreenPrice : p.electricityConventionalPrice;
  const electricityScope2 = greenElectricity ? p.electricityGreenScope2 : p.electricityConventionalScope2;

  const rollup = rollupMaterials([
    { quantity: massScrapPerTls / 1000, price: p.scrapPrice, scope3Factor: p.scrapScope3 }, // row5
    { quantity: 15 / 250, price: p.burntLimePrice, scope3Factor: p.burntLimeScope3 }, // row6
    { quantity: 50, price: p.oxygenPrice, scope3Factor: p.oxygenScope3 }, // row7
    { quantity: 0.37, price: p.naturalGasPricePerMmbtu, scope1Factor: p.naturalGasScope1PerMmbtu }, // row8
    { quantity: electrodeQty, price: electricityPrice, scope2Factor: electricityScope2 }, // row9
  ]);
  // row18 — carbon dissolved in HM gets oxidized during the BOF blow (opposite sign of BF's own credit).
  rollup.scope1 += (massHmPerTls / 1000) * (cContentOfHotMetal - pctCInSteel) * MW.co2 * 1000 / MW.c;
  return rollup;
}

export interface HotMetalSource {
  variableCost: number;
  scope1: number;
  scope2: number;
  scope3: number;
}

/** Rows 24+ pattern — scale a hot-metal source (from sheet 1 or sheet 3) by the
 * BOF's hot-metal-per-tLS ratio and add the shared base. */
export function computeBofWithHotMetalSource(
  base: MaterialRollup,
  massHmPerTls: number, // '13. BOF Mass Balance'!D19/1000
  hotMetalSource: HotMetalSource,
): MaterialRollup {
  const ratio = massHmPerTls / 1000;
  return {
    variableCost: base.variableCost + ratio * hotMetalSource.variableCost,
    scope1: base.scope1 + ratio * hotMetalSource.scope1,
    scope2: base.scope2 + ratio * hotMetalSource.scope2,
    scope3: base.scope3 + ratio * hotMetalSource.scope3,
  };
}
