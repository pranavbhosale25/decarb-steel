/**
 * Regression tests for the calculation fixes listed in FIXED_CALCULATIONS.md.
 *
 * Two kinds of fix are covered:
 *
 * - Web-port fixes (TS-001, TS-002). The TypeScript had diverged from the
 *   workbook, so these apply in BOTH calculation modes. Expectations follow the
 *   workbook's own cell formulas, quoted beside each test.
 * - Workbook formula corrections (WB-001 to WB-009, WB-011, and TS-003, which
 *   turned out to be a workbook reference). These apply only in 'corrected-v1'.
 *   'workbook-v5' must keep reproducing the Excel file, which
 *   fidelityHarness.test.ts checks.
 *
 * Each correction is checked against an expected difference derived from the
 * intended formula, not against numbers copied from the engine's own output.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { calculate, resolveInputs } from './index.ts';
import { DEFAULT_MATERIAL_PRICES, type MaterialPrices } from './constants/materialPrices.ts';
import { MW } from './constants/molecularWeights.ts';
import { computeBfWithH2Injection } from './sheets/sheet01-blastFurnace.ts';
import { computeDriBase, computeDriFlex } from './sheets/sheet02-directReduction.ts';
import { computeEsfBase } from './sheets/sheet03-esf.ts';
import {
  computeEafDriCommonCostEmissions,
  computeEafHotMetalCommonCostEmissions,
  computeEafPigIronCostEmissions,
  computeEafScrapCostEmissions,
} from './sheets/sheet05-eaf.ts';
import { steelProductEnthalpy } from './sheets/sheet12-eafMassEnergyBalance.ts';
import { ENTHALPY_CONSTANTS } from './sheets/sheet14-enthalpy.ts';
import type { ModelBehavior } from './modelBehavior.ts';
import type { InputState, InputValue } from '../types/inputs.ts';

const CORRECTED: InputState = { MODEL_BEHAVIOR: 'corrected-v1' };

function run(state: InputState = {}) {
  return calculate(resolveInputs(state));
}

function pathway(results: ReturnType<typeof run>, row: number) {
  const found = results.pathways.find(p => p.row === row);
  if (found === undefined) throw new Error(`No pathway row ${row}`);
  return found;
}

/** Workbook-mode intermediates used as realistic inputs to sheet-level functions. */
const pm = run().processModel;
const p = DEFAULT_MATERIAL_PRICES;

/** Mass of carbon in natural gas, '12. EAF...'!D88/D225/D485: MMBtu x 1055 MJ / 50 MJ/kg x 12/16. */
const ngCarbonKg = (mmbtu: number) => ((mmbtu * 1055) / 50) * (12 / 16);

