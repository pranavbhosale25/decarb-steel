/**
 * Guards against the bug class the fidelity harness cannot catch.
 *
 * The harness only varies a handful of inputs across its 9 scenarios. A value
 * that is wrong *only* when some untouched input moves will sail through all
 * 2,385 checks. That is not hypothetical: sheet 6's production cost was written
 * as per-configuration constants extracted from the S00 baseline, and the same
 * defect had to be found and patched four separate times — CCS capture rate,
 * then % DRI in EAF, then the ESF-fed families, then rows 4 and 9 — because
 * each fix only unfroze the rows that scenario happened to exercise. Row 9 was
 * 12% wrong for anyone touching pig-iron share while every harness check passed.
 *
 * So these tests assert *coupling* rather than values: change an input, and the
 * things that depend on it must move. The expected row sets below were derived
 * empirically from the finished engine, not hand-reasoned. They are asserted
 * exactly — if a change alters which configurations an input reaches, that is a
 * modelling decision someone should have to consciously re-record here.
 */
import { describe, expect, it } from 'vitest';
import { calculate, resolveInputs } from './index.ts';
import { DEFAULT_MATERIAL_PRICES } from './constants/materialPrices.ts';
import { computeEsfBase } from './sheets/sheet03-esf.ts';
import type { InputState, InputValue } from '../types/inputs.ts';

const EPSILON = 1e-9;

function configRows(state: InputState = {}) {
  return calculate(resolveInputs(state)).processModel.productionCost.byConfigRow;
}

/** Production-cost configurations whose CAPEX or labour responds to one changed input. */
function rowsMovedBy(cell: string, value: InputValue): number[] {
  const base = configRows();
  const altered = configRows({ [cell]: value });
  return Object.keys(base)
    .map(Number)
    .sort((a, b) => a - b)
    .filter(
      row =>
        Math.abs(altered[row].capex - base[row].capex) > EPSILON ||
        Math.abs(altered[row].labor - base[row].labor) > EPSILON,
    );
}

const ALL_BF_BOF = [4, 5, 6, 7];
const ALL_ESF_FED = [14, 15, 16, 17, 18, 19, 20, 21];

/**
 * cell -> the production-cost configurations it must reach.
 * Empty means the input legitimately has no effect on equipment sizing.
 */
const SIZING_COUPLING: { cell: string; value: InputValue; note: string; expected: number[] }[] = [
  // Mass-balance inputs. These reach almost everything, and rows 4/9 in
  // particular were the ones frozen the longest.
  { cell: 'B26', value: 0.005, note: 'Carbon content of steel', expected: [4, 5, 6, 7, 9, 10, 11, 12, 13, ...ALL_ESF_FED] },
  { cell: 'B27', value: 0.9, note: 'Fe content of scrap', expected: [4, 5, 6, 7, 9, 10, 11, 12, 13, ...ALL_ESF_FED] },
  { cell: 'B28', value: 0.03, note: 'SiO2 content of scrap', expected: [9, 10, 11, 12, 13, 14, 15, 16, 17] },
  { cell: 'B31', value: 0.05, note: 'Carbon content of hot metal', expected: [4, 5, 6, 7, 9, ...ALL_ESF_FED] },
  { cell: 'B41', value: 0.9, note: 'Metallization rate', expected: [10, 11, 12, 13, ...ALL_ESF_FED] },
  { cell: 'B42', value: 0.03, note: 'Carbon content of DRI', expected: [7, 10, 11, 12, 13, ...ALL_ESF_FED] },

  // Charge-share inputs — each reaches exactly one furnace family.
  { cell: 'B58', value: 0.45, note: '% hot metal in EAF', expected: [14, 15, 16, 17] },
  { cell: 'B61', value: 0.45, note: '% DRI in EAF', expected: [10, 11, 12, 13] },
  { cell: 'B65', value: 0.35, note: '% pig iron in EAF', expected: [9] },

  // Capture rates size the carbon-capture unit, and only on their own route.
  { cell: 'B37', value: 0.95, note: 'BF CCS capture rate', expected: [5] },
  { cell: 'B44', value: 0.8, note: 'DRI CCS capture rate', expected: [7, 12, 13, 16, 17, 20, 21] },

  // The four capital-cost case selectors, which live on '6. Production Cost'
  // rather than the main input sheet and went unexposed until an input audit.
  { cell: 'PC_B30', value: 'Blast Furnace Retrofit (low)', note: 'BF CAPEX case', expected: [4, 5, 6, 7, 9] },
  { cell: 'PC_B31', value: 'Shaft Furnace (high)', note: 'DR CAPEX case', expected: [6, 7, 10, 11, 12, 13, ...ALL_ESF_FED] },
  { cell: 'PC_B33', value: 'Basic Oxygen Furnace (high)', note: 'BOF CAPEX case', expected: [...ALL_BF_BOF, 18, 19, 20, 21] },
  { cell: 'PC_B34', value: 'Electric Arc Furnace (high)', note: 'EAF CAPEX case', expected: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17] },

  // Feed temperatures change energy, never equipment sizing.
  { cell: 'B54', value: 'Cold', note: 'ESF DRI feed temperature', expected: [] },
  { cell: 'B62', value: 'Cold', note: 'EAF DRI feed temperature', expected: [] },
];

