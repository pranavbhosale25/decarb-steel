/**
 * Calculation behaviour. Numerical behaviour is explicit so the original Excel
 * workbook stays reproducible while corrected formulas remain available.
 *
 * - 'workbook-v5' reproduces decarbSTEEL v5 exactly, including its known formula
 *   errors (KNOWN_MODEL_ISSUES.md WB-001 to WB-011). The Excel fidelity harness
 *   tests this behaviour, and it is the default.
 * - 'corrected-v1' applies the reviewed formula corrections listed in
 *   FIXED_CALCULATIONS.md at the repository root.
 *
 * Fixes to the web port itself (places where TypeScript diverged from the
 * workbook) apply in both modes, because they make the port match Excel.
 */
export const MODEL_BEHAVIORS = ['workbook-v5', 'corrected-v1'] as const;
export type ModelBehavior = (typeof MODEL_BEHAVIORS)[number];

export const DEFAULT_MODEL_BEHAVIOR: ModelBehavior = 'workbook-v5';

/** State/scenario key. Not an Excel cell: the workbook has only one behaviour. */
export const MODEL_BEHAVIOR_KEY = 'MODEL_BEHAVIOR';

export function isModelBehavior(value: unknown): value is ModelBehavior {
  return typeof value === 'string' && (MODEL_BEHAVIORS as readonly string[]).includes(value);
}

export function isCorrectedBehavior(behavior: ModelBehavior): boolean {
  if (!isModelBehavior(behavior)) {
    throw new Error(`Unknown calculation behavior: ${String(behavior)}`);
  }
  return behavior === 'corrected-v1';
}
