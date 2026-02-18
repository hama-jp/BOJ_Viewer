import { describe, it, expect } from 'vitest';
import {
  normalizeFrequency,
  formatSurveyDate,
  parseDateToTimestamp,
  getDateRangeForPreset,
} from '../dateFormat';

/* ------------------------------------------------------------------ */
/*  normalizeFrequency                                                 */
/* ------------------------------------------------------------------ */

describe('normalizeFrequency', () => {
  it('returns short codes as-is', () => {
    expect(normalizeFrequency('CY')).toBe('CY');
    expect(normalizeFrequency('FY')).toBe('FY');
    expect(normalizeFrequency('CH')).toBe('CH');
    expect(normalizeFrequency('FH')).toBe('FH');
    expect(normalizeFrequency('Q')).toBe('Q');
    expect(normalizeFrequency('M')).toBe('M');
    expect(normalizeFrequency('W')).toBe('W');
    expect(normalizeFrequency('D')).toBe('D');
  });

  it('is case-insensitive for short codes', () => {
    expect(normalizeFrequency('cy')).toBe('CY');
    expect(normalizeFrequency('q')).toBe('Q');
    expect(normalizeFrequency('m')).toBe('M');
    expect(normalizeFrequency('d')).toBe('D');
  });

  it('converts full names to short codes', () => {
    expect(normalizeFrequency('QUARTERLY')).toBe('Q');
    expect(normalizeFrequency('MONTHLY')).toBe('M');
    expect(normalizeFrequency('DAILY')).toBe('D');
    expect(normalizeFrequency('WEEKLY')).toBe('W');
    expect(normalizeFrequency('ANNUAL')).toBe('CY');
    expect(normalizeFrequency('YEARLY')).toBe('CY');
    expect(normalizeFrequency('SEMIANNUAL')).toBe('CH');
  });

  it('converts compound names with CALENDAR/FISCAL', () => {
    expect(normalizeFrequency('CALENDAR YEAR')).toBe('CY');
    expect(normalizeFrequency('FISCAL YEAR')).toBe('FY');
    expect(normalizeFrequency('CALENDAR HALF YEAR')).toBe('CH');
    expect(normalizeFrequency('FISCAL HALF YEAR')).toBe('FH');
  });

  it('returns raw string for unknown values', () => {
    expect(normalizeFrequency('UNKNOWN')).toBe('UNKNOWN');
    expect(normalizeFrequency('XYZ')).toBe('XYZ');
  });

  it('handles empty/falsy input', () => {
    expect(normalizeFrequency('')).toBe('');
  });
});

/* ------------------------------------------------------------------ */
/*  formatSurveyDate                                                   */
/* ------------------------------------------------------------------ */

describe('formatSurveyDate', () => {
  it('formats calendar year', () => {
    expect(formatSurveyDate('20240101', 'CY')).toBe('2024');
    expect(formatSurveyDate('2024', 'CY')).toBe('2024');
  });

  it('formats fiscal year', () => {
    expect(formatSurveyDate('20240401', 'FY')).toBe('2024');
  });

  it('formats calendar half year', () => {
    expect(formatSurveyDate('202403', 'CH')).toBe('2024 H1');
    expect(formatSurveyDate('202409', 'CH')).toBe('2024 H2');
  });

  it('formats quarterly', () => {
    expect(formatSurveyDate('202401', 'Q')).toBe('2024 Q1');
    expect(formatSurveyDate('202404', 'Q')).toBe('2024 Q2');
    expect(formatSurveyDate('202407', 'Q')).toBe('2024 Q3');
    expect(formatSurveyDate('202410', 'Q')).toBe('2024 Q4');
  });

  it('formats monthly', () => {
    expect(formatSurveyDate('202403', 'M')).toBe('2024/03');
    expect(formatSurveyDate('202412', 'M')).toBe('2024/12');
  });

  it('formats daily', () => {
    expect(formatSurveyDate('20240315', 'D')).toBe('2024/03/15');
  });

  it('formats weekly', () => {
    expect(formatSurveyDate('20240318', 'W')).toBe('2024/03/18');
  });

  it('handles full frequency name (e.g. from API)', () => {
    expect(formatSurveyDate('202403', 'QUARTERLY')).toBe('2024 Q1');
    expect(formatSurveyDate('202403', 'MONTHLY')).toBe('2024/03');
    expect(formatSurveyDate('20240315', 'DAILY')).toBe('2024/03/15');
  });

  it('handles short date strings gracefully', () => {
    expect(formatSurveyDate('2024', 'M')).toBe('2024');
    expect(formatSurveyDate('', 'M')).toBe('');
    expect(formatSurveyDate('20', 'M')).toBe('20');
  });
});

/* ------------------------------------------------------------------ */
/*  parseDateToTimestamp                                                */
/* ------------------------------------------------------------------ */

describe('parseDateToTimestamp', () => {
  it('parses 8-digit date string', () => {
    const ts = parseDateToTimestamp('20240315');
    const d = new Date(ts);
    expect(d.getFullYear()).toBe(2024);
    expect(d.getMonth()).toBe(2); // 0-indexed: March = 2
    expect(d.getDate()).toBe(15);
  });

  it('parses 6-digit date string (month precision)', () => {
    const ts = parseDateToTimestamp('202403');
    const d = new Date(ts);
    expect(d.getFullYear()).toBe(2024);
    expect(d.getMonth()).toBe(2);
    expect(d.getDate()).toBe(1);
  });

  it('parses 4-digit date string (year precision)', () => {
    const ts = parseDateToTimestamp('2024');
    const d = new Date(ts);
    expect(d.getFullYear()).toBe(2024);
    expect(d.getMonth()).toBe(0);
  });

  it('returns 0 for empty or short input', () => {
    expect(parseDateToTimestamp('')).toBe(0);
    expect(parseDateToTimestamp('20')).toBe(0);
  });

  it('produces correct ordering', () => {
    const t1 = parseDateToTimestamp('20230101');
    const t2 = parseDateToTimestamp('20240101');
    const t3 = parseDateToTimestamp('20240601');
    expect(t1).toBeLessThan(t2);
    expect(t2).toBeLessThan(t3);
  });
});

/* ------------------------------------------------------------------ */
/*  getDateRangeForPreset                                              */
/* ------------------------------------------------------------------ */

describe('getDateRangeForPreset', () => {
  it('returns empty strings for ALL preset', () => {
    const { start, end } = getDateRangeForPreset('ALL');
    expect(start).toBe('');
    expect(end).toBe('');
  });

  it('returns valid date strings for 1Y preset', () => {
    const { start, end } = getDateRangeForPreset('1Y');
    expect(start).toMatch(/^\d{6}$/);
    expect(end).toMatch(/^\d{6}$/);
    const startYear = Number(start.slice(0, 4));
    const endYear = Number(end.slice(0, 4));
    expect(endYear - startYear).toBe(1);
  });

  it('returns valid date strings for 5Y preset', () => {
    const { start, end } = getDateRangeForPreset('5Y');
    const startYear = Number(start.slice(0, 4));
    const endYear = Number(end.slice(0, 4));
    expect(endYear - startYear).toBe(5);
  });

  it('returns valid date strings for 10Y preset', () => {
    const { start, end } = getDateRangeForPreset('10Y');
    const startYear = Number(start.slice(0, 4));
    const endYear = Number(end.slice(0, 4));
    expect(endYear - startYear).toBe(10);
  });
});
