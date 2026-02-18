import { describe, it, expect } from 'vitest';
import {
  filterSeriesByDateRange,
  calculatePeriodChange,
  calculateChangeRate,
  normalizeToIndex,
  toChartData,
} from '../transform';
import type { BojTimeSeries } from '../../../types';

/* ------------------------------------------------------------------ */
/*  Helper: create a minimal BojTimeSeries                             */
/* ------------------------------------------------------------------ */

function makeSeries(
  code: string,
  dates: string[],
  values: (number | null)[],
): BojTimeSeries {
  return {
    SERIES_CODE: code,
    FREQUENCY: 'M',
    LAST_UPDATE: '2024-01-01',
    VALUES: { SURVEY_DATES: dates, VALUES: values },
  };
}

/* ------------------------------------------------------------------ */
/*  filterSeriesByDateRange                                            */
/* ------------------------------------------------------------------ */

describe('filterSeriesByDateRange', () => {
  const series = [
    makeSeries('S1', ['202301', '202306', '202312', '202406'], [10, 20, 30, 40]),
  ];

  it('returns all data when no range specified', () => {
    const result = filterSeriesByDateRange(series, '', '');
    expect(result[0].VALUES.SURVEY_DATES).toEqual(['202301', '202306', '202312', '202406']);
  });

  it('filters by start date', () => {
    const result = filterSeriesByDateRange(series, '202306', '');
    expect(result[0].VALUES.SURVEY_DATES).toEqual(['202306', '202312', '202406']);
    expect(result[0].VALUES.VALUES).toEqual([20, 30, 40]);
  });

  it('filters by end date', () => {
    const result = filterSeriesByDateRange(series, '', '202312');
    expect(result[0].VALUES.SURVEY_DATES).toEqual(['202301', '202306', '202312']);
    expect(result[0].VALUES.VALUES).toEqual([10, 20, 30]);
  });

  it('filters by both start and end date', () => {
    const result = filterSeriesByDateRange(series, '202306', '202312');
    expect(result[0].VALUES.SURVEY_DATES).toEqual(['202306', '202312']);
    expect(result[0].VALUES.VALUES).toEqual([20, 30]);
  });

  it('returns empty arrays when range matches nothing', () => {
    const result = filterSeriesByDateRange(series, '202501', '202512');
    expect(result[0].VALUES.SURVEY_DATES).toEqual([]);
    expect(result[0].VALUES.VALUES).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/*  calculatePeriodChange                                              */
/* ------------------------------------------------------------------ */

describe('calculatePeriodChange', () => {
  it('calculates differences between consecutive values', () => {
    expect(calculatePeriodChange([100, 110, 105, 120])).toEqual([null, 10, -5, 15]);
  });

  it('handles null values', () => {
    expect(calculatePeriodChange([100, null, 105])).toEqual([null, null, null]);
  });

  it('returns [null] for single value', () => {
    expect(calculatePeriodChange([100])).toEqual([null]);
  });

  it('returns empty array for empty input', () => {
    expect(calculatePeriodChange([])).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/*  calculateChangeRate                                                */
/* ------------------------------------------------------------------ */

describe('calculateChangeRate', () => {
  it('calculates percentage change', () => {
    const result = calculateChangeRate([100, 110, 100]);
    expect(result[0]).toBeNull();
    expect(result[1]).toBeCloseTo(10, 5);     // (110-100)/100 * 100 = 10%
    expect(result[2]).toBeCloseTo(-9.0909, 3); // (100-110)/110 * 100 ≈ -9.09%
  });

  it('returns null when previous value is zero', () => {
    expect(calculateChangeRate([0, 100])).toEqual([null, null]);
  });

  it('returns null when values contain null', () => {
    expect(calculateChangeRate([100, null, 120])).toEqual([null, null, null]);
  });

  it('handles negative values correctly', () => {
    const result = calculateChangeRate([-100, -50]);
    // (-50 - (-100)) / |-100| * 100 = 50%
    expect(result[1]).toBeCloseTo(50, 5);
  });
});

/* ------------------------------------------------------------------ */
/*  normalizeToIndex                                                   */
/* ------------------------------------------------------------------ */

describe('normalizeToIndex', () => {
  it('normalizes values to base=100 at index 0', () => {
    const result = normalizeToIndex([200, 400, 100, 300]);
    expect(result).toEqual([100, 200, 50, 150]);
  });

  it('normalizes with custom base index', () => {
    const result = normalizeToIndex([200, 400, 100, 300], 1);
    expect(result).toEqual([50, 100, 25, 75]);
  });

  it('preserves null values', () => {
    const result = normalizeToIndex([200, null, 400]);
    expect(result).toEqual([100, null, 200]);
  });

  it('returns original values when base is zero', () => {
    const result = normalizeToIndex([0, 100, 200]);
    expect(result).toEqual([0, 100, 200]);
  });

  it('returns original values when base is null', () => {
    const result = normalizeToIndex([null, 100, 200]);
    expect(result).toEqual([null, 100, 200]);
  });
});

/* ------------------------------------------------------------------ */
/*  toChartData                                                        */
/* ------------------------------------------------------------------ */

describe('toChartData', () => {
  it('converts single series to chart data', () => {
    const series = [makeSeries('S1', ['202401', '202402', '202403'], [10, 20, 30])];
    const result = toChartData(series);
    expect(result).toEqual([
      { date: '202401', S1: 10 },
      { date: '202402', S1: 20 },
      { date: '202403', S1: 30 },
    ]);
  });

  it('merges multiple series by date', () => {
    const series = [
      makeSeries('S1', ['202401', '202402'], [10, 20]),
      makeSeries('S2', ['202401', '202402'], [100, 200]),
    ];
    const result = toChartData(series);
    expect(result).toEqual([
      { date: '202401', S1: 10, S2: 100 },
      { date: '202402', S1: 20, S2: 200 },
    ]);
  });

  it('handles non-overlapping dates', () => {
    const series = [
      makeSeries('S1', ['202401'], [10]),
      makeSeries('S2', ['202402'], [20]),
    ];
    const result = toChartData(series);
    expect(result).toEqual([
      { date: '202401', S1: 10 },
      { date: '202402', S2: 20 },
    ]);
  });

  it('sorts output by date', () => {
    const series = [
      makeSeries('S1', ['202403', '202401', '202402'], [30, 10, 20]),
    ];
    const result = toChartData(series);
    expect(result.map((d) => d.date)).toEqual(['202401', '202402', '202403']);
  });

  it('handles null values in series', () => {
    const series = [makeSeries('S1', ['202401', '202402'], [10, null])];
    const result = toChartData(series);
    expect(result[1].S1).toBeNull();
  });

  it('returns empty array for empty input', () => {
    expect(toChartData([])).toEqual([]);
  });
});
