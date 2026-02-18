import { useState, useEffect, useCallback } from 'react';
import { useSearchStore } from '../../lib/store/searchStore';
import type { Lang } from '../../types';

interface PeriodPickerProps {
  lang: Lang;
}

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

function parseYYYYMM(value: string): { year: string; month: string } {
  if (!value || value.length < 6) return { year: '', month: '' };
  return { year: value.slice(0, 4), month: value.slice(4, 6) };
}

function toYYYYMM(year: string, month: string): string {
  if (!year) return '';
  return `${year}${month || '01'}`;
}

export default function PeriodPicker({ lang }: PeriodPickerProps) {
  const { startDate, endDate, setDateRange } = useSearchStore();

  const parsedStart = parseYYYYMM(startDate);
  const parsedEnd = parseYYYYMM(endDate);

  const [startYear, setStartYear] = useState(parsedStart.year);
  const [startMonth, setStartMonth] = useState(parsedStart.month);
  const [endYear, setEndYear] = useState(parsedEnd.year);
  const [endMonth, setEndMonth] = useState(parsedEnd.month);

  // Sync local state when store changes externally (e.g., clearSelection)
  useEffect(() => {
    const ps = parseYYYYMM(startDate);
    const pe = parseYYYYMM(endDate);
    setStartYear(ps.year);
    setStartMonth(ps.month);
    setEndYear(pe.year);
    setEndMonth(pe.month);
  }, [startDate, endDate]);

  const propagate = useCallback(
    (sy: string, sm: string, ey: string, em: string) => {
      const start = toYYYYMM(sy, sm);
      const end = toYYYYMM(ey, em);
      setDateRange(start, end);
    },
    [setDateRange],
  );

  const handleStartYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, 4);
    setStartYear(v);
    propagate(v, startMonth, endYear, endMonth);
  };

  const handleStartMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStartMonth(e.target.value);
    propagate(startYear, e.target.value, endYear, endMonth);
  };

  const handleEndYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, 4);
    setEndYear(v);
    propagate(startYear, startMonth, v, endMonth);
  };

  const handleEndMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setEndMonth(e.target.value);
    propagate(startYear, startMonth, endYear, e.target.value);
  };

  const inputClasses =
    'px-3 py-2 text-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-[var(--color-primary)] transition-colors';

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
        {lang === 'JP' ? '期間指定' : 'Period'}
      </label>

      {/* Start */}
      <div className="flex flex-col gap-1">
        <span className="text-xs text-[var(--color-text-secondary)]">
          {lang === 'JP' ? '開始' : 'Start'}
        </span>
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="numeric"
            placeholder={lang === 'JP' ? '年 (例: 2020)' : 'Year (e.g. 2020)'}
            value={startYear}
            onChange={handleStartYearChange}
            maxLength={4}
            className={`${inputClasses} flex-1 min-w-0`}
          />
          <select
            value={startMonth}
            onChange={handleStartMonthChange}
            className={`${inputClasses} w-20`}
          >
            <option value="">{lang === 'JP' ? '月' : 'Mo'}</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* End */}
      <div className="flex flex-col gap-1">
        <span className="text-xs text-[var(--color-text-secondary)]">
          {lang === 'JP' ? '終了' : 'End'}
        </span>
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="numeric"
            placeholder={lang === 'JP' ? '年 (例: 2024)' : 'Year (e.g. 2024)'}
            value={endYear}
            onChange={handleEndYearChange}
            maxLength={4}
            className={`${inputClasses} flex-1 min-w-0`}
          />
          <select
            value={endMonth}
            onChange={handleEndMonthChange}
            className={`${inputClasses} w-20`}
          >
            <option value="">{lang === 'JP' ? '月' : 'Mo'}</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
        {lang === 'JP' ? '※ 1850年～2050年' : 'Range: 1850 - 2050'}
      </p>
    </div>
  );
}
