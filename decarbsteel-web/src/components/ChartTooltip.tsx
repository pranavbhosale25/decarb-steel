import type { ReactNode } from 'react';

export interface TooltipRow {
  label: string;
  value: string;
  /** Series colour for the swatch. Omit for rows that aren't a series. */
  color?: string;
  /** Renders above a rule, as a summary of the rows above it. */
  total?: boolean;
}

interface Props {
  title: string;
  rows: TooltipRow[];
  children?: ReactNode;
}

/**
 * One tooltip body for every chart in the app.
 *
 * The charts previously each styled their own — two used Recharts' default with
 * an inline `contentStyle`, which renders small, cramped, and ignores the theme
 * tokens for its rows. Values are the thing being read here, so they get a
 * readable size and tabular figures, and a colour swatch carries series
 * identity rather than tinting the text.
 */
export function ChartTooltip({ title, rows, children }: Props) {
  return (
    <div className="chart-tooltip" role="tooltip">
      <p className="chart-tooltip__title">{title}</p>
      <table className="chart-tooltip__rows">
        <tbody>
          {rows.map(r => (
            <tr key={r.label} className={r.total ? 'chart-tooltip__row--total' : undefined}>
              <th scope="row">
                {r.color ? <span className="chart-tooltip__swatch" style={{ background: r.color }} aria-hidden="true" /> : null}
                {r.label}
              </th>
              <td>{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {children}
    </div>
  );
}
