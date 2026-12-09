import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import './App.css';
import type { InputState, InputValue } from './types/inputs';
import { buildDefaultState } from './inputs/defaultState';
import { changedCells, changedPanels } from './inputs/diffState';
import { CollapsibleSection } from './components/CollapsibleSection';
import { BaseInputs } from './components/BaseInputs';
import { AdvancedInputs } from './components/AdvancedInputs';
import { ScenarioControls } from './components/ScenarioControls';
import { ResultsTable } from './components/ResultsTable';
import { EmissionsChart } from './components/EmissionsChart';
import { CostChart } from './components/CostChart';
import { TradeoffChart } from './components/TradeoffChart';
import { ProcessModelView } from './components/ProcessModelView';
import { AboutPage } from './components/AboutPage';
import { SourcesPage } from './components/SourcesPage';
import { HowToUsePage } from './components/HowToUsePage';
import { selectDisplayPathways } from './components/selectDisplayPathways';
import { calculate, resolveInputs, type EngineResults } from './engine';
import { SPEC_BY_CELL } from './inputs/defaultState';
import { DEFAULT_MODEL_BEHAVIOR, MODEL_BEHAVIOR_KEY } from './engine/modelBehavior';

/** Display label for the calculation mode a result set was computed with. */
function calculationModeLabel(state: InputState): string {
  const value = String(state[MODEL_BEHAVIOR_KEY] ?? DEFAULT_MODEL_BEHAVIOR);
  const spec = SPEC_BY_CELL.get(MODEL_BEHAVIOR_KEY);
  return (spec?.control === 'dropdown' ? spec.optionLabels?.[value] : undefined) ?? value;
}

type View = 'main' | 'process' | 'sources' | 'about' | 'how-to-use';

