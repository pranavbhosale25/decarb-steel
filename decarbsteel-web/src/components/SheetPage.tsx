import type { InputState, InputValue } from '../types/inputs';
import type { ProcessModel } from '../engine';
import type { SheetSpec, SheetSection, ValueRow } from '../processModel/sheetRegistry';
import { findInputSpec } from '../inputs/inputConfig';
import { InputControl } from './InputControl';

interface Props {
  spec: SheetSpec;
  processModel: ProcessModel;
  state: InputState;
  onChange: (cell: string, value: InputValue) => void;
  /** Dims the computed values when they no longer match the current inputs.
   *  Never dims the input controls — those are live and still editable. */
  isStale: boolean;
}

function formatValue(value: number | string, precision = 2): string {
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString(undefined, {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
}

function SectionTable({ section }: { section: SheetSection }) {
  const columnCount = section.columns?.length ?? 1;
  return (
    <div className="sheet-section">
      <h3 className="sheet-section__title">{section.title}</h3>
      {section.description ? <p className="sheet-section__desc">{section.description}</p> : null}
      {section.rows.length > 0 ? (
        <div className="sheet-section__scroll">
          <table className="sheet-table">
            <thead>
              <tr>
                {/* First column holds row labels, so its header stays blank. */}
                <th scope="col" className="sheet-table__label-col" />
                {section.columns
                  ? section.columns.map(c => (
                      <th key={c} scope="col">
                        {c}
                      </th>
                    ))
                  : <th scope="col">Value</th>}
              </tr>
            </thead>
            <tbody>
              {section.rows.map((row: ValueRow) => (
                <tr key={row.label}>
                  {/* Unit rides with the label rather than in a trailing column — on a
                      wide multi-column section a far-right unit column scrolls out of view. */}
                  <th scope="row" className="sheet-table__label-col">
                    {row.label}
                    {row.unit ? <span className="sheet-table__unit"> ({row.unit})</span> : null}
                    {row.note ? <span className="sheet-table__note">{row.note}</span> : null}
                  </th>
                  {Array.from({ length: columnCount }, (_, i) => (
                    <td key={i} className="sheet-table__value">
                      {formatValue(row.values[i], row.precision)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

/**
 * One sheet of the process model: what it does, the inputs it consumes
 * (editable in place — same specs and same state as the main input form, so an
 * edit here is identical to editing it there), and its computed intermediates.
 */
export function SheetPage({ spec, processModel, state, onChange, isStale }: Props) {
  const sections = spec.build(processModel);
  const inputSpecs = spec.inputCells.map(findInputSpec).filter(s => s !== undefined);
  const hasComputedValues = sections.some(section => section.rows.length > 0);

  return (
    <article className="sheet-page">
      <header className="sheet-page__head">
        <p className="sheet-page__eyebrow">Sheet {spec.sheetNumber}</p>
        <h2 className="sheet-page__title">{spec.title}</h2>
        <p className="sheet-page__desc">{spec.description}</p>
      </header>

      {inputSpecs.length > 0 ? (
        <section className="sheet-page__inputs" aria-label={`Inputs used by ${spec.title}`}>
          <h3 className="sheet-section__title">Inputs used by this sheet</h3>
          <p className="sheet-section__desc">
            These are the same inputs as on the main page — editing one here changes it there too.
            Material prices and emission factors are shared across every sheet and stay under
            Advanced inputs.
          </p>
          <div className="input-grid">
            {inputSpecs.map(inputSpec => (
              <InputControl
                key={inputSpec.cell}
                spec={inputSpec}
                value={state[inputSpec.cell]}
                onChange={onChange}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section
        className={`sheet-page__values ${isStale && hasComputedValues ? 'is-stale' : ''}`}
        aria-label={`${hasComputedValues ? 'Computed values' : 'Reference information'} for ${spec.title}`}
      >
        {sections.map(section => (
          <SectionTable key={section.title} section={section} />
        ))}
      </section>
    </article>
  );
}
