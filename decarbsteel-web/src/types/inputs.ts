export type InputValue = number | boolean | string;

/**
 * Where an input's value comes from. Mirrors the source workbook's own
 * cell-color legend (ReadMe sheet): 'user-selection' = orange (a scenario
 * choice, not itself sourced), 'assumption' = light blue (a default the
 * model authors chose), 'measured'/'literature' = a cited external source,
 * 'derived' = gray (computed from other cells, not independently sourced).
 *
 * `citation` is a short inline label shown in the tooltip (e.g. "Zang et al.
 * (2023)"); the full formatted reference lives in the About page's
 * References section.
 */
export type SourceKind = 'measured' | 'literature' | 'assumption' | 'derived' | 'user-selection';

export interface InputSource {
  readonly kind: SourceKind;
  readonly citation?: string;
  readonly note?: string;
}

export interface ExcelReference {
  readonly sheet: string;
  readonly cell: string;
}

interface BaseInputSpec {
  readonly cell: string;
  readonly label: string;
  readonly unit?: string;
  readonly tooltip: string;
  readonly source?: InputSource;
  /** Explicit locations for assumptions shared by more than one sheet. */
  readonly excelReferences?: readonly ExcelReference[];
}

export interface SliderInputSpec extends BaseInputSpec {
  readonly control: 'slider';
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly defaultValue: number | 'MAX';
  /** When true, reaching max sets state to the sentinel string 'MAX'. */
  readonly hasMaxSentinel?: boolean;
  /** Decimal places for the live readout. Default: 2. */
  readonly precision?: number;
}

export interface ToggleInputSpec extends BaseInputSpec {
  readonly control: 'toggle';
  readonly defaultValue: boolean;
}

export interface DropdownInputSpec extends BaseInputSpec {
  readonly control: 'dropdown';
  readonly options: readonly string[];
  readonly defaultValue: string;
}

export interface NumericInputSpec extends BaseInputSpec {
  readonly control: 'numeric';
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly defaultValue: number;
  readonly precision?: number;
  /** When true, renders as a non-editable display instead of an input: for
   *  cells that are formula-derived in the source workbook (not free inputs)
   *  and have no effect on the engine when changed. The tooltip should
   *  explain why. */
  readonly readOnly?: boolean;
}

export type AnyInputSpec =
  | SliderInputSpec
  | ToggleInputSpec
  | DropdownInputSpec
  | NumericInputSpec;

export type AdvancedGroup =
  | 'Plant & cost'
  | 'Material prices'
  | 'Scope 1 emissions factors'
  | 'Scope 2 emissions factors'
  | 'Scope 3 emissions factors'
  | 'Process assumptions'
  | 'Carbon capture'
  | 'Hydrogen bounds';

/** Advanced inputs extend the base union with a required group assignment. */
export type AdvancedInputSpec = AnyInputSpec & {
  readonly group: AdvancedGroup;
};

export type Tier1InputSpec = AnyInputSpec;

export type InputState = Record<string, InputValue>;