describe('calculation mode selection', () => {
  it('defaults to the original workbook behaviour', () => {
    expect(run()).toEqual(run({ MODEL_BEHAVIOR: 'workbook-v5' }));
  });

  it('falls back to the workbook behaviour for an unrecognised mode value', () => {
    expect(resolveInputs({ MODEL_BEHAVIOR: 'something-else' }).modelBehavior).toBe('workbook-v5');
    expect(run({ MODEL_BEHAVIOR: 'something-else' })).toEqual(run());
  });

  it('rejects an unknown behaviour passed directly to the engine', () => {
    const inputs = { ...resolveInputs({}), modelBehavior: 'v6' as ModelBehavior };
    expect(() => calculate(inputs)).toThrow(/Unknown calculation behavior/);
  });

  it('produces finite results for every pathway in corrected mode across the harness scenarios', () => {
    const harnessPath = fileURLToPath(new URL('../../../spec/decarbSTEEL_Fidelity_Harness.json', import.meta.url));
    const harness = JSON.parse(readFileSync(harnessPath, 'utf-8')) as {
      scenarios: { id: string; inputs: Record<string, { value: InputValue }> }[];
    };
    for (const scenario of harness.scenarios) {
      const state: InputState = { ...CORRECTED };
      for (const [cell, spec] of Object.entries(scenario.inputs)) state[cell] = spec.value;
      for (const { metrics } of run(state).pathways) {
        for (const value of Object.values(metrics)) expect(Number.isFinite(value), scenario.id).toBe(true);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// TS-001: B5/B11/B12/B13 feed '6. Production Cost' live (both modes)
// ---------------------------------------------------------------------------

describe.each(['workbook-v5', 'corrected-v1'] as const)('TS-001 plant financial inputs (%s)', mode => {
  const base = run({ MODEL_BEHAVIOR: mode }).processModel.productionCost.byConfigRow;
  const configRows = Object.keys(base).map(Number);
  const altered = (cell: string, value: number) =>
    run({ MODEL_BEHAVIOR: mode, [cell]: value }).processModel.productionCost.byConfigRow;

  it('B11 Annual Capacity: H = rate x qty x C26 / B26 / A26, so doubling capacity doubles CAPEX and maintenance', () => {
    const doubled = altered('B11', 4.4);
    for (const row of configRows) {
      expect(doubled[row].capex).toBeCloseTo(2 * base[row].capex, 10);
      expect(doubled[row].maintenance).toBeCloseTo(2 * base[row].maintenance, 10);
      expect(doubled[row].labor).toBeCloseTo(base[row].labor, 10);
    }
  });

  it('B12 Annual Production divides both CAPEX (H = G/A26) and maintenance (J = B3 x SUM(F)/A26)', () => {
    const doubled = altered('B12', 4);
    for (const row of configRows) {
      expect(doubled[row].capex).toBeCloseTo(base[row].capex / 2, 10);
      expect(doubled[row].maintenance).toBeCloseTo(base[row].maintenance / 2, 10);
    }
  });

  it('B13 Plant Lifetime divides CAPEX (G = F/B26) but not maintenance, whose F column ignores B26', () => {
    const halved = altered('B13', 20);
    for (const row of configRows) {
      expect(halved[row].capex).toBeCloseTo(2 * base[row].capex, 10);
      expect(halved[row].maintenance).toBeCloseTo(base[row].maintenance, 10);
    }
  });

  it('B5 hourly wage scales labour (K = J x B5) and nothing else', () => {
    const doubled = altered('B5', 2 * 31.82);
    for (const row of configRows) {
      expect(doubled[row].labor).toBeCloseTo(2 * base[row].labor, 10);
      expect(doubled[row].capex).toBeCloseTo(base[row].capex, 10);
    }
  });

  it('carries the production-cost change through to every pathway total', () => {
    const before = run({ MODEL_BEHAVIOR: mode });
    const after = run({ MODEL_BEHAVIOR: mode, B11: 4.4 });
    for (const meta of before.pathways) {
      const delta = pathway(after, meta.row).metrics.productionCostUsdPerTls - meta.metrics.productionCostUsdPerTls;
      expect(delta).toBeGreaterThan(0);
      expect(pathway(after, meta.row).metrics.variableCostUsdPerTls).toBeCloseTo(meta.metrics.variableCostUsdPerTls, 9);
    }
  });

  it.each([
    ['B11', 0],
    ['B12', 0],
    ['B13', 0],
    ['B5', -1],
  ])('rejects %s = %s instead of returning infinite or negative costs', (cell, value) => {
    expect(() => run({ MODEL_BEHAVIOR: mode, [cell]: value })).toThrow(/must be/);
  });
});

// ---------------------------------------------------------------------------
// TS-002: steel composition (B26) reaches every EAF energy balance (both modes)
// ---------------------------------------------------------------------------

describe('TS-002 steel carbon content in the EAF energy balances', () => {
  it('steel product enthalpy follows D7 = 1000(1 - B26) and D8 = 1000 B26 (G279 = D279 x F279/MW, G280 likewise)', () => {
    for (const pct of [0.001, 0.004, 0.01]) {
      const expected =
        (ENTHALPY_CONSTANTS.c364 * (1000 * (1 - pct))) / MW.fe + (ENTHALPY_CONSTANTS.c371 * (1000 * pct)) / MW.c;
      expect(steelProductEnthalpy(pct)).toBeCloseTo(expected, 6);
    }
    // At the 0.1% default this is the workbook's 999 kg Fe + 1 kg C.
    expect(steelProductEnthalpy(0.001)).toBeCloseTo(
      (ENTHALPY_CONSTANTS.c364 * 999) / MW.fe + (ENTHALPY_CONSTANTS.c371 * 1) / MW.c,
      6,
    );
  });

  it('changes the heat-loss calibration and therefore every non-scrap EAF electricity value', () => {
    // Scrap-only EAF electricity is pinned to 470 kWh/tLS by calibration (G151);
    // B26 now changes the Fe enthalpy term G134 and so the calibrated heat loss.
    const base = run().processModel.eafMassEnergy;
    const changed = run({ B26: 0.005 }).processModel.eafMassEnergy;
    expect(changed.scrapOnly.electricityKwhPerTls).toBeCloseTo(470, 9);
    for (const block of ['driDirectBf', 'driDirectDr', 'hotMetalFromEsf', 'pigIron'] as const) {
      expect(changed[block].electricityKwhPerTls).not.toBeCloseTo(base[block].electricityKwhPerTls, 3);
    }
  });

  it('hot-metal and pig-iron blocks blow out carbon down to the live steel carbon (D364 = (D355 - D354)/12, D354 = D4*D5)', () => {
    for (const pct of [0.001, 0.004]) {
      const block = run({ B26: pct }).processModel.eafMassEnergy.hotMetalFromEsf;
      const massCHm = block.massPrimaryPerTls * 0.04; // D355 = D330 x D19 (4% C in hot metal)
      expect(block.massCoFromPrimaryPerTls).toBeCloseTo(((massCHm - 1000 * pct) / MW.c) * MW.co, 9);
    }
  });
});

// ---------------------------------------------------------------------------
// Workbook formula corrections (corrected-v1 only)
// ---------------------------------------------------------------------------

describe('WB-001 Flex-DRI hydrogen Scope 1 (sheet 2 D62)', () => {
  it('uses the Flex variant hydrogen quantity C33 instead of the H2-Electricity-Preheat result D47', () => {
    const base = computeDriBase(p, 'BF-Grade', pm.driMassEnergy.bfGrade.driYieldPerBasis, false);
    const split = pm.driMassEnergy.ngH2Split;
    const h2 = { costUsdPerKg: 5, scope1: 2, scope2: 0, scope3: 0 };
    const otherVariantQty = 2 * pm.driMassEnergy.bfGrade.row88Value;
    const args = [base, p, split.combinedSplitOutput, split.ngSplitOutput, split.electricitySplitOutput, h2, otherVariantQty] as const;
    const workbook = computeDriFlex(...args, false);
    const corrected = computeDriFlex(...args, true);
    expect(corrected.scope1 - workbook.scope1).toBeCloseTo((split.electricitySplitOutput - otherVariantQty) * h2.scope1, 9);
    expect(corrected.variableCost).toBeCloseTo(workbook.variableCost, 12);
  });
});

describe('WB-002 ESF electricity price follows the Green Electricity toggle (sheet 3 D8/D57)', () => {
  const esf = (corrected: boolean) =>
    computeEsfBase(
      p,
      pm.esfMassEnergy.bfGrade.mass.massSlagNet,
      pm.esfMassEnergy.bfGrade.mass.massFluxTotal,
      pm.esfMassEnergy.bfGrade.mass.massCarbonTotal,
      pm.esfMassEnergy.bfGrade.mass.massCoGas,
      pm.esfMassEnergy.bfGrade.electricityKwhPerTls,
      true,
      corrected,
    );

  it('charges the green price (B95) instead of the conventional price (B94)', () => {
    const kwh = pm.esfMassEnergy.bfGrade.electricityKwhPerTls;
    expect(esf(true).variableCost - esf(false).variableCost).toBeCloseTo(
      kwh * (p.electricityGreenPrice - p.electricityConventionalPrice),
      9,
    );
    expect(esf(true).scope2).toBeCloseTo(esf(false).scope2, 12);
  });

  it('leaves conventional-electricity ESF costs unchanged', () => {
    const args = [
      p,
      pm.esfMassEnergy.bfGrade.mass.massSlagNet,
      pm.esfMassEnergy.bfGrade.mass.massFluxTotal,
      pm.esfMassEnergy.bfGrade.mass.massCarbonTotal,
      pm.esfMassEnergy.bfGrade.mass.massCoGas,
      pm.esfMassEnergy.bfGrade.electricityKwhPerTls,
      false,
    ] as const;
    expect(computeEsfBase(...args, true)).toEqual(computeEsfBase(...args, false));
  });
});

describe('WB-003 DR-grade EAF oxygen (sheet 5 / sheet 12 I273)', () => {
  it('prices oxygen in Nm3 instead of kg (moles x 32)', () => {
    const block = pm.eafMassEnergy.driDirectDr;
    const workbook = computeEafDriCommonCostEmissions(p, 'DR-Grade', block, false, false);
    const corrected = computeEafDriCommonCostEmissions(p, 'DR-Grade', block, false, true);
    const quantityChange = block.nm3O2PerTls - block.totalMolesO2PerTls * MW.o2;
    const electrodeScope1Change = 2 * (p.eafBofElectrodesScope1 - p.electrodesPrice / 1000); // WB-005 also applies
    expect(corrected.variableCost - workbook.variableCost).toBeCloseTo(quantityChange * p.oxygenPrice, 9);
    expect(corrected.scope3 - workbook.scope3).toBeCloseTo(quantityChange * p.oxygenScope3, 9);
    expect(corrected.scope1 - workbook.scope1).toBeCloseTo(electrodeScope1Change, 9);
    // 22.4 Nm3/kmol is far less than 32 kg/kmol, so the workbook overstated oxygen.
    expect(quantityChange).toBeLessThan(0);
  });
});

describe('WB-004 and WB-005 EAF electrode Scope 1 factor', () => {
  it('pig-iron EAF uses B110 (3.663 kg CO2/kg) instead of the blank cell B303 (zero)', () => {
    const block = pm.eafMassEnergy.pigIron;
    const workbook = computeEafPigIronCostEmissions(p, block, pm.blastFurnace.conventional, false, false);
    const corrected = computeEafPigIronCostEmissions(p, block, pm.blastFurnace.conventional, false, true);
    expect(corrected.scope1 - workbook.scope1).toBeCloseTo(2 * 3.663, 9);
  });

  it('scrap EAF uses B110 instead of the electrode price / 1000', () => {
    const block = pm.eafMassEnergy.scrapOnly;
    const workbook = computeEafScrapCostEmissions(p, block, false, false);
    const corrected = computeEafScrapCostEmissions(p, block, false, true);
    expect(workbook.scope1 - corrected.scope1).toBeCloseTo(2 * (p.electrodesPrice / 1000 - 3.663), 9);
    expect(corrected.variableCost).toBeCloseTo(workbook.variableCost, 12);
  });

  it('makes B110 editable in corrected mode only', () => {
    expect(run({ B110: 5 })).toEqual(run());
    const scrapEaf = (state: InputState) => pathway(run(state), 21).metrics.scope1KgCo2PerTls;
    expect(scrapEaf({ ...CORRECTED, B110: 5 }) - scrapEaf(CORRECTED)).toBeCloseTo(2 * (5 - 3.663), 9);
  });
});

describe('WB-006 hot-metal EAF burnt lime (sheet 5, D389 vs D390)', () => {
  it('buys lime only, not lime plus doloma', () => {
    const block = pm.eafMassEnergy.hotMetalFromEsf;
    const workbook = computeEafHotMetalCommonCostEmissions(p, block, false, false);
    const corrected = computeEafHotMetalCommonCostEmissions(p, block, false, true);
    const doloma = block.massDolomaPerTls / 1000;
    expect(workbook.variableCost - corrected.variableCost).toBeCloseTo(doloma * p.burntLimePrice, 9);
    expect(workbook.scope3 - corrected.scope3).toBeCloseTo(doloma * p.burntLimeScope3, 9);
  });
});

describe('WB-007 DRI reducing-gas split reads only the BF-grade carbon fraction (no output impact)', () => {
  it('cannot change results: D76 and E76 both reduce algebraically to B42', () => {
    // C = c x M / (1 - c) and fraction = C / (C + M) = c for any non-carbon mass M,
    // so the BF-grade and DR-grade carbon fractions are identical by construction.
    for (const state of [{}, { B42: 0.035 }, { B41: 0.88 }, { B41: 0.97, B42: 0.01 }] as InputState[]) {
      const dri = run(state).processModel.driMassEnergy;
      expect(dri.drGrade.cFractionDri).toBeCloseTo(dri.bfGrade.cFractionDri, 14);
      expect(dri.bfGrade.cFractionDri).toBeCloseTo(resolveInputs(state).cContentDri, 14);
    }
  });
});

describe('WB-008 ESF hot-feed enthalpy temperature (sheets 11/14, B54 vs B62)', () => {
  it('follows the ESF selector B54 rather than the EAF selector B62', () => {
    const esfKwh = (state: InputState) => run(state).processModel.esfMassEnergy.bfGrade.electricityKwhPerTls;
    // In the workbook, the hot branch's temperature comes from B62; with both at
    // Hot that is the intended "ESF fed hot" result.
    const intended = esfKwh({ B54: 'Hot', B62: 'Hot' });
    expect(esfKwh({ ...CORRECTED, B54: 'Hot', B62: 'Cold' })).toBeCloseTo(intended, 9);
    expect(esfKwh({ B54: 'Hot', B62: 'Cold' })).not.toBeCloseTo(intended, 3);
  });
});

describe('WB-009 BF hydrogen-injection material prices (sheet 1 D157/D159)', () => {
  it('prices scrap at B86 and limestone at B81 instead of Scope 3 factors B126/B127', () => {
    const block = pm.bfConstraints.h2OnlyBlock;
    const h2 = { costUsdPerKg: 5, scope1: 0, scope2: 0, scope3: 0 };
    const args = [
      p,
      0.045,
      block.cokeKgPerThm / 1000,
      block.massPellet / 1000,
      block.massIron / 1000,
      block.h2InjectionQtyKgPerThm,
      block.limestoneKgPerThm / 1000,
      h2,
    ] as const;
    const workbook = computeBfWithH2Injection(...args, false);
    const corrected = computeBfWithH2Injection(...args, true);
    const expected =
      (block.massIron / 1000) * (p.scrapPrice - p.sinterScope3) +
      (block.limestoneKgPerThm / 1000) * (p.limestonePrice - p.scrapScope3);
    expect(corrected.variableCost - workbook.variableCost).toBeCloseTo(expected, 9);
    expect(corrected.scope1).toBeCloseTo(workbook.scope1, 12);
  });
});

describe('WB-011 EAF carbon balance (sheet 12)', () => {
  const workbook = pm.eafMassEnergy;
  const corrected = run(CORRECTED).processModel.eafMassEnergy;

  it('scrap EAF subtracts natural-gas carbon from the 30 kg carbon target (D91)', () => {
    expect(workbook.scrapOnly.massInjectedCarbonPerTls).toBe(30);
    expect(corrected.scrapOnly.massInjectedCarbonPerTls).toBeCloseTo(30 - ngCarbonKg(0.44), 9);
  });

  it('DRI and pig-iron EAF also subtract natural-gas carbon (D228, D488)', () => {
    for (const block of ['driDirectBf', 'driDirectDr', 'pigIron'] as const) {
      expect(workbook[block].massInjectedCarbonPerTls - corrected[block].massInjectedCarbonPerTls).toBeCloseTo(
        ngCarbonKg(0.44),
        9,
      );
    }
  });

  it('hot metal from the ESF carries no natural gas, so its injected carbon is unchanged', () => {
    expect(corrected.hotMetalFromEsf.massInjectedCarbonPerTls).toBeCloseTo(
      workbook.hotMetalFromEsf.massInjectedCarbonPerTls,
      12,
    );
  });

  it('DRI EAF retains the live steel carbon (D223 is a typed-in 1 kg in the workbook)', () => {
    const coFromDri = (state: InputState) => run(state).processModel.eafMassEnergy.driDirectBf.massCoFromPrimaryPerTls;
    // At the default 0.1%, 1000 x B26 = 1 kg, so both modes agree.
    expect(coFromDri(CORRECTED)).toBeCloseTo(coFromDri({}), 9);
    // At 0.4% the steel keeps 4 kg C, not 1 kg, so 3 kg less carbon leaves as CO.
    expect(coFromDri({ ...CORRECTED, B26: 0.004 }) - coFromDri({ B26: 0.004 })).toBeCloseTo(-(3 / MW.c) * MW.co, 9);
  });
});

describe('TS-003 BF-grade DRI pellet price (sheet 2 D5)', () => {
  it('reads B84 (BF-grade pellets) instead of B83 (sintered ore) in corrected mode', () => {
    const yieldPerBasis = pm.driMassEnergy.bfGrade.driYieldPerBasis;
    const prices: MaterialPrices = { ...p, sinteredOrePrice: 100, bfGradePelletPrice: 200 };
    const workbook = computeDriBase(prices, 'BF-Grade', yieldPerBasis, false, false);
    const corrected = computeDriBase(prices, 'BF-Grade', yieldPerBasis, false, true);
    expect(corrected.variableCost - workbook.variableCost).toBeCloseTo((yieldPerBasis / 1000) * 100, 9);
  });

  it('moves the BF-grade NG-DRI-EAF pathway with B84, not B83, in corrected mode', () => {
    const cost = (state: InputState) => pathway(run(state), 24).metrics.variableCostUsdPerTls;
    expect(cost({ ...CORRECTED, B83: 300 })).toBeCloseTo(cost(CORRECTED), 9);
    expect(cost({ ...CORRECTED, B84: 300 })).toBeGreaterThan(cost(CORRECTED));
    expect(cost({ B83: 300 })).toBeGreaterThan(cost({}));
  });
});