describe('production cost responds to the inputs that size its equipment', () => {
  for (const { cell, value, note, expected } of SIZING_COUPLING) {
    it(`${cell} (${note}) moves configs [${expected.join(', ') || 'none'}]`, () => {
      expect(rowsMovedBy(cell, value)).toEqual([...expected].sort((a, b) => a - b));
    });
  }

  it('no configuration is frozen — every one responds to something', () => {
    const reachable = new Set<number>();
    for (const { cell, value } of SIZING_COUPLING) {
      for (const row of rowsMovedBy(cell, value)) reachable.add(row);
    }
    const allRows = Object.keys(configRows()).map(Number);
    expect([...reachable].sort((a, b) => a - b)).toEqual(allRows.sort((a, b) => a - b));
  });
});

describe('the two CCS capture rates stay independent', () => {
  // B37 and B44 both default to 0.9, which hid a bug where the blast-furnace
  // rate was reused for the DRI route. Only a scenario moving one without the
  // other exposes it.
  const metricsByName = (state: InputState) => {
    const { pathways } = calculate(resolveInputs(state));
    return new Map(pathways.map(p => [p.pathway, p.metrics]));
  };

  const base = metricsByName({});
  const bfChanged = metricsByName({ B37: 0.5 });
  const driChanged = metricsByName({ B44: 0.5 });

  it('B37 changes the BF-CCS route', () => {
    expect(bfChanged.get('BF-CCS-BOF')!.scope1KgCo2PerTls).not.toBeCloseTo(
      base.get('BF-CCS-BOF')!.scope1KgCo2PerTls, 6);
  });

  it('B37 leaves DRI-route CCS pathways alone', () => {
    expect(bfChanged.get('NG-DRI(CCS)-EAF')!.scope1KgCo2PerTls).toBeCloseTo(
      base.get('NG-DRI(CCS)-EAF')!.scope1KgCo2PerTls, 6);
  });

  it('B44 changes DRI-route CCS pathways', () => {
    expect(driChanged.get('NG-DRI(CCS)-EAF')!.scope1KgCo2PerTls).not.toBeCloseTo(
      base.get('NG-DRI(CCS)-EAF')!.scope1KgCo2PerTls, 6);
  });

  it('B44 leaves the BF-CCS route alone', () => {
    expect(driChanged.get('BF-CCS-BOF')!.scope1KgCo2PerTls).toBeCloseTo(
      base.get('BF-CCS-BOF')!.scope1KgCo2PerTls, 6);
  });
});

describe('on-site hydrogen lands in the plant’s own scopes', () => {
  // On-site and off-site H2 emissions were once blended into a single Scope 3
  // figure. On-site production happens at the plant, so it is the plant's own
  // Scope 1/2; only purchased H2 is Scope 3. Invisible while on-site share is 0,
  // which it is in every harness scenario.
  const smr = { B69: 'Steam Methane Reformation' };

  it('contributes nothing while on-site share is zero', () => {
    const { h2Supply } = calculate(resolveInputs({ ...smr, B70: 0 })).processModel;
    expect(h2Supply.onsiteScope1KgPerKg).toBe(0);
    expect(h2Supply.onsiteScope2KgPerKg).toBe(0);
  });

  it('contributes Scope 1 and Scope 2 — not Scope 3 — once on-site share is non-zero', () => {
    const { h2Supply } = calculate(resolveInputs({ ...smr, B70: 0.5 })).processModel;
    expect(h2Supply.onsiteScope1KgPerKg).toBeGreaterThan(0);
    expect(h2Supply.onsiteScope2KgPerKg).toBeGreaterThan(0);
  });

  it('splits purchased hydrogen into Scope 3 by the off-site share', () => {
    const full = calculate(resolveInputs({ ...smr, B70: 0 })).processModel.h2Supply;
    const half = calculate(resolveInputs({ ...smr, B70: 0.5 })).processModel.h2Supply;
    expect(half.offsiteScope3KgPerKg).toBeCloseTo(full.offsiteScope3KgPerKg * 0.5, 9);
  });
});

describe('preserved source-workbook quirks', () => {
  it('ESF electricity is priced at the conventional rate even on green electricity', () => {
    // '3. Electric Smelting Furnace'!D8 is a bare reference to the conventional
    // price, unlike every other sheet's IF(greenElectricity, …). Only Scope 2
    // responds to the toggle. Deliberate: fidelity means matching the workbook.
    const args = [DEFAULT_MATERIAL_PRICES, 250, 120, 60, 40, 500] as const;
    const conventional = computeEsfBase(...args, false);
    const green = computeEsfBase(...args, true);

    expect(green.variableCost).toBeCloseTo(conventional.variableCost, 9);
    expect(green.scope2).not.toBeCloseTo(conventional.scope2, 6);
  });

  it('maintenance is exactly capex x plant lifetime x rate for every configuration', () => {
    const rate = 0.06;
    const rows = calculate(resolveInputs({ B3: rate })).processModel.productionCost.byConfigRow;
    for (const [row, cost] of Object.entries(rows)) {
      expect(cost.maintenance, `config row ${row}`).toBeCloseTo(cost.capex * rate * 40, 9);
    }
  });
});
