import type { AnyInputSpec, InputState, InputValue } from '../types/inputs';
import { TIER1_INPUTS, ADVANCED_INPUTS } from './inputConfig';

/** All input specs (Tier-1 + Advanced) keyed by cell ID. */
export const SPEC_BY_CELL: ReadonlyMap<string, AnyInputSpec> = new Map(
  [...TIER1_INPUTS, ...ADVANCED_INPUTS].map(spec => [spec.cell, spec]),
);

function defaultFor(spec: AnyInputSpec): InputValue {
  // For sliders with the MAX sentinel the stored value is the string 'MAX'
  // until the user moves the control.
  // TODO: exact MAX semantics depend on the calculation engine — the engine
  // must resolve 'MAX' to the feasible maximum at compute time.
  return spec.defaultValue;
}

/** Build the initial state object keyed by cell ID from config defaults. */
export function buildDefaultState(): InputState {
  const state: InputState = {};
  for (const spec of [...TIER1_INPUTS, ...ADVANCED_INPUTS]) {
    state[spec.cell] = defaultFor(spec);
  }
  return state;
}
