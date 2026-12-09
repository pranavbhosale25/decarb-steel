import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PathwayResult } from '../engine';
import { CATEGORY_AXIS_WIDTH, categoryChartHeight } from './chartLayout';
import { shortPathwayLabel } from './pathwayLabel';
import { ChartTooltip } from './ChartTooltip';
import { RESULT_NUMBER_FORMAT } from './resultFormatting';

interface Props {
  pathways: PathwayResult[];
}

const NUMBER_FORMAT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** Stacked horizontal bar — Scope 1/2/3 per pathway. Fixed categorical order
 * (Scope 1 -> slot 1, Scope 2 -> slot 2, Scope 3 -> slot 3), never re-cycled
 * regardless of which pathways are currently displayed. */
export function EmissionsChart({ pathways }: Props) {
  const data = useMemo(
    () =>
      [...pathways]
        .map((p) => ({
          name: shortPathwayLabel(p.pathway),
          Scope1: p.metrics.scope1KgCo2PerTls,
          Scope2: p.metrics.scope2KgCo2PerTls,
          Scope3: p.metrics.scope3KgCo2PerTls,
        }))
        .sort(
          (a, b) => a.Scope1 + a.Scope2 + a.Scope3 - (b.Scope1 + b.Scope2 + b.Scope3),
        ),
    [pathways],
  );

  const chartHeight = categoryChartHeight(data.map(d => d.name), 70);

  return (
    <div className="chart-card">
      <h3 className="chart-card__title">CO₂ emissions by pathway</h3>
      <p className="chart-card__subtitle">kg CO₂ per tonne liquid steel, by scope</p>
      <ResponsiveContainer width="100%" height={chartHeight}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 4 }} barCategoryGap={6}>
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            tickFormatter={(v: number) => NUMBER_FORMAT.format(v)}
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--text)', fontSize: 12 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={CATEGORY_AXIS_WIDTH}
            // interval={0} forces every category label to render. Recharts defaults
            // category axes to "preserveEnd", which drops labels it thinks would
            // collide — leaving anonymous bars. On this chart the pathway name is
            // the only identity a bar has (colour encodes scope, not pathway), so
            // a dropped label makes that row unreadable.
            interval={0}
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--text-h)', fontSize: 12 }}
          />
          <Tooltip
            // Hovering anywhere in the row band triggers it, not just the bar.
            cursor={{ fill: 'var(--code-bg)' }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const total = payload.reduce((sum, p) => sum + Number(p.value ?? 0), 0);
              return (
                <ChartTooltip
                  title={String(label)}
                  rows={[
                    ...payload.map(p => ({
                      label: String(p.name),
                      value: `${RESULT_NUMBER_FORMAT.format(Number(p.value ?? 0))} kg`,
                      color: String(p.color ?? p.fill ?? ''),
                    })),
                    { label: 'Total', value: `${RESULT_NUMBER_FORMAT.format(total)} kg CO₂/tLS`, total: true },
                  ]}
                />
              );
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: 13 }}
            // Identity belongs to the swatch, not the words — Recharts tints legend
            // text with the series colour unless told otherwise.
            formatter={(value: string) => <span style={{ color: 'var(--text)' }}>{value}</span>}
          />
          <Bar dataKey="Scope1" name="Scope 1: Direct" stackId="emissions" fill="var(--series-1)" stroke="var(--bg)" strokeWidth={1} />
          <Bar dataKey="Scope2" name="Scope 2: Purchased energy" stackId="emissions" fill="var(--series-2)" stroke="var(--bg)" strokeWidth={1} />
          <Bar dataKey="Scope3" name="Scope 3: Upstream" stackId="emissions" fill="var(--series-3)" stroke="var(--bg)" strokeWidth={1} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