function App() {
  const [state, setState] = useState<InputState>(buildDefaultState);
  const [results, setResults] = useState<EngineResults | null>(null);
  /** The exact input state `results` was computed from — the staleness baseline. */
  const [calculatedFrom, setCalculatedFrom] = useState<InputState | null>(null);
  const [view, setView] = useState<View>('main');
  /** Message from the last failed calculation (e.g. a zero plant lifetime). */
  const [calculationError, setCalculationError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [view]);

  const handleChange = useCallback((cell: string, value: InputValue) => {
    setState(prev => ({ ...prev, [cell]: value }));
  }, []);

  const handleImport = useCallback((imported: InputState) => {
    setState(imported);
  }, []);

  // Cheap to recompute every render; also used live for the display-only
  // pellet-grade/ESF-target chart selectors below, which the source workbook
  // applies without needing to recompute the underlying 53 pathway rows.
  const resolvedInputs = useMemo(() => resolveInputs(state), [state]);

  const runCalculation = useCallback((): EngineResults | null => {
    try {
      const next = calculate(resolvedInputs);
      setResults(next);
      setCalculatedFrom(state);
      setCalculationError(null);
      return next;
    } catch (error) {
      setCalculationError(error instanceof Error ? error.message : String(error));
      return null;
    }
  }, [resolvedInputs, state]);

  const handleViewResults = useCallback(() => {
    runCalculation();
  }, [runCalculation]);

  // The process model shows intermediates from a calculation, so it needs one to
  // exist. Running it on first open keeps the button from being a dead end —
  // this is a one-off, not the live-recompute-on-every-keystroke behaviour.
  const handleProcessModel = useCallback(() => {
    if (results === null && runCalculation() === null) return;
    setView('process');
  }, [results, runCalculation]);

  const staleCells = useMemo(
    () => (calculatedFrom === null ? [] : changedCells(state, calculatedFrom)),
    [state, calculatedFrom],
  );
  const isStale = results !== null && staleCells.length > 0;
  const stalePanels = useMemo(() => changedPanels(staleCells), [staleCells]);

  if (view === 'process' && results !== null) {
    return (
      <div className="app">
        <AppHeader
          activeView="main"
          onModel={() => setView('main')}
          onSources={() => setView('sources')}
          onAbout={() => setView('about')}
          onHowToUse={() => setView('how-to-use')}
        >
          <span className="app__toolbar-label">Scenario</span>
          <ScenarioControls state={state} onImport={handleImport} />
          <span className="app__workspace-label">Process model: sheets 1–14</span>
        </AppHeader>
        <ProcessModelView
          processModel={results.processModel}
          state={state}
          onChange={handleChange}
          isStale={isStale}
          onBack={() => setView('main')}
        />
      </div>
    );
  }

  if (view === 'sources') {
    return (
      <div className="app">
        <AppHeader
          activeView="sources"
          onModel={() => setView('main')}
          onSources={() => setView('sources')}
          onAbout={() => setView('about')}
          onHowToUse={() => setView('how-to-use')}
        />
        <SourcesPage />
      </div>
    );
  }

  if (view === 'about') {
    return (
      <div className="app">
        <AppHeader
          activeView="about"
          onModel={() => setView('main')}
          onSources={() => setView('sources')}
          onAbout={() => setView('about')}
          onHowToUse={() => setView('how-to-use')}
        />
        <AboutPage />
      </div>
    );
  }

  if (view === 'how-to-use') {
    return (
      <div className="app">
        <AppHeader
          activeView="how-to-use"
          onModel={() => setView('main')}
          onSources={() => setView('sources')}
          onAbout={() => setView('about')}
          onHowToUse={() => setView('how-to-use')}
        />
        <HowToUsePage />
      </div>
    );
  }

  return (
    <div className="app">
      <AppHeader
        activeView="main"
        onModel={() => setView('main')}
        onSources={() => setView('sources')}
        onAbout={() => setView('about')}
        onHowToUse={() => setView('how-to-use')}
      >
        <>
          <span className="app__toolbar-label">Scenario</span>
          <ScenarioControls state={state} onImport={handleImport} />
          <button type="button" className="app__process-btn app__process-link" onClick={handleProcessModel}>
            Process model <span className="app__process-range">Sheets 1–14</span>
            <span aria-hidden="true">→</span>
          </button>
        </>
      </AppHeader>

      <main className="app__main">
        <CollapsibleSection
          title={sectionTitle('Base inputs', isStale && stalePanels.includes('Base inputs'))}
          defaultOpen
          level={1}
        >
          <BaseInputs state={state} onChange={handleChange} />
        </CollapsibleSection>

        <CollapsibleSection
          title={sectionTitle('Advanced inputs', isStale && stalePanels.includes('Advanced inputs'))}
          defaultOpen={false}
          level={1}
        >
          <AdvancedInputs state={state} onChange={handleChange} />
        </CollapsibleSection>

        <div className="app__actions">
          <button
            type="button"
            className={`app__view-btn ${isStale ? 'app__view-btn--stale' : ''}`}
            onClick={handleViewResults}
          >
            {isStale ? 'Recalculate' : 'View results'}
            {isStale ? <span className="app__view-dot" aria-hidden="true" /> : null}
          </button>
        </div>

        {calculationError !== null ? (
          <div className="stale-banner stale-banner--inline" role="alert">
            <span className="stale-banner__icon" aria-hidden="true">
              ⚠
            </span>
            <span>Could not calculate: {calculationError}</span>
          </div>
        ) : null}

        {results === null ? (
          <section className="results-placeholder" aria-label="Results (coming soon)">
            <p className="results-placeholder__note">
              Click "View results" to run the calculation engine. A pathway
              comparison table and two figures (cost and CO₂) will appear here.
            </p>
          </section>
        ) : (
          <section className="results" aria-label="Results">
            {isStale ? (
              <div className="stale-banner" role="status">
                <span className="stale-banner__icon" aria-hidden="true">
                  ⚠
                </span>
                <span>
                  {staleCells.length === 1 ? '1 input has' : `${staleCells.length} inputs have`} changed
                  since these results were run
                  {stalePanels.length > 0 ? ` (${stalePanels.join(', ')})` : ''}. Recalculate to update
                  them.
                </span>
              </div>
            ) : null}
            <div className={isStale ? 'is-stale' : ''}>
              {calculatedFrom !== null ? (
                <p className="results__mode">Calculation mode: {calculationModeLabel(calculatedFrom)}</p>
              ) : null}
              <CollapsibleSection title="Pathway comparison table" defaultOpen level={1}>
                <ResultsTable results={results} />
              </CollapsibleSection>
              <div className="results__charts">
                <TradeoffChart pathways={selectDisplayPathways(results, resolvedInputs)} />
                <EmissionsChart pathways={selectDisplayPathways(results, resolvedInputs)} />
                <CostChart pathways={selectDisplayPathways(results, resolvedInputs)} />
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

interface AppHeaderProps {
  readonly activeView: 'main' | 'sources' | 'about' | 'how-to-use';
  readonly onModel: () => void;
  readonly onSources: () => void;
  readonly onAbout: () => void;
  readonly onHowToUse: () => void;
  readonly children?: ReactNode;
}

function AppHeader({ activeView, onModel, onSources, onAbout, onHowToUse, children }: AppHeaderProps) {
  return (
    <header className="app__header">
      <div className="app__brand">
        <span className="app__title">decarbSTEEL</span>
        <nav className="app__tabs" aria-label="Primary navigation">
          <button
            type="button"
            className={`app__tab ${activeView === 'main' ? 'app__tab--active' : ''}`}
            aria-current={activeView === 'main' ? 'page' : undefined}
            onClick={onModel}
          >
            Model
          </button>
          <button
            type="button"
            className={`app__tab ${activeView === 'sources' ? 'app__tab--active' : ''}`}
            aria-current={activeView === 'sources' ? 'page' : undefined}
            onClick={onSources}
          >
            Sources
          </button>
          <button
            type="button"
            className={`app__tab ${activeView === 'about' ? 'app__tab--active' : ''}`}
            aria-current={activeView === 'about' ? 'page' : undefined}
            onClick={onAbout}
          >
            About
          </button>
          <button
            type="button"
            className={`app__tab ${activeView === 'how-to-use' ? 'app__tab--active' : ''}`}
            aria-current={activeView === 'how-to-use' ? 'page' : undefined}
            onClick={onHowToUse}
          >
            How to Use
          </button>
        </nav>
      </div>
      {children ? <div className="app__header-actions">{children}</div> : null}
    </header>
  );
}

/** Appends a "changed" marker to an accordion title when that panel holds stale edits. */
function sectionTitle(title: string, changed: boolean): string {
  return changed ? `${title}  •  changed` : title;
}

export default App;
