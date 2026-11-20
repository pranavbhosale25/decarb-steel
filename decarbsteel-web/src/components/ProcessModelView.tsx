import { useState } from 'react';
import type { InputState, InputValue } from '../types/inputs';
import type { ProcessModel } from '../engine';
import { SHEET_GROUP_ORDER, SHEET_REGISTRY, findSheet, sheetsInGroup } from '../processModel/sheetRegistry';
import { SheetPage } from './SheetPage';

interface Props {
  processModel: ProcessModel;
  state: InputState;
  onChange: (cell: string, value: InputValue) => void;
  /** True when inputs have changed since the calculation these values came from. */
  isStale: boolean;
  onBack: () => void;
}

/**
 * Full-page drill-down into the 14 source sheets, replacing the main input /
 * results page while open. Left rail navigates 13 sheet pages grouped into the
 * four stages of the model (sheet 14 is a shared enthalpy lookup, not a stage —
 * see sheetRegistry.ts); the right pane shows one sheet at a time.
 *
 * Values shown are a snapshot from the last calculation, not live: editing an
 * input here marks the results stale (same as editing it on the main page) and
 * the user re-runs from there.
 */
export function ProcessModelView({ processModel, state, onChange, isStale, onBack }: Props) {
  const [selectedId, setSelectedId] = useState<string>(SHEET_REGISTRY[0].id);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const selected = findSheet(selectedId) ?? SHEET_REGISTRY[0];

  return (
    <div className={`process-model ${sidebarOpen ? '' : 'process-model--collapsed'}`}>
      <nav className="process-nav" aria-label="Process model sheets">
        <div className="process-nav__head">
          {sidebarOpen ? <span className="process-nav__heading">Process model</span> : null}
          <button
            type="button"
            className="process-nav__toggle"
            onClick={() => setSidebarOpen(o => !o)}
            aria-expanded={sidebarOpen}
            aria-label={sidebarOpen ? 'Collapse sheet list' : 'Expand sheet list'}
            title={sidebarOpen ? 'Collapse sheet list' : 'Expand sheet list'}
          >
            {sidebarOpen ? '«' : '»'}
          </button>
        </div>

        {sidebarOpen ? (
          <div className="process-nav__groups">
            {SHEET_GROUP_ORDER.map(group => (
              <div key={group} className="process-nav__group">
                <p className="process-nav__group-title">{group}</p>
                <ul className="process-nav__list">
                  {sheetsInGroup(group).map(sheet => (
                    <li key={sheet.id}>
                      <button
                        type="button"
                        className={`process-nav__item ${sheet.id === selectedId ? 'process-nav__item--active' : ''}`}
                        onClick={() => setSelectedId(sheet.id)}
                        aria-current={sheet.id === selectedId ? 'page' : undefined}
                      >
                        <span className="process-nav__num">{sheet.sheetNumber}</span>
                        <span className="process-nav__label">{sheet.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
      </nav>

      <div className="process-content">
        <div className="process-content__bar">
          <button type="button" className="process-back" onClick={onBack}>
            ← Back to inputs &amp; results
          </button>
        </div>

        {isStale ? (
          <div className="stale-banner stale-banner--inline" role="status">
            <span className="stale-banner__icon" aria-hidden="true">
              ⚠
            </span>
            <span>
              Inputs have changed since these values were calculated. Go back and re-run to update
              them.
            </span>
          </div>
        ) : null}

        <SheetPage
          spec={selected}
          processModel={processModel}
          state={state}
          onChange={onChange}
          isStale={isStale}
        />
      </div>
    </div>
  );
}
