import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { PathwayResult } from '../engine';
import { CATEGORY_AXIS_WIDTH, categoryChartHeight } from './chartLayout';
import { shortPathwayLabel } from './pathwayLabel';
import { ChartTooltip } from './ChartTooltip';
import { RESULT_CURRENCY_FORMAT } from './resultFormatting';

interface Props {
  pathways: PathwayResult[];
}

const CURRENCY_FORMAT = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** Horizontal bar — production cost per pathway. Single series, so no legend
 * (the chart title already names what's plotted) — see dataviz skill. */
export function CostChart({ pathways }: Props) {
  const data = useMemo(
    () =>
      [...pathways]
        .map((p) => ({ name: shortPathwayLabel(p.pathway), cost: p.metrics.productionCostUsdPerTls }))
        .sort((a, b) => a.cost - b.cost),
    [pathways],
  );

  const chartHeight = categoryChartHeight(data.map(d => d.name), 40);

  return (
    <div className="chart-card">
      <h3 className="chart-card__title">Production cost by pathway</h3>
      <p className="chart-card__subtitle">$ per tonne liquid steel (CAPEX + maintenance + labor + variable cost incl. CO₂)</p>
      <ResponsiveContainer width="100%" height={chartHeight}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 4 }} barCategoryGap={6}>
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            tickFormatter={(v: number) => CURRENCY_FORMAT.format(v)}
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--text)', fontSize: 12 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={CATEGORY_AXIS_WIDTH}
            // See EmissionsChart: Recharts drops colliding category labels by
            // default, which leaves bars with no identity at all.
            interval={0}
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--text-h)', fontSize: 12 }}
          />
          <Tooltip
            // Hovering anywhere in the row band triggers it, not just the bar.
            cursor={{ fill: 'var(--code-bg)' }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              return (
                <ChartTooltip
                  title={String(label)}
                  rows={[{ label: 'Production cost', value: `${RESULT_CURRENCY_FORMAT.format(Number(payload[0].value ?? 0))} / tLS` }]}
                />
              );
            }}
          />
          <Bar dataKey="cost" fill="var(--cost-bar)" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
