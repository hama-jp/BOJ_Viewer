import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSearchStore } from '../lib/store/searchStore';
import { useDataStore } from '../lib/store/dataStore';
import { useUIStore } from '../lib/store/uiStore';
import { useSeriesLibraryStore } from '../lib/store/seriesLibraryStore';
import { toChartData, calculatePeriodChange, calculateChangeRate, filterSeriesByDateRange } from '../lib/utils/transform';
import { formatSurveyDate, getDateRangeForPreset } from '../lib/utils/dateFormat';
import { exportCSV, exportExcel, exportPNG, copyToClipboard } from '../lib/utils/export';
import TimeSeriesChart from '../components/charts/TimeSeriesChart';
import type { ChartType, PeriodPreset } from '../types';

const CHART_TYPES: { value: ChartType; label: string }[] = [
  { value: 'line', label: 'Line' },
  { value: 'bar', label: 'Bar' },
  { value: 'area', label: 'Area' },
];

const PERIOD_PRESETS: PeriodPreset[] = ['1Y', '3Y', '5Y', '10Y', 'ALL'];

export default function ViewPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const { selectedDB, selectedCodes, startDate, endDate } = useSearchStore();
  const { seriesData, isLoading, error, fetchData } = useDataStore();
  const { lang, chartType, periodPreset, setChartType, setPeriodPreset } = useUIStore();
  const favorites = useSeriesLibraryStore((state) => state.favorites);
  const addRecent = useSeriesLibraryStore((state) => state.addRecent);
  const toggleFavorite = useSeriesLibraryStore((state) => state.toggleFavorite);

  const [copySuccess, setCopySuccess] = useState(false);

  const fromState =
    typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? ((location.state as { from?: string }).from ?? undefined)
      : undefined;
  const backTo = fromState && fromState !== '/view' ? fromState : '/';
  const backLabel =
    backTo === '/search'
      ? lang === 'EN'
        ? 'Back to Search Results'
        : '検索結果に戻る'
      : backTo === '/databases'
        ? lang === 'EN'
          ? 'Back to Databases'
          : 'DB一覧に戻る'
        : backTo === '/compare'
          ? lang === 'EN'
            ? 'Back to Compare'
            : '比較に戻る'
          : lang === 'EN'
            ? 'Back to Home'
            : 'ホームに戻る';

  // Fetch data on mount
  useEffect(() => {
    if (!selectedDB || selectedCodes.length === 0) return;
    fetchData(selectedDB, selectedCodes, startDate || undefined, endDate || undefined);
  }, [selectedDB, selectedCodes, startDate, endDate, fetchData]);

  useEffect(() => {
    if (!selectedDB || seriesData.length === 0) return;
    for (const series of seriesData.slice(0, 5)) {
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
    return filterSeriesByDateRange(seriesData, range.start, range.end);
  }, [seriesData, periodPreset]);

  // Prepare chart data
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

  // Primary series for header info
  const primarySeries = filteredSeries[0] ?? null;

  const seriesName = primarySeries
    ? lang === 'EN'
      ? primarySeries.NAME_OF_TIME_SERIES_E ?? primarySeries.SERIES_CODE
      : primarySeries.NAME_OF_TIME_SERIES_J ?? primarySeries.SERIES_CODE
    : '';

  const seriesUnit = primarySeries
    ? lang === 'EN'
      ? primarySeries.UNIT_E ?? ''
      : primarySeries.UNIT_J ?? ''
    : '';

  const frequencyLabel = primarySeries?.FREQUENCY ?? '';
  const hasMultipleSeries = selectedCodes.length > 1;
  const primaryIsFavorite = !!(
    selectedDB &&
    primarySeries &&
    favorites.some((item) => item.db === selectedDB && item.code === primarySeries.SERIES_CODE)
  );

  const handleTogglePrimaryFavorite = () => {
    if (!selectedDB || !primarySeries) return;
    toggleFavorite({
      db: selectedDB,
      code: primarySeries.SERIES_CODE,
      name_j: primarySeries.NAME_OF_TIME_SERIES_J,
      name_e: primarySeries.NAME_OF_TIME_SERIES_E,
    });
  };

  // Build table rows for all series (shown for single series; for multi-series, show first)
  const tableData = useMemo(() => {
    if (filteredSeries.length === 0) return [];

    // For single series, show detailed table with period change and change rate
    // For multiple series, show the first series details
    const target = filteredSeries[0];
    const { SURVEY_DATES, VALUES } = target.VALUES;
    const periodChanges = calculatePeriodChange(VALUES);
    const changeRates = calculateChangeRate(VALUES);

    const rows = SURVEY_DATES.map((rawDate, i) => ({
      date: String(rawDate),
      formattedDate: formatSurveyDate(String(rawDate), target.FREQUENCY),
      value: VALUES[i],
      periodChange: periodChanges[i],
      changeRate: changeRates[i],
    }));

    // Reverse chronological order (newest first)
    return rows.slice().reverse();
  }, [filteredSeries]);

  // Export handlers
  const handleExportCSV = () => {
    if (filteredSeries.length === 0) return;
    exportCSV(filteredSeries, `boj_data_${selectedCodes.join('_')}`);
  };

  const handleExportExcel = () => {
    if (filteredSeries.length === 0) return;
    exportExcel(filteredSeries, `boj_data_${selectedCodes.join('_')}`);
  };

  const handleExportPNG = async () => {
    await exportPNG('chart-container', `boj_chart_${selectedCodes.join('_')}`);
  };

  const handleCopyToClipboard = async () => {
    if (filteredSeries.length === 0) return;
    await copyToClipboard(filteredSeries);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  // No selection guard
  if (!selectedDB || selectedCodes.length === 0) {
    return (
      <div className="p-8 text-center">
        <p className="text-[var(--color-text-secondary)] mb-4">
          {lang === 'EN'
            ? 'No series selected. Please search and select data first.'
            : '系列が選択されていません。検索画面からデータを選択してください。'}
        </p>
        <button
          onClick={() => navigate('/search')}
          className="px-4 py-2 rounded-md text-white"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          {lang === 'EN' ? 'Go to Search' : '検索画面へ'}
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header Area */}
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
          className="text-xl md:text-2xl font-bold break-words"
          style={{ color: 'var(--color-text)' }}
        >
          {seriesName}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            onClick={handleTogglePrimaryFavorite}
            disabled={!primarySeries}
            className="px-3 py-1.5 text-xs rounded-md font-medium transition-colors"
            style={{
              backgroundColor: primaryIsFavorite ? 'var(--color-primary)' : 'var(--color-surface)',
              color: primaryIsFavorite ? '#fff' : 'var(--color-text-secondary)',
              border: `1px solid ${
                primaryIsFavorite ? 'var(--color-primary)' : 'var(--color-border)'
              }`,
              opacity: primarySeries ? 1 : 0.5,
            }}
          >
            {primaryIsFavorite
              ? (lang === 'EN' ? '★ Favorited' : '★ お気に入り済み')
              : (lang === 'EN' ? '☆ Add Favorite' : '☆ お気に入り追加')}
          </button>

          {hasMultipleSeries && (
            <button
              onClick={() => navigate('/compare', { state: { from: '/view' } })}
              className="px-3 py-1.5 text-xs rounded-md font-medium border transition-colors"
              style={{
                borderColor: 'var(--color-primary)',
                color: 'var(--color-primary)',
                backgroundColor: 'transparent',
              }}
            >
              {lang === 'EN' ? 'Open Compare View' : '比較ビューを開く'}
            </button>
          )}
        </div>

        <div
          className="mt-2 flex flex-wrap gap-3 text-sm"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <span className="font-mono" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '0.25rem', padding: '0.125rem 0.5rem' }}>
            {selectedCodes.join(', ')}
          </span>
          {seriesUnit && (
            <span>
              {lang === 'EN' ? 'Unit' : '単位'}: {seriesUnit}
            </span>
          )}
          {frequencyLabel && (
            <span>
              {lang === 'EN' ? 'Frequency' : '頻度'}: {frequencyLabel}
            </span>
          )}
        </div>

        {hasMultipleSeries && (
          <div
            className="mt-3 rounded-md px-3 py-2 text-xs"
            style={{
              backgroundColor: 'var(--color-bg)',
              color: 'var(--color-text-secondary)',
              border: '1px solid var(--color-border)',
            }}
          >
            {lang === 'EN'
              ? `Multiple series selected (${selectedCodes.length}). This page's detail table shows the first series only: ${primarySeries?.SERIES_CODE ?? ''}.`
              : `複数系列を選択中（${selectedCodes.length}件）。この画面の詳細テーブルは先頭系列のみ表示します: ${primarySeries?.SERIES_CODE ?? ''}。`}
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

      {/* Main Content (visible when not loading and no error) */}
      {!isLoading && !error && filteredSeries.length > 0 && (
        <>
          {/* Chart Controls */}
          <div
            className="rounded-lg p-4 md:p-6 mb-6"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              {/* Chart Type Selector */}
              <div className="flex gap-1">
                {CHART_TYPES.map((ct) => (
                  <button
                    key={ct.value}
                    onClick={() => setChartType(ct.value)}
                    className="px-3 py-1.5 text-sm rounded-md font-medium transition-colors"
                    style={{
                      backgroundColor:
                        chartType === ct.value
                          ? 'var(--color-primary)'
                          : 'transparent',
                      color:
                        chartType === ct.value
                          ? '#fff'
                          : 'var(--color-text-secondary)',
                      border: `1px solid ${
                        chartType === ct.value
                          ? 'var(--color-primary)'
                          : 'var(--color-border)'
                      }`,
                    }}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>

              {/* Period Preset Buttons */}
              <div className="flex gap-1">
                {PERIOD_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setPeriodPreset(preset)}
                    className="px-3 py-1.5 text-sm rounded-md font-medium transition-colors"
                    style={{
                      backgroundColor:
                        periodPreset === preset
                          ? 'var(--color-primary)'
                          : 'transparent',
                      color:
                        periodPreset === preset
                          ? '#fff'
                          : 'var(--color-text-secondary)',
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

            {/* Chart Container */}
            <div id="chart-container" className="w-full" style={{ backgroundColor: 'var(--color-surface)' }}>
              <TimeSeriesChart
                data={chartData}
                seriesKeys={seriesKeys}
                seriesLabels={seriesLabels}
                chartType={chartType}
                height={400}
                unitLabel={seriesUnit}
                frequency={primarySeries?.FREQUENCY}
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

          {/* Data Table */}
          <div
            className="rounded-lg overflow-hidden"
            style={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div className="px-4 md:px-6 py-3" style={{ borderBottom: '1px solid var(--color-border)' }}>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>
                {lang === 'EN' ? 'Data Table' : 'データテーブル'}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ backgroundColor: 'var(--color-bg)' }}>
                    <th
                      className="px-4 py-3 text-left font-semibold whitespace-nowrap"
                      style={{ color: 'var(--color-text-secondary)', borderBottom: '2px solid var(--color-border)' }}
                    >
                      {lang === 'EN' ? 'Date' : '日付'}
                    </th>
                    <th
                      className="px-4 py-3 text-right font-semibold whitespace-nowrap"
                      style={{ color: 'var(--color-text-secondary)', borderBottom: '2px solid var(--color-border)' }}
                    >
                      {lang === 'EN' ? 'Value' : '値'}
                    </th>
                    <th
                      className="px-4 py-3 text-right font-semibold whitespace-nowrap"
                      style={{ color: 'var(--color-text-secondary)', borderBottom: '2px solid var(--color-border)' }}
                    >
                      {lang === 'EN' ? 'Period Change' : '前期比'}
                    </th>
                    <th
                      className="px-4 py-3 text-right font-semibold whitespace-nowrap"
                      style={{ color: 'var(--color-text-secondary)', borderBottom: '2px solid var(--color-border)' }}
                    >
                      {lang === 'EN' ? 'Change Rate (%)' : '変化率 (%)'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tableData.map((row, idx) => (
                    <tr
                      key={row.date}
                      style={{
                        backgroundColor: idx % 2 === 0 ? 'var(--color-surface)' : 'var(--color-bg)',
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap font-mono text-sm" style={{ color: 'var(--color-text)' }}>
                        {row.formattedDate}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums" style={{ color: 'var(--color-text)' }}>
                        {row.value != null ? row.value.toLocaleString() : 'n/a'}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums" style={{ color: 'var(--color-text-secondary)' }}>
                        {row.periodChange != null ? row.periodChange.toLocaleString(undefined, { maximumFractionDigits: 4 }) : 'n/a'}
                      </td>
                      <td
                        className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums"
                        style={{
                          color:
                            row.changeRate != null
                              ? row.changeRate > 0
                                ? '#16a34a'
                                : row.changeRate < 0
                                  ? '#dc2626'
                                  : 'var(--color-text-secondary)'
                              : 'var(--color-text-secondary)',
                        }}
                      >
                        {row.changeRate != null
                          ? `${row.changeRate >= 0 ? '+' : ''}${row.changeRate.toFixed(2)}%`
                          : 'n/a'}
                      </td>
                    </tr>
                  ))}
                  {tableData.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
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
    </div>
  );
}
