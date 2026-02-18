import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSearchStore } from '../lib/store/searchStore';
import { useDataStore } from '../lib/store/dataStore';
import { useUIStore } from '../lib/store/uiStore';
import { useSeriesLibraryStore } from '../lib/store/seriesLibraryStore';
import { toChartData, normalizeToIndex, filterSeriesByDateRange } from '../lib/utils/transform';
import { formatSurveyDate, getDateRangeForPreset } from '../lib/utils/dateFormat';
import { exportCSV, exportExcel, exportPNG, copyToClipboard } from '../lib/utils/export';
import TimeSeriesChart from '../components/charts/TimeSeriesChart';
import type { PeriodPreset, BojTimeSeries } from '../types';

const PERIOD_PRESETS: PeriodPreset[] = ['1Y', '3Y', '5Y', '10Y', 'ALL'];
const MAX_SERIES = 5;

type YAxisMode = 'shared' | 'separate';

function applyNormalization(series: BojTimeSeries[]): BojTimeSeries[] {
  return series.map((s) => ({
    ...s,
    VALUES: {
      SURVEY_DATES: s.VALUES.SURVEY_DATES,
      VALUES: normalizeToIndex(s.VALUES.VALUES, 0),
    },
  }));
}

export default function ComparePage() {
  const location = useLocation();
  const navigate = useNavigate();

  const { selectedDB, selectedCodes, startDate, endDate, toggleCode } = useSearchStore();
  const { seriesData, isLoading, error, fetchData } = useDataStore();
  const { lang, chartType, periodPreset, setChartType, setPeriodPreset } = useUIStore();
  const addRecent = useSeriesLibraryStore((state) => state.addRecent);

  const [normalize, setNormalize] = useState(false);
  const [yAxisMode, setYAxisMode] = useState<YAxisMode>('shared');
  const [sortAscending, setSortAscending] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const fromState =
    typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? ((location.state as { from?: string }).from ?? undefined)
      : undefined;
  const backTo = fromState && fromState !== '/compare' ? fromState : '/search';
  const backLabel =
    backTo === '/search'
      ? lang === 'EN'
        ? 'Back to Search Results'
        : '検索結果に戻る'
      : backTo === '/databases'
        ? lang === 'EN'
          ? 'Back to Databases'
          : 'DB一覧に戻る'
        : backTo === '/'
          ? lang === 'EN'
            ? 'Back to Home'
            : 'ホームに戻る'
          : lang === 'EN'
            ? 'Back'
            : '戻る';

  // Fetch data on mount
  useEffect(() => {
    if (!selectedDB || selectedCodes.length === 0) return;
    fetchData(selectedDB, selectedCodes, startDate || undefined, endDate || undefined);
  }, [selectedDB, selectedCodes, startDate, endDate, fetchData]);

  useEffect(() => {
    if (!selectedDB || seriesData.length === 0) return;
    for (const series of seriesData.slice(0, MAX_SERIES)) {
      addRecent({
        db: selectedDB,
        code: series.SERIES_CODE,
        name_j: series.NAME_OF_TIME_SERIES_J,
        name_e: series.NAME_OF_TIME_SERIES_E,
      });
    }
  }, [selectedDB, seriesData, addRecent]);

  // Apply period preset filtering
  const filteredSeries = useMemo(() => {
    if (seriesData.length === 0) return [];
    const range = getDateRangeForPreset(periodPreset);
    const filtered = filterSeriesByDateRange(seriesData, range.start, range.end);
    return normalize ? applyNormalization(filtered) : filtered;
  }, [seriesData, periodPreset, normalize]);

  // Build chart data
  const chartData = useMemo(() => toChartData(filteredSeries), [filteredSeries]);

  const seriesKeys = useMemo(
    () => filteredSeries.map((s) => s.SERIES_CODE),
    [filteredSeries],
  );

  const seriesLabels = useMemo(() => {
    const labels: Record<string, string> = {};
    for (const s of filteredSeries) {
      labels[s.SERIES_CODE] =
        lang === 'EN'
          ? s.NAME_OF_TIME_SERIES_E ?? s.SERIES_CODE
          : s.NAME_OF_TIME_SERIES_J ?? s.SERIES_CODE;
    }
    return labels;
  }, [filteredSeries, lang]);

  // Build all-series labels (even before data loads, from codes)
  const allSeriesLabels = useMemo(() => {
    const labels: Record<string, string> = {};
    for (const s of seriesData) {
      labels[s.SERIES_CODE] =
        lang === 'EN'
          ? s.NAME_OF_TIME_SERIES_E ?? s.SERIES_CODE
          : s.NAME_OF_TIME_SERIES_J ?? s.SERIES_CODE;
    }
    return labels;
  }, [seriesData, lang]);

  // Build comparison table data
  const tableData = useMemo(() => {
    if (filteredSeries.length === 0) return [];

    // Collect all unique dates
    const dateSet = new Set<string>();
    for (const s of filteredSeries) {
      for (const d of s.VALUES.SURVEY_DATES) {
        dateSet.add(d);
      }
    }

    const dates = Array.from(dateSet).sort((a, b) => {
      if (sortAscending) return a < b ? -1 : a > b ? 1 : 0;
      return a > b ? -1 : a < b ? 1 : 0;
    });

    // Build lookup maps
    const lookups = new Map<string, Map<string, number | null>>();
    for (const s of filteredSeries) {
      const map = new Map<string, number | null>();
      for (let i = 0; i < s.VALUES.SURVEY_DATES.length; i++) {
        map.set(s.VALUES.SURVEY_DATES[i], s.VALUES.VALUES[i]);
      }
      lookups.set(s.SERIES_CODE, map);
    }

    // Detect frequency for formatting from first series
    const freq = filteredSeries[0]?.FREQUENCY ?? 'M';

    return dates.map((date) => {
      const row: Record<string, string | number | null> = {
        date,
        formattedDate: formatSurveyDate(date, freq),
      };
      for (const s of filteredSeries) {
        row[s.SERIES_CODE] = lookups.get(s.SERIES_CODE)?.get(date) ?? null;
      }
      return row;
    });
  }, [filteredSeries, sortAscending]);

  // Handlers
  const handleRemoveSeries = (code: string) => {
    toggleCode(code);
  };

  const handleExportCSV = () => {
    if (filteredSeries.length === 0) return;
    exportCSV(filteredSeries, 'boj_compare');
  };

  const handleExportExcel = () => {
    if (filteredSeries.length === 0) return;
    exportExcel(filteredSeries, 'boj_compare');
  };

  const handleExportPNG = async () => {
    await exportPNG('chart-container', 'boj_compare_chart');
  };

  const handleCopyToClipboard = async () => {
    if (filteredSeries.length === 0) return;
    await copyToClipboard(filteredSeries);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(backTo)}
          className="inline-flex items-center gap-1 mb-4 text-sm hover:opacity-80 transition-opacity"
          style={{ color: 'var(--color-primary)' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          {backLabel}
        </button>

        <h1
          className="text-xl md:text-2xl font-bold"
          style={{ color: 'var(--color-text)' }}
        >
          {lang === 'EN' ? 'Data Comparison' : 'データ比較'}
        </h1>
      </div>

      {/* Selected Series List */}
      <div
        className="rounded-lg p-4 mb-6"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
            {lang === 'EN' ? 'Selected Series' : '選択中の系列'}{' '}
            <span className="font-normal">
              ({selectedCodes.length}/{MAX_SERIES})
            </span>
          </h2>
          {selectedCodes.length < MAX_SERIES && (
            <button
              onClick={() => navigate('/search', { state: { from: '/compare' } })}
              className="px-3 py-1 text-sm rounded-md font-medium transition-colors hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: '#fff',
              }}
            >
              {lang === 'EN' ? '+ Add Series' : '+ 系列を追加'}
            </button>
          )}
        </div>

        {selectedCodes.length === 0 ? (
          <p className="text-sm py-2" style={{ color: 'var(--color-text-secondary)' }}>
            {lang === 'EN'
              ? 'No series selected. Add series to compare.'
              : '系列が選択されていません。比較する系列を追加してください。'}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selectedCodes.map((code) => (
              <span
                key={code}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  color: 'var(--color-text)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <span className="font-mono text-xs" style={{ color: 'var(--color-primary)' }}>
                  {code}
                </span>
                {allSeriesLabels[code] && allSeriesLabels[code] !== code && (
                  <span
                    className="max-w-[200px] truncate text-xs"
                    style={{ color: 'var(--color-text-secondary)' }}
                  >
                    {allSeriesLabels[code]}
                  </span>
                )}
                <button
                  onClick={() => handleRemoveSeries(code)}
                  className="ml-1 w-4 h-4 flex items-center justify-center rounded-full text-xs hover:opacity-70 transition-opacity"
                  style={{ color: 'var(--color-accent)' }}
                  aria-label={`Remove ${code}`}
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <div
            className="w-8 h-8 border-4 rounded-full animate-spin"
            style={{
              borderColor: 'var(--color-border)',
              borderTopColor: 'var(--color-primary)',
            }}
          />
          <span className="ml-3" style={{ color: 'var(--color-text-secondary)' }}>
            {lang === 'EN' ? 'Loading data...' : 'データ読み込み中...'}
          </span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div
          className="p-4 rounded-md mb-6"
          style={{
            backgroundColor: 'var(--color-accent)',
            color: '#fff',
            opacity: 0.9,
          }}
        >
          <p className="font-semibold">{lang === 'EN' ? 'Error' : 'エラー'}</p>
          <p className="text-sm mt-1">{error}</p>
        </div>
      )}

      {/* Main Content */}
      {!isLoading && !error && filteredSeries.length > 0 && (
        <>
          {/* Chart Section */}
          <div
            className="rounded-lg p-4 md:p-6 mb-6"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            {/* Chart Controls Row 1: Chart Type + Period Presets */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              {/* Chart Type Selector */}
              <div className="flex gap-1">
                {(['line', 'bar', 'area'] as const).map((ct) => (
                  <button
                    key={ct}
                    onClick={() => setChartType(ct)}
                    className="px-3 py-1.5 text-sm rounded-md font-medium transition-colors"
                    style={{
                      backgroundColor:
                        chartType === ct ? 'var(--color-primary)' : 'transparent',
                      color: chartType === ct ? '#fff' : 'var(--color-text-secondary)',
                      border: `1px solid ${
                        chartType === ct ? 'var(--color-primary)' : 'var(--color-border)'
                      }`,
                    }}
                  >
                    {ct.charAt(0).toUpperCase() + ct.slice(1)}
                  </button>
                ))}
              </div>

              {/* Period Presets */}
              <div className="flex gap-1">
                {PERIOD_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setPeriodPreset(preset)}
                    className="px-3 py-1.5 text-sm rounded-md font-medium transition-colors"
                    style={{
                      backgroundColor:
                        periodPreset === preset ? 'var(--color-primary)' : 'transparent',
                      color:
                        periodPreset === preset ? '#fff' : 'var(--color-text-secondary)',
                      border: `1px solid ${
                        periodPreset === preset
                          ? 'var(--color-primary)'
                          : 'var(--color-border)'
                      }`,
                    }}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Chart Controls Row 2: Y-Axis Mode + Normalize Toggle */}
            <div className="flex flex-wrap items-center gap-4 mb-4">
              {/* Y-Axis Mode Toggle */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                  {lang === 'EN' ? 'Y-Axis:' : 'Y軸:'}
                </span>
                <div className="flex gap-1">
                  {(['shared', 'separate'] as YAxisMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setYAxisMode(mode)}
                      className="px-2.5 py-1 text-xs rounded-md font-medium transition-colors"
                      style={{
                        backgroundColor:
                          yAxisMode === mode ? 'var(--color-primary-light)' : 'transparent',
                        color:
                          yAxisMode === mode ? '#fff' : 'var(--color-text-secondary)',
                        border: `1px solid ${
                          yAxisMode === mode
                            ? 'var(--color-primary-light)'
                            : 'var(--color-border)'
                        }`,
                      }}
                    >
                      {mode === 'shared'
                        ? lang === 'EN'
                          ? 'Shared'
                          : '共通'
                        : lang === 'EN'
                          ? 'Separate'
                          : '個別'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Normalize Toggle */}
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                  {lang === 'EN' ? 'Normalize (Base=100):' : '指数化 (基準=100):'}
                </span>
                <button
                  onClick={() => setNormalize(!normalize)}
                  className="relative w-10 h-5 rounded-full transition-colors"
                  style={{
                    backgroundColor: normalize
                      ? 'var(--color-primary)'
                      : 'var(--color-border)',
                  }}
                  role="switch"
                  aria-checked={normalize}
                >
                  <span
                    className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform"
                    style={{
                      transform: normalize ? 'translateX(20px)' : 'translateX(0)',
                    }}
                  />
                </button>
              </label>
            </div>

            {/* Separate Y-axis notice */}
            {yAxisMode === 'separate' && (
              <div
                className="text-xs px-3 py-2 rounded-md mb-4"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  color: 'var(--color-text-secondary)',
                  border: '1px solid var(--color-border)',
                }}
              >
                {lang === 'EN'
                  ? 'Separate Y-axes are not supported in this view. Consider using the Normalize toggle to compare series with different scales.'
                  : '個別Y軸はこのビューではサポートされていません。スケールが異なる系列を比較する場合は、指数化トグルの使用をご検討ください。'}
              </div>
            )}

            {/* Chart Container */}
            <div id="chart-container" className="w-full" style={{ backgroundColor: 'var(--color-surface)' }}>
              <TimeSeriesChart
                data={chartData}
                seriesKeys={seriesKeys}
                seriesLabels={seriesLabels}
                chartType={chartType}
                height={400}
                unitLabel={
                  normalize
                    ? lang === 'EN' ? 'Index (Base=100)' : '指数 (基準=100)'
                    : filteredSeries[0]
                      ? lang === 'EN'
                        ? filteredSeries[0].UNIT_E ?? ''
                        : filteredSeries[0].UNIT_J ?? ''
                      : ''
                }
                frequency={filteredSeries[0]?.FREQUENCY}
              />
            </div>
          </div>

          {/* Export Buttons */}
          <div className="flex flex-wrap gap-2 mb-6">
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 text-sm rounded-md font-medium transition-colors hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)',
              }}
            >
              CSV
            </button>
            <button
              onClick={handleExportExcel}
              className="px-4 py-2 text-sm rounded-md font-medium transition-colors hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)',
              }}
            >
              Excel
            </button>
            <button
              onClick={handleExportPNG}
              className="px-4 py-2 text-sm rounded-md font-medium transition-colors hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)',
              }}
            >
              PNG
            </button>
            <button
              onClick={handleCopyToClipboard}
              className="px-4 py-2 text-sm rounded-md font-medium transition-colors hover:opacity-90"
              style={{
                backgroundColor: copySuccess
                  ? 'var(--color-primary)'
                  : 'var(--color-surface)',
                color: copySuccess ? '#fff' : 'var(--color-text)',
                border: `1px solid ${
                  copySuccess ? 'var(--color-primary)' : 'var(--color-border)'
                }`,
              }}
            >
              {copySuccess
                ? lang === 'EN'
                  ? 'Copied!'
                  : 'コピー済!'
                : lang === 'EN'
                  ? 'Copy'
                  : 'コピー'}
            </button>
          </div>

          {/* Comparison Table */}
          <div
            className="rounded-lg overflow-hidden"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div
              className="px-4 md:px-6 py-3 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--color-border)' }}
            >
              <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>
                {lang === 'EN' ? 'Comparison Table' : '比較テーブル'}
              </h2>
              <button
                onClick={() => setSortAscending(!sortAscending)}
                className="px-3 py-1 text-xs rounded-md font-medium transition-colors hover:opacity-80"
                style={{
                  backgroundColor: 'var(--color-bg)',
                  color: 'var(--color-text-secondary)',
                  border: '1px solid var(--color-border)',
                }}
              >
                {lang === 'EN' ? 'Date' : '日付'}{' '}
                {sortAscending ? '\u2191' : '\u2193'}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ backgroundColor: 'var(--color-bg)' }}>
                    <th
                      className="px-4 py-3 text-left font-semibold whitespace-nowrap"
                      style={{
                        color: 'var(--color-text-secondary)',
                        borderBottom: '2px solid var(--color-border)',
                      }}
                    >
                      {lang === 'EN' ? 'Date' : '日付'}
                    </th>
                    {filteredSeries.map((s) => (
                      <th
                        key={s.SERIES_CODE}
                        className="px-4 py-3 text-right font-semibold whitespace-nowrap max-w-[200px] truncate"
                        style={{
                          color: 'var(--color-text-secondary)',
                          borderBottom: '2px solid var(--color-border)',
                        }}
                        title={seriesLabels[s.SERIES_CODE]}
                      >
                        {seriesLabels[s.SERIES_CODE]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableData.map((row, idx) => (
                    <tr
                      key={row.date as string}
                      style={{
                        backgroundColor:
                          idx % 2 === 0 ? 'var(--color-surface)' : 'var(--color-bg)',
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      <td
                        className="px-4 py-2.5 whitespace-nowrap font-mono text-sm"
                        style={{ color: 'var(--color-text)' }}
                      >
                        {row.formattedDate as string}
                      </td>
                      {filteredSeries.map((s) => {
                        const val = row[s.SERIES_CODE];
                        return (
                          <td
                            key={s.SERIES_CODE}
                            className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums"
                            style={{ color: 'var(--color-text)' }}
                          >
                            {val != null
                              ? (val as number).toLocaleString(undefined, {
                                  maximumFractionDigits: 4,
                                })
                              : 'n/a'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {tableData.length === 0 && (
                    <tr>
                      <td
                        colSpan={1 + filteredSeries.length}
                        className="px-4 py-8 text-center"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        {lang === 'EN' ? 'No data available' : 'データがありません'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Empty state when no codes are selected and not loading */}
      {!isLoading && !error && selectedCodes.length === 0 && (
        <div className="text-center py-16">
          <p className="mb-4" style={{ color: 'var(--color-text-secondary)' }}>
            {lang === 'EN'
              ? 'No series selected for comparison. Search and select up to 5 series.'
              : '比較する系列が選択されていません。検索画面から最大5系列を選択してください。'}
          </p>
          <button
            onClick={() => navigate('/search', { state: { from: '/compare' } })}
            className="px-4 py-2 rounded-md text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            {lang === 'EN' ? 'Go to Search' : '検索画面へ'}
          </button>
        </div>
      )}
    </div>
  );
}
