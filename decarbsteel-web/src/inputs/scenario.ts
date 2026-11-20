import type { AnyInputSpec, InputState, InputValue } from '../types/inputs';
import { TIER1_INPUTS, ADVANCED_INPUTS } from './inputConfig';
import { SPEC_BY_CELL, buildDefaultState } from './defaultState';

export const SCENARIO_SCHEMA = 'decarbsteel.scenario';
export const SCENARIO_VERSION = 1;

/** One input entry in an exported scenario file (self-documenting). */
export interface ScenarioEntry {
  readonly label: string;
  readonly unit?: string;
  readonly value: InputValue;
}

/** The full exported scenario file shape. */
export interface ScenarioFile {
  readonly schema: typeof SCENARIO_SCHEMA;
  readonly version: number;
  readonly app: 'decarbSTEEL';
  readonly savedAt: string;
  readonly inputs: Record<string, ScenarioEntry>;
}

/** Summary of what happened during a lenient import. */
export interface ImportReport {
  /** Cells that were read from the file and applied. */
  applied: string[];
  /** Known cells absent from the file — left at their default. */
  missing: string[];
  /** Cells present in the file but not in the current config — ignored. */
  unknown: string[];
  /** Numeric values that were clamped into range. */
  clamped: { cell: string; from: number; to: number }[];
  /** Values that couldn't be coerced (wrong type / not an allowed option) — left at default. */
  invalid: { cell: string; reason: string }[];
}

export type ParseResult =
  | { ok: true; state: InputState; report: ImportReport }
  | { ok: false; error: string };

const ALL_SPECS: readonly AnyInputSpec[] = [...TIER1_INPUTS, ...ADVANCED_INPUTS];

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

/** Build the serializable scenario object from current state. */
export function buildScenario(state: InputState, savedAtIso: string): ScenarioFile {
  const inputs: Record<string, ScenarioEntry> = {};
  for (const spec of ALL_SPECS) {
    const entry: ScenarioEntry = { label: spec.label, value: state[spec.cell] };
    inputs[spec.cell] = spec.unit ? { ...entry, unit: spec.unit } : entry;
  }
  return {
    schema: SCENARIO_SCHEMA,
    version: SCENARIO_VERSION,
    app: 'decarbSTEEL',
    savedAt: savedAtIso,
    inputs,
  };
}

/** Pretty-printed JSON string for download. */
export function serializeScenario(state: InputState, savedAtIso: string): string {
  return JSON.stringify(buildScenario(state, savedAtIso), null, 2);
}

// ---------------------------------------------------------------------------
// Import (lenient: merge onto defaults, clamp, skip unknown/invalid, report)
// ---------------------------------------------------------------------------

/** Accept either a self-documenting entry ({value}) or a bare value. */
function extractValue(raw: unknown): unknown {
  if (raw !== null && typeof raw === 'object' && 'value' in raw) {
    return (raw as { value: unknown }).value;
  }
  return raw;
}

function clampNumber(
  spec: { min?: number; max?: number },
  n: number,
): { value: number; clamped: boolean } {
  let v = n;
  if (spec.min !== undefined && v < spec.min) v = spec.min;
  if (spec.max !== undefined && v > spec.max) v = spec.max;
  return { value: v, clamped: v !== n };
}

/** Coerce a raw file value against a spec. Returns undefined to keep the default. */
function coerce(spec: AnyInputSpec, raw: unknown, report: ImportReport): InputValue | undefined {
  const value = extractValue(raw);

  switch (spec.control) {
    case 'slider': {
      if (value === 'MAX') {
        if (spec.hasMaxSentinel) return 'MAX';
        report.invalid.push({ cell: spec.cell, reason: "'MAX' not allowed for this input" });
        return undefined;
      }
      if (typeof value === 'number' && Number.isFinite(value)) {
        const { value: v, clamped } = clampNumber(spec, value);
        if (clamped) report.clamped.push({ cell: spec.cell, from: value, to: v });
        return v;
      }
      report.invalid.push({ cell: spec.cell, reason: 'expected a number' });
      return undefined;
    }
    case 'numeric': {
      if (typeof value === 'number' && Number.isFinite(value)) {
        const { value: v, clamped } = clampNumber(spec, value);
        if (clamped) report.clamped.push({ cell: spec.cell, from: value, to: v });
        return v;
      }
      report.invalid.push({ cell: spec.cell, reason: 'expected a number' });
      return undefined;
    }
    case 'toggle': {
      if (typeof value === 'boolean') return value;
      report.invalid.push({ cell: spec.cell, reason: 'expected true/false' });
      return undefined;
    }
    case 'dropdown': {
      if (typeof value === 'string' && spec.options.includes(value)) return value;
      report.invalid.push({
        cell: spec.cell,
        reason: `not an allowed option (${spec.options.join(', ')})`,
      });
      return undefined;
    }
  }
}

/**
 * Parse and validate a scenario file's text. Lenient: starts from config
 * defaults and overlays every valid value found, reporting anything skipped,
 * clamped, or missing. Only malformed JSON or a wrong schema hard-fails.
 */
export function parseScenario(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (data === null || typeof data !== 'object') {
    return { ok: false, error: 'File is not a scenario object.' };
  }
  const obj = data as Record<string, unknown>;

  if (obj.schema !== SCENARIO_SCHEMA) {
    return {
      ok: false,
      error: `Unrecognized file — expected schema "${SCENARIO_SCHEMA}".`,
    };
  }
  if (obj.inputs === null || typeof obj.inputs !== 'object') {
    return { ok: false, error: 'File has no "inputs" section.' };
  }
  const fileInputs = obj.inputs as Record<string, unknown>;

  const state = buildDefaultState();
  const report: ImportReport = {
    applied: [],
    missing: [],
    unknown: [],
    clamped: [],
    invalid: [],
  };

  // Overlay valid values from the file.
  for (const [cell, raw] of Object.entries(fileInputs)) {
    const spec = SPEC_BY_CELL.get(cell);
    if (!spec) {
      report.unknown.push(cell);
      continue;
    }
    const coerced = coerce(spec, raw, report);
    if (coerced !== undefined) {
      state[cell] = coerced;
      report.applied.push(cell);
    }
  }

  // Known cells the file never mentioned (stay at default).
  for (const spec of ALL_SPECS) {
    if (!(spec.cell in fileInputs)) report.missing.push(spec.cell);
  }

  return { ok: true, state, report };
}

/** Human-readable one-line-per-item summary of an import. */
export function formatImportReport(report: ImportReport): string {
  const lines: string[] = [`Applied ${report.applied.length} input(s).`];
  if (report.clamped.length) {
    lines.push(
      `Clamped ${report.clamped.length}: ` +
        report.clamped.map(c => `${c.cell} ${c.from}→${c.to}`).join(', '),
    );
  }
  if (report.invalid.length) {
    lines.push(
      `Skipped ${report.invalid.length} invalid: ` +
        report.invalid.map(i => `${i.cell} (${i.reason})`).join(', '),
    );
  }
  if (report.unknown.length) {
    lines.push(`Ignored ${report.unknown.length} unknown cell(s): ${report.unknown.join(', ')}`);
  }
  if (report.missing.length) {
    lines.push(`${report.missing.length} input(s) not in file, left at default.`);
  }
  return lines.join('\n');
}
