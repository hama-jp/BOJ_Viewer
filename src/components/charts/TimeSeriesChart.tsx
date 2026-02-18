import {
  ResponsiveContainer,
  LineChart,
  BarChart,
  AreaChart,
  Line,
  Bar,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Label,
} from 'recharts';
import type { ReactNode } from 'react';
import type { ChartDataPoint, ChartType } from '../../types';
import { normalizeFrequency } from '../../lib/utils/dateFormat';

const COLORS = [
  '#2563eb', '#dc2626', '#16a34a', '#d97706', '#7c3aed',
  '#db2777', '#0891b2', '#65a30d', '#ea580c', '#6366f1',
];

interface TimeSeriesChartProps {
  data: ChartDataPoint[];
  seriesKeys: string[];
  seriesLabels: Record<string, string>;
  chartType: ChartType;
  height?: number;
  /** Y-axis unit label, e.g. "年%", "億円", "JPY" */
  unitLabel?: string;
  /** Frequency hint for X-axis date formatting ("D","M","Q","CY" etc.) */
  frequency?: string;
}

/* ------------------------------------------------------------------ */
/*  Axis formatting helpers                                           */
/* ------------------------------------------------------------------ */

function formatYAxis(value: number): string {
  if (Math.abs(value) >= 1_000_000_000_000) return `${(value / 1_000_000_000_000).toFixed(1)}兆`;
  if (Math.abs(value) >= 100_000_000) return `${(value / 100_000_000).toFixed(1)}億`;
  if (Math.abs(value) >= 10_000) return `${(value / 10_000).toFixed(1)}万`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/**
 * Format BOJ date string ("20240315" / "202403" / "2024") for X-axis tick.
 * Adjusts detail based on frequency and data density.
 */
function formatXAxisDate(dateStr: string, frequency?: string): string {
  if (!dateStr || dateStr.length < 4) return dateStr;

  const freq = frequency ? normalizeFrequency(frequency) : undefined;
  const year = dateStr.slice(0, 4);

  switch (freq) {
    case 'CY':
    case 'FY':
      return year;

    case 'CH':
    case 'FH': {
      const m = dateStr.slice(4, 6);
      return m <= '06' ? `${year} H1` : `${year} H2`;
    }

    case 'Q': {
      const month = Number(dateStr.slice(4, 6));
      return `${year} Q${Math.ceil(month / 3)}`;
    }

    case 'M':
      return dateStr.length >= 6 ? `${year}/${dateStr.slice(4, 6)}` : year;

    case 'D':
    case 'W':
      if (dateStr.length >= 8) {
        return `${year}/${dateStr.slice(4, 6)}/${dateStr.slice(6, 8)}`;
      }
      return dateStr.length >= 6 ? `${year}/${dateStr.slice(4, 6)}` : year;

    default:
      if (dateStr.length >= 8) {
        return `${year}/${dateStr.slice(4, 6)}/${dateStr.slice(6, 8)}`;
      }
      return dateStr.length >= 6 ? `${year}/${dateStr.slice(4, 6)}` : year;
  }
}

/**
 * Smart tick selection: for large datasets, pick roughly `maxTicks` evenly
 * spaced ticks from the data to avoid cluttered axis labels.
 */
function pickTickValues(data: ChartDataPoint[], maxTicks: number = 8): string[] {
  if (data.length <= maxTicks) return data.map((d) => d.date);
  const step = Math.ceil(data.length / maxTicks);
  const ticks: string[] = [];
  for (let i = 0; i < data.length; i += step) {
    ticks.push(data[i].date);
  }
  /* Always include the last point */
  const lastDate = data[data.length - 1].date;
  if (ticks[ticks.length - 1] !== lastDate) {
    ticks.push(lastDate);
  }
  return ticks;
}

function formatTooltipValue(value: number | string | undefined): string {
  if (value == null) return '';
  if (typeof value === 'number') return value.toLocaleString(undefined, { maximumFractionDigits: 4 });
  return value;
}

function formatTooltipLabel(label: ReactNode): string {
  const dateStr = typeof label === 'string' || typeof label === 'number'
    ? String(label)
    : '';
  if (!dateStr || dateStr.length < 4) return dateStr;
  const year = dateStr.slice(0, 4);
  if (dateStr.length >= 8) {
    return `${year}/${dateStr.slice(4, 6)}/${dateStr.slice(6, 8)}`;
  }
  if (dateStr.length >= 6) {
    return `${year}/${dateStr.slice(4, 6)}`;
  }
  return year;
}

/* ------------------------------------------------------------------ */
/*  Chart Component                                                   */
/* ------------------------------------------------------------------ */

export default function TimeSeriesChart({
  data,
  seriesKeys,
  seriesLabels,
  chartType,
  height = 400,
  unitLabel,
  frequency,
}: TimeSeriesChartProps) {
  const ticks = pickTickValues(data);

  /* Compute Y-axis domain from actual data values with padding */
  const yDomain: [number | 'auto', number | 'auto'] = (() => {
    let min = Infinity;
    let max = -Infinity;
    for (const pt of data) {
      for (const key of seriesKeys) {
        const v = (pt as Record<string, unknown>)[key];
        if (typeof v === 'number' && isFinite(v)) {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }
    }
    if (!isFinite(min) || !isFinite(max)) return ['auto', 'auto'] as [string, string] as unknown as [number, number];

    const range = max - min;

    /* If range is very small or zero, let Recharts auto-decide */
    if (range === 0) return ['auto', 'auto'] as [string, string] as unknown as [number, number];

    /* Add ~10% padding; if min is near 0 or negative, keep 0 as floor */
    const padding = range * 0.1;
    const lo = min >= 0 && min - padding < 0 ? 0 : min - padding;
    const hi = max + padding;

    return [lo, hi];
  })();

  const renderSeries = () =>
    seriesKeys.map((key, i) => {
      const color = COLORS[i % COLORS.length];
      const name = seriesLabels[key] ?? key;

      switch (chartType) {
        case 'bar':
          return <Bar key={key} dataKey={key} name={name} fill={color} />;
        case 'area':
          return (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              name={name}
              stroke={color}
              fill={color}
              fillOpacity={0.15}
              connectNulls
            />
          );
        default:
          return (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              name={name}
              stroke={color}
              strokeWidth={2}
              dot={false}
              connectNulls
            />
          );
      }
    });

  const yAxisWidth = unitLabel ? 72 : 60;

  const commonProps = {
    data,
    margin: { top: 5, right: 20, left: 10, bottom: 5 },
  };

  const commonChildren = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
      <XAxis
        dataKey="date"
        ticks={ticks}
        tickFormatter={(v: string) => formatXAxisDate(v, frequency)}
        tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }}
        tickLine={false}
        angle={data.length > 60 ? -30 : 0}
        textAnchor={data.length > 60 ? 'end' : 'middle'}
        height={data.length > 60 ? 50 : 30}
      />
      <YAxis
        domain={yDomain}
        allowDataOverflow
        tickFormatter={formatYAxis}
        tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }}
        tickLine={false}
        width={yAxisWidth}
      >
        {unitLabel && (
          <Label
            value={unitLabel}
            position="top"
            offset={10}
            style={{
              fontSize: 11,
              fill: 'var(--color-text-secondary)',
              textAnchor: 'start',
            }}
          />
        )}
      </YAxis>
      <Tooltip
        formatter={formatTooltipValue}
        labelFormatter={formatTooltipLabel}
        contentStyle={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
          color: 'var(--color-text)',
          borderRadius: '0.375rem',
          fontSize: 13,
        }}
      />
      <Legend wrapperStyle={{ fontSize: 12 }} />
      {renderSeries()}
    </>
  );

  return (
    <ResponsiveContainer width="100%" height={height}>
      {chartType === 'bar' ? (
        <BarChart {...commonProps}>{commonChildren}</BarChart>
      ) : chartType === 'area' ? (
        <AreaChart {...commonProps}>{commonChildren}</AreaChart>
      ) : (
        <LineChart {...commonProps}>{commonChildren}</LineChart>
      )}
    </ResponsiveContainer>
  );
}
