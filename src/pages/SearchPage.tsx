import { useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useSearchStore } from '../lib/store/searchStore';
import { useDataStore } from '../lib/store/dataStore';
import { useUIStore } from '../lib/store/uiStore';
import DBSelector from '../components/search/DBSelector';
import FrequencySelect from '../components/search/FrequencySelect';
import PeriodPicker from '../components/search/PeriodPicker';
import SeriesFilter from '../components/search/SeriesFilter';
import { Spinner, ErrorMessage, EmptyState, LoadingOverlay } from '../components/ui';
import type { BojMetadataEntry, FrequencyCode } from '../types';

const FREQUENCY_KEYWORDS: Record<FrequencyCode, string[]> = {
  CY: ['CALENDAR YEAR', 'YEARLY', 'ANNUAL'],
  FY: ['FISCAL YEAR'],
  CH: ['CALENDAR HALF', 'SEMIANNUAL', 'SEMI-ANNUAL', 'HALF YEAR'],
  FH: ['FISCAL HALF'],
  Q: ['QUARTERLY', 'QUARTER'],
  M: ['MONTHLY', 'MONTH'],
  W: ['WEEKLY', 'WEEK'],
  D: ['DAILY', 'DAY'],
};

function matchesSelectedFrequency(entry: BojMetadataEntry, frequency: FrequencyCode | null): boolean {
  if (!frequency) return true;
  const raw = (entry.FREQUENCY ?? '').toUpperCase();
  if (!raw) return false;
  if (raw === frequency) return true;
  return FREQUENCY_KEYWORDS[frequency].some((keyword) => raw.includes(keyword));
}

export default function SearchPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { lang } = useUIStore();
  const { selectedDB, selectedCodes, frequency, clearSelection } = useSearchStore();
  const { metadataEntries, isLoading, error, fetchMeta, clearData } = useDataStore();
  const quickQuery = searchParams.get('q')?.trim() ?? '';

  const incomingFrom =
    typeof (location.state as { from?: unknown } | null)?.from === 'string'
      ? ((location.state as { from?: string }).from ?? undefined)
      : undefined;

  const nextFrom = incomingFrom ?? '/search';

  const entriesForDisplay = useMemo(
    () => metadataEntries.filter((entry) => matchesSelectedFrequency(entry, frequency)),
    [metadataEntries, frequency],
  );

  const handleSearch = async () => {
    if (!selectedDB) return;
    clearData();
    await fetchMeta(selectedDB);
  };

  const handleReset = () => {
    clearSelection();
    clearData();
  };

  const handleViewGraph = () => {
    if (selectedCodes.length === 0) return;
    navigate('/view', { state: { from: nextFrom } });
  };

  const handleCompare = () => {
    if (selectedCodes.length < 2) return;
    navigate('/compare', { state: { from: nextFrom } });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page heading */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            {lang === 'JP' ? 'データ検索' : 'Data Search'}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">
            {lang === 'JP'
              ? 'データベースを選択し、系列を検索します'
              : 'Select a database and search for time series'}
          </p>
          {quickQuery && (
            <p className="text-xs text-[var(--color-primary)] mt-1">
              {lang === 'JP'
                ? `ホーム検索キーワードを適用中: "${quickQuery}"`
                : `Applying quick keyword from home: "${quickQuery}"`}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg)] transition-colors cursor-pointer"
        >
          {lang === 'JP' ? 'リセット' : 'Reset'}
        </button>
      </div>

      {/* Main layout: left panel + right panel */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* ===== LEFT PANEL: Search controls ===== */}
        <div className="w-full lg:w-80 shrink-0 flex flex-col gap-5">
          {/* DB selector */}
          <DBSelector lang={lang} />

          {/* Frequency */}
          <FrequencySelect lang={lang} />

          {/* Period */}
          <PeriodPicker lang={lang} />

          {/* Search button */}
          <button
            type="button"
            onClick={handleSearch}
            disabled={!selectedDB || isLoading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-light)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isLoading ? (
              <>
                <Spinner size="sm" className="border-white/40 border-t-white" />
                {lang === 'JP' ? '検索中...' : 'Searching...'}
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607Z" />
                </svg>
                {lang === 'JP' ? 'メタデータを検索' : 'Search Metadata'}
              </>
            )}
          </button>
        </div>

        {/* ===== RIGHT PANEL: Results ===== */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Error state */}
          {error && (
            <ErrorMessage
              title={lang === 'JP' ? 'エラー' : 'Error'}
              message={error}
              onRetry={handleSearch}
              retryLabel={lang === 'JP' ? '再試行' : 'Retry'}
            />
          )}

          {/* Loading overlay for the results area */}
          {isLoading && metadataEntries.length === 0 && (
            <div className="relative min-h-[300px]">
              <LoadingOverlay
                message={
                  lang === 'JP' ? 'メタデータを取得中...' : 'Fetching metadata...'
                }
              />
            </div>
          )}

          {/* Empty initial state */}
          {!isLoading && !error && metadataEntries.length === 0 && (
            <EmptyState
              title={
                lang === 'JP'
                  ? 'データベースを選択して検索'
                  : 'Select a database and search'
              }
              description={
                lang === 'JP'
                  ? '左パネルからデータベースを選択し、「メタデータを検索」ボタンをクリックしてください'
                  : 'Choose a database from the left panel and click "Search Metadata"'
              }
            />
          )}

          {/* Series filter + list (when metadata loaded) */}
          {metadataEntries.length > 0 && (
            <>
              {frequency && (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {lang === 'JP'
                    ? `頻度フィルタ適用中 (${frequency}): ${entriesForDisplay.length} / ${metadataEntries.length} 件`
                    : `Frequency filter (${frequency}) applied: ${entriesForDisplay.length} of ${metadataEntries.length} series`}
                </p>
              )}
              <SeriesFilter entries={entriesForDisplay} lang={lang} initialFilter={quickQuery} />

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={handleViewGraph}
                  disabled={selectedCodes.length === 0}
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-light)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125Z" />
                  </svg>
                  {lang === 'JP' ? 'グラフ表示' : 'View Graph'}
                </button>

                <button
                  type="button"
                  onClick={handleCompare}
                  disabled={selectedCodes.length < 2}
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg border-2 border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
                  </svg>
                  {lang === 'JP' ? '比較' : 'Compare'}
                </button>

                {selectedCodes.length > 0 && (
                  <span className="text-xs text-[var(--color-text-secondary)] ml-auto">
                    {selectedCodes.length}{' '}
                    {lang === 'JP' ? '系列を選択中' : 'series selected'}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
