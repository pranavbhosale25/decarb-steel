import { useRef } from 'react';
import type { InputState } from '../types/inputs';
import {
  serializeScenario,
  parseScenario,
  formatImportReport,
} from '../inputs/scenario';

interface Props {
  state: InputState;
  onImport: (state: InputState) => void;
}

function downloadFilename(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `decarbsteel-scenario-${yyyy}-${mm}-${dd}.json`;
}

export function ScenarioControls({ state, onImport }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const helpRef = useRef<HTMLDialogElement>(null);

  const handleExport = () => {
    const now = new Date();
    const json = serializeScenario(state, now.toISOString());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFilename(now);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset so selecting the same file again still fires onChange.
    e.target.value = '';
    if (!file) return;

    const text = await file.text();
    const result = parseScenario(text);
    if (!result.ok) {
      window.alert(`Import failed:\n${result.error}`);
      return;
    }
    onImport(result.state);
    const summary = formatImportReport(result.report);
    console.log('Scenario imported:', result.report);
    window.alert(`Scenario imported.\n\n${summary}`);
  };

  return (
    <div className="scenario-controls">
      <button type="button" className="app__process-btn" onClick={handleImportClick}>
        Import scenario
      </button>
      <button type="button" className="app__process-btn" onClick={handleExport}>
        Export scenario
      </button>
      <button
        type="button"
        className="scenario-controls__help"
        aria-haspopup="dialog"
        onClick={() => helpRef.current?.showModal()}
      >
        How to save &amp; share
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFileChange}
        hidden
      />
      <dialog
        ref={helpRef}
        className="scenario-help"
        aria-labelledby="scenario-help-title"
      >
        <div className="scenario-help__header">
          <h2 id="scenario-help-title">Save, share and restore a scenario</h2>
          <button type="button" className="app__process-btn" onClick={() => helpRef.current?.close()}>
            Close
          </button>
        </div>
        <div className="scenario-help__content">
          <p>
            A scenario file is a saved set of model inputs. Keep it to return to your assumptions,
            or send it to a colleague so you can work from the same starting point.
          </p>
          <h3>Save or share your inputs</h3>
          <ol>
            <li>Configure your Base inputs and Advanced inputs.</li>
            <li>Select <strong>Export scenario</strong> to download the current inputs as a JSON file.</li>
            <li>Keep the file on your device, or choose to share it with a colleague.</li>
          </ol>
          <h3>Restore a saved scenario</h3>
          <ol>
            <li>Select <strong>Import scenario</strong> and choose a decarbSTEEL JSON scenario file.</li>
            <li>
              Review the import summary. Importing replaces the current input configuration.
              Missing inputs receive model defaults; unsupported or invalid values may be
              ignored or adjusted, as reported in the summary.
            </li>
            <li>Select <strong>View results</strong> or <strong>Recalculate</strong> to calculate the imported scenario.</li>
          </ol>
          <div className="scenario-help__note">
            <h3>Saved inputs, not saved results</h3>
            <p>
              The file contains input settings, not charts or calculated results. You do not
              need to edit the JSON yourself. To reproduce an analysis, use the same model
              version and review any import warnings.
            </p>
          </div>
          <p>
            Export before closing or refreshing the page if you want to keep your inputs.
            Imported files are read in your browser and are not uploaded to the model team.
          </p>
        </div>
      </dialog>
    </div>
  );
}
