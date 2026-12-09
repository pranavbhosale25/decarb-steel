import type { AnyInputSpec, InputValue } from '../types/inputs';
import { InfoTip } from './InfoTip';

interface Props {
  spec: AnyInputSpec;
  value: InputValue;
  onChange: (cell: string, value: InputValue) => void;
}

const EXCEL_INPUT_SHEET = 'Model Inputs & Outputs';

/** Workbook location of a state key; null for settings that are not Excel cells. */
function excelReferenceFor(cell: string): { sheet: string; cell: string } | null {
  if (cell.startsWith('PC_')) return { sheet: '6. Production Cost', cell: cell.slice(3) };
  return /^[A-Z]+\d+$/.test(cell) ? { sheet: EXCEL_INPUT_SHEET, cell } : null;
}

/** Round a number for display to the spec's precision (default 2). */
function formatNumber(value: number, precision = 2): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: precision,
  });
}


export function InputControl({ spec, value, onChange }: Props) {
  return (
    <div className="control">
      <div className="control__head">
        <label className="control__label" htmlFor={spec.cell}>
          {spec.label}
          {spec.unit ? <span className="control__unit"> ({spec.unit})</span> : null}
        </label>
        <InfoTip
          text={spec.tooltip}
          label={`More about ${spec.label}`}
          source={spec.source}
          excelReference={excelReferenceFor(spec.cell) ?? undefined}
        />
      </div>
      <div className="control__body">{renderControl(spec, value, onChange)}</div>
    </div>
  );
}

function renderControl(
  spec: AnyInputSpec,
  value: InputValue,
  onChange: (cell: string, value: InputValue) => void,
) {
  switch (spec.control) {
    case 'slider': {
      const isMax = value === 'MAX';
      const numeric = typeof value === 'number' ? value : spec.max;
      const readout = isMax ? 'MAX' : formatNumber(numeric, spec.precision ?? 2);
      return (
        <div className="control__slider">
          <input
            id={spec.cell}
            type="range"
            min={spec.min}
            max={spec.max}
            step={spec.step}
            // When the sentinel is active, park the thumb at the max position.
            value={isMax ? spec.max : numeric}
            onChange={e => onChange(spec.cell, Number(e.target.value))}
          />
          <output className="control__readout">{readout}</output>
        </div>
      );
    }
    case 'numeric': {
      const numeric = typeof value === 'number' ? value : spec.defaultValue;
      if (spec.readOnly) {
        return (
          <output id={spec.cell} className="control__display">
            {formatNumber(numeric, spec.precision ?? 2)}
          </output>
        );
      }
      return (
        <input
          id={spec.cell}
          type="number"
          className="control__number"
          min={spec.min}
          max={spec.max}
          step={spec.step ?? 'any'}
          value={numeric}
          onChange={e => onChange(spec.cell, Number(e.target.value))}
        />
      );
    }
    case 'toggle': {
      const checked = value === true;
      return (
        <label className="control__toggle">
          <input
            id={spec.cell}
            type="checkbox"
            checked={checked}
            onChange={e => onChange(spec.cell, e.target.checked)}
          />
          <span className="control__toggle-text">{checked ? 'On' : 'Off'}</span>
        </label>
      );
    }
    case 'dropdown': {
      const selected = typeof value === 'string' ? value : spec.defaultValue;
      return (
        <select
          id={spec.cell}
          className="control__select"
          value={selected}
          onChange={e => onChange(spec.cell, e.target.value)}
        >
          {spec.options.map(opt => (
            <option key={opt} value={opt}>
              {spec.optionLabels?.[opt] ?? opt}
            </option>
          ))}
        </select>
      );
    }
  }
}
