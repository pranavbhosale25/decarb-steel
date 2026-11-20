/**
 * The fidelity oracle: every scenario in spec/decarbSTEEL_Fidelity_Harness.json,
 * checked pathway by pathway against the values the validated Excel workbook
 * produces. 9 scenarios x 53 pathways x 5 metrics = 2,385 assertions, all within
 * the harness's own 0.5% relative tolerance.
 *
 * This is the contract the whole port exists to satisfy, and until now it was
 * only ever checked by a throwaway script written from scratch each time
 * someone remembered to. Anything that breaks Excel parity should fail here.
 *
 * Note what this file can and cannot catch — see inputSensitivity.test.ts. The
 * harness only varies a handful of inputs, so a value that is wrong *only* when
 * some untouched input moves will pass all 2,385 checks. Three separate bugs
 * did exactly that.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { calculate, resolveInputs } from './index.ts';
import type { InputState } from '../types/inputs.ts';

interface HarnessPathway {
  row: number;
  pathway: string;
  expected: Record<string, number>;
}

interface HarnessScenario {
  id: string;
  name: string;
  inputs: Record<string, { value: unknown }>;
  pathways: HarnessPathway[];
}

const harnessPath = fileURLToPath(new URL('../../../spec/decarbSTEEL_Fidelity_Harness.json', import.meta.url));
const harness = JSON.parse(readFileSync(harnessPath, 'utf-8')) as {
  _meta: { acceptance_tolerance: { value: number } };
  scenarios: HarnessScenario[];
};

const TOLERANCE = harness._meta.acceptance_tolerance.value;

/** Scenario input blocks are `{ cell: { label, value } }`; the engine wants `{ cell: value }`. */
function toInputState(scenario: HarnessScenario): InputState {
  const state: Record<string, unknown> = {};
  for (const [cell, spec] of Object.entries(scenario.inputs)) state[cell] = spec.value;
  return state as InputState;
}

const METRIC_ACCESSORS = {
  scope1_kgco2_per_tls: (m: MetricsOf) => m.scope1KgCo2PerTls,
  scope2_kgco2_per_tls: (m: MetricsOf) => m.scope2KgCo2PerTls,
  scope3_kgco2_per_tls: (m: MetricsOf) => m.scope3KgCo2PerTls,
  variable_cost_usd_per_tls: (m: MetricsOf) => m.variableCostUsdPerTls,
  production_cost_usd_per_tls: (m: MetricsOf) => m.productionCostUsdPerTls,
} as const;

type MetricsOf = ReturnType<typeof calculate>['pathways'][number]['metrics'];

/** Relative error, matching the harness's own definition. */
function relativeError(actual: number, expected: number): number {
  return expected === 0 ? Math.abs(actual) : Math.abs((actual - expected) / expected);
}

describe('fidelity harness — Excel parity', () => {
  it('covers all 9 scenarios', () => {
    expect(harness.scenarios).toHaveLength(9);
  });

  for (const scenario of harness.scenarios) {
    describe(`${scenario.id} — ${scenario.name}`, () => {
      const results = calculate(resolveInputs(toInputState(scenario)));
      const byRow = new Map(results.pathways.map(p => [p.row, p]));

      it('returns every pathway the harness expects', () => {
        const missing = scenario.pathways.filter(p => !byRow.has(p.row)).map(p => p.row);
        expect(missing).toEqual([]);
      });

      // One assertion per pathway rather than per metric: a failure names the
      // pathway and lists every metric that drifted, instead of surfacing one
      // metric at a time across five separate reruns.
      for (const expectedPathway of scenario.pathways) {
        it(`row ${expectedPathway.row} · ${expectedPathway.pathway}`, () => {
          const actual = byRow.get(expectedPathway.row);
          expect(actual, `row ${expectedPathway.row} missing from engine output`).toBeDefined();

          const drifted: string[] = [];
          for (const [metric, expectedValue] of Object.entries(expectedPathway.expected)) {
            const accessor = METRIC_ACCESSORS[metric as keyof typeof METRIC_ACCESSORS];
            if (!accessor) continue;
            const actualValue = accessor(actual!.metrics);
            const error = relativeError(actualValue, expectedValue);
            if (error > TOLERANCE) {
              drifted.push(
                `${metric}: expected ${expectedValue}, got ${actualValue} (${(error * 100).toFixed(3)}% off)`,
              );
            }
          }
          expect(drifted, `outside ${TOLERANCE * 100}% tolerance`).toEqual([]);
        });
      }
    });
  }
});
