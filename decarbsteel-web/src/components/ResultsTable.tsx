import { useMemo, useState } from 'react';
import type { EngineResults, PathwayResult } from '../engine';
import { RESULT_NUMBER_FORMAT as NUMBER_FORMAT } from './resultFormatting';

type SortKey = 'pathway' | 'scope1' | 'scope2' | 'scope3' | 'variableCost' | 'productionCost';

interface Props {
  results: EngineResults;
}

const COLUMNS: { key: SortKey; label: string; unit: string }[] = [
  { key: 'scope1', label: 'Scope 1', unit: 'kg CO₂/tLS' },
  { key: 'scope2', label: 'Scope 2', unit: 'kg CO₂/tLS' },
  { key: 'scope3', label: 'Scope 3', unit: 'kg CO₂/tLS' },
  { key: 'variableCost', label: 'Variable cost', unit: '$/tLS' },
  { key: 'productionCost', label: 'Production cost', unit: '$/tLS' },
];

function metricFor(p: PathwayResult, key: SortKey): number {
  switch (key) {
    case 'scope1':
      return p.metrics.scope1KgCo2PerTls;
    case 'scope2':
      return p.metrics.scope2KgCo2PerTls;
    case 'scope3':
      return p.metrics.scope3KgCo2PerTls;
    case 'variableCost':
      return p.metrics.variableCostUsdPerTls;
    case 'productionCost':
      return p.metrics.productionCostUsdPerTls;
    default:
      return 0;
  }
}

/** Full 53-pathway comparison table — unlike the charts, this shows every row
 * (no display-only filtering), since it's the "see everything" surface. */
export function ResultsTable({ results }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('productionCost');
  const [sortAsc, setSortAsc] = useState(true);

  const sorted = useMemo(() => {
    const rows = [...results.pathways];
    rows.sort((a, b) => {
      if (sortKey === 'pathway') {
        return sortAsc ? a.pathway.localeCompare(b.pathway) : b.pathway.localeCompare(a.pathway);
      }
      const diff = metricFor(a, sortKey) - metricFor(b, sortKey);
      return sortAsc ? diff : -diff;
    });
    return rows;
  }, [results, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortAsc((asc) => !asc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const sortIndicator = (key: SortKey) => (key === sortKey ? (sortAsc ? ' ▲' : ' ▼') : '');

  return (
    <div className="results-table__scroll">
      <table className="results-table">
        <thead>
          <tr>
            <th className="results-table__sortable results-table__sticky" onClick={() => handleSort('pathway')}>
              Pathway{sortIndicator('pathway')}
            </th>
            <th>Pellet grade</th>
            {COLUMNS.map((col) => (
              <th key={col.key} className="results-table__sortable results-table__num" onClick={() => handleSort(col.key)}>
                {col.label}
                {sortIndicator(col.key)}
                <span className="results-table__unit"> ({col.unit})</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => (
            <tr key={p.row}>
              <td className="results-table__sticky">{p.pathway}</td>
              <td className="results-table__grade">{p.pelletGrade ?? '—'}</td>
              <td className="results-table__num">{NUMBER_FORMAT.format(p.metrics.scope1KgCo2PerTls)}</td>
              <td className="results-table__num">{NUMBER_FORMAT.format(p.metrics.scope2KgCo2PerTls)}</td>
              <td className="results-table__num">{NUMBER_FORMAT.format(p.metrics.scope3KgCo2PerTls)}</td>
              <td className="results-table__num">{NUMBER_FORMAT.format(p.metrics.variableCostUsdPerTls)}</td>
              <td className="results-table__num">{NUMBER_FORMAT.format(p.metrics.productionCostUsdPerTls)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
