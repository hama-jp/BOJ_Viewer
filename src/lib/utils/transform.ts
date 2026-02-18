import type { BojTimeSeries, ChartDataPoint } from '../../types';

/**
 * 日付範囲で系列データをフィルタリング
 */
export function filterSeriesByDateRange(
  series: BojTimeSeries[],
  start: string,
  end: string,
): BojTimeSeries[] {
  if (!start && !end) return series;
  return series.map((s) => {
    const filteredIndices: number[] = [];
    for (let i = 0; i < s.VALUES.SURVEY_DATES.length; i++) {
      const d = String(s.VALUES.SURVEY_DATES[i]);
      if (start && d < start) continue;
      if (end && d > end) continue;
      filteredIndices.push(i);
    }
    return {
      ...s,
      VALUES: {
        SURVEY_DATES: filteredIndices.map((i) => s.VALUES.SURVEY_DATES[i]),
        VALUES: filteredIndices.map((i) => s.VALUES.VALUES[i]),
      },
    };
  });
}

/**
 * 前期比（差分）を計算
 */
export function calculatePeriodChange(values: (number | null)[]): (number | null)[] {
  return values.map((val, i) => {
    if (i === 0 || val == null || values[i - 1] == null) return null;
    return val - values[i - 1]!;
  });
}

/**
 * 前期比変化率（%）を計算
 */
export function calculateChangeRate(values: (number | null)[]): (number | null)[] {
  return values.map((val, i) => {
    if (i === 0 || val == null || values[i - 1] == null || values[i - 1] === 0) return null;
    return ((val - values[i - 1]!) / Math.abs(values[i - 1]!)) * 100;
  });
}

/**
 * 基準時点=100の指数化
 */
export function normalizeToIndex(values: (number | null)[], baseIndex: number = 0): (number | null)[] {
  const baseValue = values[baseIndex];
  if (baseValue == null || baseValue === 0) return values;
  return values.map((val) => (val == null ? null : (val / baseValue) * 100));
}

/**
 * BojTimeSeries[] を Recharts 向けの ChartDataPoint[] に変換
 * 各行が1つの日付、各列が1つの系列コードに対応
 */
export function toChartData(seriesList: BojTimeSeries[]): ChartDataPoint[] {
  const dateMap = new Map<string, ChartDataPoint>();

  for (const series of seriesList) {
    const { SURVEY_DATES, VALUES } = series.VALUES;
    for (let i = 0; i < SURVEY_DATES.length; i++) {
      const date = String(SURVEY_DATES[i]);
      if (!dateMap.has(date)) {
        dateMap.set(date, { date });
      }
      dateMap.get(date)![series.SERIES_CODE] = VALUES[i];
    }
  }

  return Array.from(dateMap.values()).sort((a, b) => {
    if (a.date < b.date) return -1;
    if (a.date > b.date) return 1;
    return 0;
  });
}
