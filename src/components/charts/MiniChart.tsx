import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, ReferenceLine } from 'recharts';

interface MiniChartProps {
  data: { date: string; value: number | null }[];
  label: string;
  latestValue?: string;
  unit?: string;
  color?: string;
}

/* ── helpers ─────────────────────────────────── */

/** "20250218" → "2025/02" */
function shortDate(d: string): string {
  if (!d || d.length < 6) return d;
  return `${d.slice(0, 4)}/${d.slice(4, 6)}`;
}

/** Compact number for Y-axis (e.g. 5894035 → "589万") */
function compactY(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_0000_0000) return `${(v / 1_0000_0000).toFixed(0)}億`;
  if (abs >= 1_0000) return `${(v / 1_0000).toFixed(0)}万`;
  if (abs >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(2);
}

/* ── component ───────────────────────────────── */

export default function MiniChart({
  data,
  label,
  latestValue,
  unit,
  color = '#2563eb',
}: MiniChartProps) {
  /* Compute min / max for Y-axis domain */
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const d of data) {
    if (d.value != null) {
      if (d.value < minVal) minVal = d.value;
      if (d.value > maxVal) maxVal = d.value;
    }
  }
  if (!isFinite(minVal)) { minVal = 0; maxVal = 0; }

  /* 8% padding so the line doesn't touch edges */
  const range = maxVal - minVal || 1;
  const domainMin = minVal - range * 0.08;
  const domainMax = maxVal + range * 0.08;

  /* Pick 2-3 representative X ticks: first, middle, last */
  const xTicks: string[] = [];
  if (data.length > 0) {
    xTicks.push(data[0].date);
    if (data.length > 6) {
      xTicks.push(data[Math.floor(data.length / 2)].date);
    }
    xTicks.push(data[data.length - 1].date);
  }

  return (
    <div className="bg-[var(--color-surface)] rounded-lg shadow p-4">
      {/* Chart area — taller than before to make room for axes */}
      <div className="h-28 mb-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--color-border)"
              strokeOpacity={0.4}
              vertical={false}
            />
            {/* X axis: start / mid / end dates */}
            <XAxis
              dataKey="date"
              ticks={xTicks}
              tickFormatter={shortDate}
              tick={{ fontSize: 9, fill: 'var(--color-text-secondary)' }}
              tickLine={false}
              axisLine={{ stroke: 'var(--color-border)', strokeWidth: 0.5 }}
              interval="preserveStartEnd"
            />

            {/* Y axis: min / max values */}
            <YAxis
              domain={[domainMin, domainMax]}
              ticks={[minVal, maxVal]}
              tickFormatter={compactY}
              tick={{ fontSize: 9, fill: 'var(--color-text-secondary)' }}
              tickLine={false}
              axisLine={false}
              width={44}
            />

            {/* Zero line when data crosses zero */}
            {minVal < 0 && maxVal > 0 && (
              <ReferenceLine
                y={0}
                stroke="var(--color-text-secondary)"
                strokeDasharray="3 3"
                strokeOpacity={0.5}
              />
            )}

            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={color}
              fillOpacity={0.08}
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Text labels */}
      <div className="text-sm font-medium text-[var(--color-text)] truncate">{label}</div>
      {latestValue != null && (
        <div className="text-lg font-bold text-[var(--color-text)] mt-0.5">
          {latestValue}
          {unit && (
            <span className="text-xs font-normal text-[var(--color-text-secondary)] ml-1">
              {unit}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
