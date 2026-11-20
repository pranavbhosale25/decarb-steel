/**
 * Detects whether the on-screen results are still the ones the current inputs
 * would produce. Results are a snapshot taken when the user runs a calculation;
 * any edit afterwards — from the main form or from a process-model sheet page —
 * makes that snapshot stale, and the UI has to say so rather than leave numbers
 * that no longer match the inputs sitting there looking current.
 */
import type { InputState } from '../types/inputs';
import { TIER1_INPUTS } from './inputConfig';

const TIER1_CELLS: ReadonlySet<string> = new Set(TIER1_INPUTS.map(s => s.cell));

/** Cell IDs whose value differs between two input states. */
export function changedCells(a: InputState, b: InputState): string[] {
  const cells = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...cells].filter(cell => a[cell] !== b[cell]).sort();
}

/**
 * Human-readable names of the panels a set of changed cells belongs to, so the
 * stale banner can point at where the edits were rather than just say "something
 * changed".
 */
export function changedPanels(cells: readonly string[]): string[] {
  const panels: string[] = [];
  if (cells.some(c => TIER1_CELLS.has(c))) panels.push('Base inputs');
  if (cells.some(c => !TIER1_CELLS.has(c))) panels.push('Advanced inputs');
  return panels;
}
