import { describe, expect, it } from 'vitest';
import { calculate, resolveInputs } from './index.ts';
import type { InputState } from '../types/inputs.ts';
import { buildDefaultState } from '../inputs/defaultState.ts';
import { parseScenario, serializeScenario } from '../inputs/scenario.ts';

// CCS row and the equivalent route without capture, on Exhaustive Results.
const CCS_PAIRS = [[7, 4], [9, 8], [15, 14], [25, 24], [31, 30], [38, 37], [44, 43], [51, 50], [57, 56]] as const;
const CCS_ROWS = new Set<number>(CCS_PAIRS.map(([row]) => row));
const run = (state: InputState = {}) => calculate(resolveInputs(state));
const baseline = run();
const byRow = (results: ReturnType<typeof run>, row: number) => results.pathways.find(p => p.row === row)!;
const capturedTonnes = (ccs: number, reference: number) =>
  (byRow(baseline, reference).metrics.scope1KgCo2PerTls - byRow(baseline, ccs).metrics.scope1KgCo2PerTls) / 1000;

describe('configurable CCS assumptions', () => {
  it('uses the original 390 kWh/tCO2 and $12.90/tCO2 defaults when absent', () => {
    expect(resolveInputs({}).ccsElectricityKwhPerTco2).toBe(390);
    expect(resolveInputs({}).ccsOperatingCostUsdPerTco2).toBe(12.9);
    expect(run({ CCS_ELECTRICITY: 390, CCS_OPERATING_COST: 12.9 })).toEqual(baseline);
  });

  it.each(CCS_PAIRS)('charges extra operating cost per tonne captured on row %i', (ccs, reference) => {
    const before = byRow(baseline, ccs).metrics;
    const after = byRow(run({ CCS_OPERATING_COST: 22.9 }), ccs).metrics;
    const expectedCost = capturedTonnes(ccs, reference) * 10;
    expect(after.variableCostUsdPerTls - before.variableCostUsdPerTls).toBeCloseTo(expectedCost, 9);
    expect(after.productionCostUsdPerTls - before.productionCostUsdPerTls).toBeCloseTo(expectedCost, 9);
    expect(after.scope1KgCo2PerTls).toBe(before.scope1KgCo2PerTls);
    expect(after.scope2KgCo2PerTls).toBe(before.scope2KgCo2PerTls);
    expect(after.scope3KgCo2PerTls).toBe(before.scope3KgCo2PerTls);
  });

  it.each(CCS_PAIRS)('scales capture electricity cost and Scope 2 on row %i', (ccs, reference) => {
    const before = byRow(baseline, ccs).metrics;
    const after = byRow(run({ CCS_ELECTRICITY: 490 }), ccs).metrics;
    const prices = resolveInputs({}).materialPrices;
    const extraKwh = capturedTonnes(ccs, reference) * 100;
    expect(after.variableCostUsdPerTls - before.variableCostUsdPerTls).toBeCloseTo(extraKwh * prices.electricityConventionalPrice, 9);
    expect(after.productionCostUsdPerTls - before.productionCostUsdPerTls).toBeCloseTo(extraKwh * prices.electricityConventionalPrice, 9);
    expect(after.scope2KgCo2PerTls - before.scope2KgCo2PerTls).toBeCloseTo(extraKwh * prices.electricityConventionalScope2, 9);
    expect(after.scope1KgCo2PerTls).toBe(before.scope1KgCo2PerTls);
    expect(after.scope3KgCo2PerTls).toBe(before.scope3KgCo2PerTls);
  });

  it('uses the chosen green electricity price and factor for capture', () => {
    const state = { B16: true, B95: 0.11, B114: 0.025 };
    const before = run(state);
    const after = run({ ...state, CCS_ELECTRICITY: 490 });
    for (const [ccs, reference] of CCS_PAIRS) {
      const extraKwh = capturedTonnes(ccs, reference) * 100;
      const deltaCost = byRow(after, ccs).metrics.variableCostUsdPerTls - byRow(before, ccs).metrics.variableCostUsdPerTls;
      const deltaCo2 = byRow(after, ccs).metrics.scope2KgCo2PerTls - byRow(before, ccs).metrics.scope2KgCo2PerTls;
      expect(deltaCost).toBeCloseTo(extraKwh * 0.11, 9);
      expect(deltaCo2).toBeCloseTo(extraKwh * 0.025, 9);
    }
  });

  it('keeps all non-CCS routes and capital sizing unchanged', () => {
    const after = run({ CCS_ELECTRICITY: 500, CCS_OPERATING_COST: 25 });
    for (const pathway of baseline.pathways.filter(p => !CCS_ROWS.has(p.row))) {
      expect(byRow(after, pathway.row)).toEqual(pathway);
    }
    expect(after.processModel.productionCost).toEqual(baseline.processModel.productionCost);
  });

  it('has no incremental effect when both capture rates are zero', () => {
    const state = { B37: 0, B44: 0 };
    expect(run({ ...state, CCS_ELECTRICITY: 500, CCS_OPERATING_COST: 25 })).toEqual(run(state));
  });

  it('allows zero electricity and operating cost without removing capture or its capital cost', () => {
    const after = run({ CCS_ELECTRICITY: 0, CCS_OPERATING_COST: 0 });
    for (const [ccs] of CCS_PAIRS) {
      const beforeMetric = byRow(baseline, ccs).metrics;
      const afterMetric = byRow(after, ccs).metrics;
      expect(afterMetric.scope1KgCo2PerTls).toBe(beforeMetric.scope1KgCo2PerTls);
      expect(afterMetric.productionCostUsdPerTls).toBeLessThan(beforeMetric.productionCostUsdPerTls);
    }
    expect(after.processModel.productionCost).toEqual(baseline.processModel.productionCost);
  });

  for (const cell of ['CCS_ELECTRICITY', 'CCS_OPERATING_COST']) {
    it.each([-1, NaN, Infinity])(`rejects invalid ${cell} value %s`, value => {
      expect(() => run({ [cell]: value })).toThrow(RangeError);
    });
  }
});

describe('CCS scenario compatibility', () => {
  it('round-trips both new controls through scenario export and import', () => {
    const state = { ...buildDefaultState(), CCS_ELECTRICITY: 520, CCS_OPERATING_COST: 27.5 };
    const parsed = parseScenario(serializeScenario(state, '2026-11-20T12:00:00Z'));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.state).toEqual(state);
    expect(run(parsed.state)).toEqual(run(state));
  });

  it('loads legacy scenarios with the original CCS defaults and reports missing keys', () => {
    const parsed = parseScenario(JSON.stringify({ schema: 'decarbsteel.scenario', version: 1, inputs: { B6: 100 } }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.state.CCS_ELECTRICITY).toBe(390);
    expect(parsed.state.CCS_OPERATING_COST).toBe(12.9);
    expect(parsed.report.missing).toContain('CCS_ELECTRICITY');
    expect(parsed.report.missing).toContain('CCS_OPERATING_COST');
    expect(run(parsed.state)).toEqual(run({ ...buildDefaultState(), B6: 100 }));
  });

  it('clamps negative imported values and reports them', () => {
    const parsed = parseScenario(JSON.stringify({ schema: 'decarbsteel.scenario', version: 1, inputs: { CCS_ELECTRICITY: -5, CCS_OPERATING_COST: -10 } }));
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.state.CCS_ELECTRICITY).toBe(0);
    expect(parsed.state.CCS_OPERATING_COST).toBe(0);
    expect(parsed.report.clamped).toHaveLength(2);
  });
});
