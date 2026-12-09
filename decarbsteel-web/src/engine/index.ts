/**
 * Public engine entry point. Usage: calculate(resolveInputs(inputState)).
 * Pure function, no I/O — safe to call synchronously from the UI.
 */
export { calculate } from './exhaustiveResults.ts';
export { MODEL_BEHAVIORS, DEFAULT_MODEL_BEHAVIOR, MODEL_BEHAVIOR_KEY, isModelBehavior } from './modelBehavior.ts';
export type { ModelBehavior } from './modelBehavior.ts';
export { resolveInputs, resolveMaterialPrices } from './resolveInputs.ts';
export type { EngineInputs, EngineResults, MetricSet, PathwayResult } from './types.ts';
export type { ProcessModel, DriVariantRollups } from './processModel.ts';
export type { MaterialRollup } from './sheets/materialsCostHelper.ts';
export { DRI_VARIANT_KEYS, DRI_VARIANT_LABELS } from './processModel.ts';
export { DEFAULT_ADVANCED_INPUTS } from './types.ts';
export type { MaterialPrices } from './constants/materialPrices.ts';
export { DEFAULT_MATERIAL_PRICES } from './constants/materialPrices.ts';
