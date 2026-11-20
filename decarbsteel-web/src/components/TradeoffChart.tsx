import { useMemo } from 'react';
import {
  CartesianGrid, Label, LabelList, Legend, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from 'recharts';
import type { PathwayResult } from '../engine';
import { shortPathwayLabel } from './pathwayLabel';
import { ChartTooltip } from './ChartTooltip';
import { RESULT_CURRENCY_FORMAT, RESULT_NUMBER_FORMAT } from './resultFormatting';

interface Props {
  pathways: PathwayResult[];
}

const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const KG = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/**
 * Ironmaking route — the categorical dimension this chart colours by.
 *
 * Exactly three families, and that is a hard constraint rather than a modelling
 * choice: a scatter puts every series adjacent to every other, so it is graded
 * on the all-pairs colour gate, and the reference palette only validates its
 * first three slots under that gate (see index.css --route-*). A fourth family
 * would have to fold into "Other" or become a facet.
 *
 * The split is also the model's primary decarbonisation lever: keep the blast
 * furnace, replace it with direct reduction, or melt scrap.
 */
const ROUTES = [
  { key: 'bf', label: 'Blast furnace', color: 'var(--route-1)' },
  { key: 'dri', label: 'Direct reduction', color: 'var(--route-2)' },
  { key: 'scrap', label: 'Scrap & pig iron', color: 'var(--route-3)' },
] as const;

type RouteKey = (typeof ROUTES)[number]['key'];

function routeOf(pathway: string): RouteKey {
  if (pathway.startsWith('BF')) return 'bf';
  if (pathway.startsWith('Scrap') || pathway.startsWith('Pig Iron')) return 'scrap';
  return 'dri';
}

interface Point {
  name: string;
  cost: number;
  co2: number;
  /** Non-empty only for frontier points — see paretoFrontier. */
  frontierLabel: string;
}

/**
 * Chooses which points get a direct label — selective, never all 24.
 *
 * Two rules, unioned:
 *  1. The Pareto frontier: pathways no other pathway beats on both axes at once.
 *  2. The lowest-emission pathway within each route family.
 *
 * Rule 2 exists because rule 1 alone collapses to a single label under default
 * inputs — scrap-EAF is both the cheapest and the cleanest, so it dominates
 * everything. That is a real finding, but it leaves the other two families
 * anonymous, and a user comparing routes wants to know the best available
 * option in each. The frontier still grows on its own once inputs move (a high
 * scrap price, say), and these rules overlap rather than conflict.
 */
function markLabels(points: Point[], routeOfIndex: (i: number) => RouteKey): void {
  const bestByRoute = new Map<RouteKey, Point>();
  points.forEach((p, i) => {
    const route = routeOfIndex(i);
    const incumbent = bestByRoute.get(route);
    if (!incumbent || p.co2 < incumbent.co2) bestByRoute.set(route, p);
  });
  const highlighted = new Set<Point>(bestByRoute.values());

  for (const p of points) {
    const dominated = points.some(
      q => q !== p && q.cost <= p.cost && q.co2 <= p.co2 && (q.cost < p.cost || q.co2 < p.co2),
    );
    if (!dominated) highlighted.add(p);
  }
  for (const p of points) p.frontierLabel = highlighted.has(p) ? p.name : '';
}

/** Cost vs total CO₂ per pathway — the trade-off the whole model exists to explore. */
export function TradeoffChart({ pathways }: Props) {
  const byRoute = useMemo(() => {
    const all: Point[] = pathways.map(p => ({
      name: shortPathwayLabel(p.pathway),
      cost: p.metrics.productionCostUsdPerTls,
      co2: p.metrics.scope1KgCo2PerTls + p.metrics.scope2KgCo2PerTls + p.metrics.scope3KgCo2PerTls,
      frontierLabel: '',
    }));
    markLabels(all, i => routeOf(pathways[i].pathway));
    return ROUTES.map(r => ({
      ...r,
      data: all.filter((_, i) => routeOf(pathways[i].pathway) === r.key),
    }));
  }, [pathways]);

  return (
    <div className="chart-card">
      <h3 className="chart-card__title">Cost vs CO₂ by pathway</h3>
      <p className="chart-card__subtitle">
        Lower and further left is better. Labelled: the frontier (nothing beats them on both cost and emissions at
        once), plus the lowest-emission option in each route.
      </p>
      <ResponsiveContainer width="100%" height={460}>
        <ScatterChart margin={{ top: 8, right: 32, bottom: 42, left: 12 }}>
          <CartesianGrid stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            dataKey="cost"
            name="Production cost"
            tickFormatter={(v: number) => USD.format(v)}
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--text)', fontSize: 12 }}
            domain={['dataMin - 20', 'dataMax + 20']}
          >
            <Label value="Production cost ($/tLS)" position="insideBottom" offset={-28} fill="var(--text)" fontSize={13} />
          </XAxis>
          <YAxis
            type="number"
            dataKey="co2"
            name="Total CO₂"
            tickFormatter={(v: number) => KG.format(v)}
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--text)', fontSize: 12 }}
            domain={['dataMin - 100', 'dataMax + 100']}
            width={76}
          >
            <Label
              value="Total CO₂ (kg/tLS)"
              angle={-90}
              position="insideLeft"
              style={{ textAnchor: 'middle' }}
              fill="var(--text)"
              fontSize={13}
            />
          </YAxis>
          {/* Bigger marks than the 70 this started at — the hit target has to be
              comfortably larger than a pinprick to hover on a 24-point scatter. */}
          <ZAxis range={[150, 150]} />
          <Tooltip
            cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '3 3' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as Point;
              return (
                <ChartTooltip
                  title={d.name}
                  rows={[
                    { label: 'Production cost', value: `${RESULT_CURRENCY_FORMAT.format(d.cost)} / tLS` },
                    { label: 'Total CO₂', value: `${RESULT_NUMBER_FORMAT.format(d.co2)} kg / tLS` },
                  ]}
                />
              );
            }}
          />
          <Legend
            verticalAlign="top"
            height={28}
            wrapperStyle={{ fontSize: 13 }}
            // Recharts tints legend text with the series colour by default. Identity
            // belongs to the swatch; the words stay in ink.
            formatter={(value: string) => <span style={{ color: 'var(--text)' }}>{value}</span>}
          />
          {byRoute.map(r => (
            <Scatter key={r.key} name={r.label} data={r.data} fill={r.color} stroke="var(--bg)" strokeWidth={2}>
              <LabelList
                dataKey="frontierLabel"
                position="right"
                offset={10}
                style={{ fill: 'var(--text-h)', fontSize: 11 }}
              />
            </Scatter>
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
