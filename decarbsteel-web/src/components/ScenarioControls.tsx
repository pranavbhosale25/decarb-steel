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
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFileChange}
        hidden
      />
    </div>
  );
}
