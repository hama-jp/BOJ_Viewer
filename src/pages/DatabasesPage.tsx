import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { DB_LIST, DB_CATEGORIES } from '../lib/api/constants';
import { useSearchStore } from '../lib/store/searchStore';
import { useDataStore } from '../lib/store/dataStore';
import { useSeriesLibraryStore } from '../lib/store/seriesLibraryStore';
import { useUIStore } from '../lib/store/uiStore';
import type { BojMetadataEntry } from '../types';

/* ------------------------------------------------------------------ */
/*  Category Tree (Left Panel)                                        */
/* ------------------------------------------------------------------ */

interface CategoryTreeProps {
  expandedCategories: Set<string>;
  selectedDB: string | null;
  onToggleCategory: (cat: string) => void;
  onSelectDB: (code: string) => void;
  lang: 'JP' | 'EN';
}

function CategoryTree({
  expandedCategories,
  selectedDB,
  onToggleCategory,
  onSelectDB,
  lang,
}: CategoryTreeProps) {
  const dbsByCategory = useMemo(() => {
    const map = new Map<string, typeof DB_LIST>();
    for (const cat of DB_CATEGORIES) {
      map.set(
        cat,
        DB_LIST.filter((db) => db.category === cat),
      );
    }
    return map;
  }, []);

  return (
    <nav className="space-y-1" aria-label="Database categories">
      {DB_CATEGORIES.map((cat) => {
        const expanded = expandedCategories.has(cat);
        const dbs = dbsByCategory.get(cat) ?? [];

        return (
          <div key={cat}>
            {/* Category header */}
            <button
              onClick={() => onToggleCategory(cat)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold
                         text-[var(--color-text)] hover:bg-[var(--color-border)]/40 transition-colors"
              aria-expanded={expanded}
            >
              <svg
                className={`w-4 h-4 shrink-0 transition-transform ${expanded ? 'rotate-90' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              <span className="truncate">{cat}</span>
              <span className="ml-auto text-xs text-[var(--color-text-secondary)]">{dbs.length}</span>
            </button>

            {/* Expanded DB list */}
            {expanded && (
              <div className="ml-6 mt-0.5 mb-1 space-y-0.5">
                {dbs.map((db) => {
                  const isSelected = selectedDB === db.code;
                  return (
                    <button
                      key={db.code}
                      onClick={() => onSelectDB(db.code)}
                      className={`w-full text-left px-3 py-1.5 rounded text-sm transition-colors truncate ${
                        isSelected
                          ? 'bg-[var(--color-primary)] text-white font-medium'
                          : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]/40 hover:text-[var(--color-text)]'
                      }`}
                    >
                      <span className="font-mono text-xs mr-2 opacity-70">{db.code}</span>
                      {lang === 'JP' ? db.name_j : db.name_e}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/*  Metadata Browser (Right Panel)                                    */
/* ------------------------------------------------------------------ */

interface MetadataBrowserProps {
  selectedDB: string | null;
  metadataEntries: BojMetadataEntry[];
  isLoading: boolean;
  error: string | null;
  checkedCodes: Set<string>;
  favoriteKeys: Set<string>;
  favoriteRankByKey: Map<string, number>;
  onToggleCode: (code: string) => void;
  onToggleFavorite: (entry: BojMetadataEntry) => void;
  onViewSelected: () => void;
  lang: 'JP' | 'EN';
}

function MetadataBrowser({
  selectedDB,
  metadataEntries,
  isLoading,
  error,
  checkedCodes,
  favoriteKeys,
  favoriteRankByKey,
  onToggleCode,
  onToggleFavorite,
  onViewSelected,
  lang,
}: MetadataBrowserProps) {
  const [filter, setFilter] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const dbInfo = useMemo(
    () => DB_LIST.find((d) => d.code === selectedDB),
    [selectedDB],
  );

  const favoritesInEntriesCount = useMemo(() => {
    if (!selectedDB) return 0;
    let count = 0;
    for (const entry of metadataEntries) {
      if (favoriteKeys.has(`${selectedDB}:${entry.SERIES_CODE}`)) {
        count++;
      }
    }
    return count;
  }, [metadataEntries, selectedDB, favoriteKeys]);

  const filteredEntries = useMemo(() => {
    const lc = filter.trim().toLowerCase();
    const rows = metadataEntries
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => {
        if (showFavoritesOnly) {
          if (!selectedDB) return false;
          if (!favoriteKeys.has(`${selectedDB}:${entry.SERIES_CODE}`)) return false;
        }

        if (!lc) return true;

        const name =
          lang === 'JP'
            ? entry.NAME_OF_TIME_SERIES_J ?? ''
            : entry.NAME_OF_TIME_SERIES_E ?? '';
        return (
          name.toLowerCase().includes(lc) ||
          entry.SERIES_CODE.toLowerCase().includes(lc)
        );
      });

    rows.sort((a, b) => {
      if (!selectedDB) return a.index - b.index;

      const keyA = `${selectedDB}:${a.entry.SERIES_CODE}`;
      const keyB = `${selectedDB}:${b.entry.SERIES_CODE}`;
      const favA = favoriteKeys.has(keyA);
      const favB = favoriteKeys.has(keyB);

      if (favA !== favB) return favA ? -1 : 1;
      if (favA && favB) {
        const rankA = favoriteRankByKey.get(keyA) ?? Number.MAX_SAFE_INTEGER;
        const rankB = favoriteRankByKey.get(keyB) ?? Number.MAX_SAFE_INTEGER;
        if (rankA !== rankB) return rankA - rankB;
      }

      return a.index - b.index;
    });

    return rows.map((row) => row.entry);
  }, [metadataEntries, filter, lang, showFavoritesOnly, selectedDB, favoriteKeys, favoriteRankByKey]);

  const allFilteredSelected = useMemo(
    () => filteredEntries.length > 0 && filteredEntries.every((e) => checkedCodes.has(e.SERIES_CODE)),
    [filteredEntries, checkedCodes],
  );

  const visibleFavoriteCodes = useMemo(() => {
    if (!selectedDB) return [] as string[];
    return filteredEntries
      .filter((entry) => favoriteKeys.has(`${selectedDB}:${entry.SERIES_CODE}`))
      .map((entry) => entry.SERIES_CODE);
  }, [filteredEntries, selectedDB, favoriteKeys]);
  const visibleFavoriteEntries = useMemo(() => {
    if (!selectedDB) return [] as BojMetadataEntry[];
    return filteredEntries.filter((entry) => favoriteKeys.has(`${selectedDB}:${entry.SERIES_CODE}`));
  }, [filteredEntries, selectedDB, favoriteKeys]);

  /* Empty state: no DB selected */
  if (!selectedDB) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-[var(--color-text-secondary)]">
        <svg className="w-16 h-16 mb-4 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.58 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.58 4 8 4s8-1.79 8-4M4 7c0-2.21 3.58-4 8-4s8 1.79 8 4m0 5c0 2.21-3.58 4-8 4s-8-1.79-8-4" />
        </svg>
        <p className="text-lg font-medium">
          {lang === 'JP' ? 'データベースを選択してください' : 'Select a database'}
        </p>
        <p className="text-sm mt-1">
          {lang === 'JP'
            ? '左のカテゴリから統計データベースを選択します'
            : 'Choose a statistical database from the categories on the left'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* DB Header */}
      <div className="border-b border-[var(--color-border)] pb-4 mb-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--color-primary)] text-white">
            {selectedDB}
          </span>
        </div>
        <h2 className="text-xl font-bold text-[var(--color-text)]">
          {dbInfo ? (lang === 'JP' ? dbInfo.name_j : dbInfo.name_e) : selectedDB}
        </h2>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-[var(--color-border)] border-t-[var(--color-primary)] rounded-full animate-spin" />
            <p className="text-sm text-[var(--color-text-secondary)]">
              {lang === 'JP' ? 'メタデータを読み込み中...' : 'Loading metadata...'}
            </p>
          </div>
        </div>
      )}

      {/* Error */}
      {error && !isLoading && (
        <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-4">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-red-800 dark:text-red-300">
                {lang === 'JP' ? 'エラーが発生しました' : 'An error occurred'}
              </p>
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Metadata list */}
      {!isLoading && !error && metadataEntries.length > 0 && (
        <>
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-3">
            {/* Search filter */}
            <div className="relative flex-1">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={lang === 'JP' ? '系列名で絞り込み...' : 'Filter series by name...'}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-[var(--color-border)]
                           bg-[var(--color-surface)] text-[var(--color-text)]
                           placeholder:text-[var(--color-text-secondary)]
                           focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40"
              />
            </div>

            {/* Select all / View selected */}
            <div className="flex items-center gap-2 shrink-0">
              <label className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={() => {
                    for (const entry of filteredEntries) {
                      const isChecked = checkedCodes.has(entry.SERIES_CODE);
                      if (allFilteredSelected && isChecked) {
                        onToggleCode(entry.SERIES_CODE);
                      } else if (!allFilteredSelected && !isChecked) {
                        onToggleCode(entry.SERIES_CODE);
                      }
                    }
                  }}
                  className="rounded"
                />
                {lang === 'JP' ? '全選択' : 'Select all'}
              </label>
              <button
                type="button"
                onClick={() => {
                  for (const code of visibleFavoriteCodes) {
                    if (!checkedCodes.has(code)) {
                      onToggleCode(code);
                    }
                  }
                }}
                disabled={visibleFavoriteCodes.length === 0}
                className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer disabled:no-underline disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {lang === 'JP'
                  ? `表示中のお気に入りを選択 (${visibleFavoriteCodes.length})`
                  : `Select visible favorites (${visibleFavoriteCodes.length})`}
              </button>
              <button
                type="button"
                onClick={() => setShowFavoritesOnly((prev) => !prev)}
                className="text-xs font-medium text-[var(--color-text-secondary)] hover:underline cursor-pointer"
              >
                {showFavoritesOnly
                  ? (lang === 'JP' ? '全系列を表示' : 'Show all')
                  : (lang === 'JP' ? `お気に入りのみ (${favoritesInEntriesCount})` : `Favorites only (${favoritesInEntriesCount})`)}
              </button>
              <button
                type="button"
                onClick={() => {
                  for (const entry of visibleFavoriteEntries) {
                    onToggleFavorite(entry);
                  }
                }}
                disabled={visibleFavoriteEntries.length === 0}
                className="text-xs font-medium text-[var(--color-accent)] hover:underline cursor-pointer disabled:no-underline disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {lang === 'JP'
                  ? `表示中のお気に入りを解除 (${visibleFavoriteEntries.length})`
                  : `Unfavorite visible (${visibleFavoriteEntries.length})`}
              </button>

              <button
                onClick={onViewSelected}
                disabled={checkedCodes.size === 0}
                className="px-4 py-2 text-sm font-medium rounded-md
                           bg-[var(--color-primary)] text-white
                           hover:opacity-90 transition-opacity
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {lang === 'JP'
                  ? `選択を表示 (${checkedCodes.size})`
                  : `View Selected (${checkedCodes.size})`}
              </button>
            </div>
          </div>

          {/* Results count */}
          <p className="text-xs text-[var(--color-text-secondary)] mb-2">
            {lang === 'JP'
              ? `${filteredEntries.length} / ${metadataEntries.length} 件`
              : `${filteredEntries.length} of ${metadataEntries.length} series`}
          </p>
          <p className="text-[11px] text-[var(--color-text-secondary)] mb-2">
            {lang === 'JP'
              ? '☆でお気に入り登録、★で解除できます。'
              : 'Use ☆ to add favorites and ★ to remove.'}
          </p>

          {/* Series table */}
          <div className="flex-1 overflow-auto border border-[var(--color-border)] rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-border)]/30 sticky top-0">
                <tr>
                  <th className="w-10 px-3 py-2" />
                  <th className="w-10 px-3 py-2" />
                  <th className="text-left px-3 py-2 font-semibold text-[var(--color-text)]">
                    {lang === 'JP' ? '系列コード' : 'Series Code'}
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-[var(--color-text)]">
                    {lang === 'JP' ? '系列名' : 'Series Name'}
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-[var(--color-text)] hidden md:table-cell">
                    {lang === 'JP' ? '単位' : 'Unit'}
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-[var(--color-text)] hidden lg:table-cell">
                    {lang === 'JP' ? '頻度' : 'Freq'}
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-[var(--color-text)] hidden lg:table-cell">
                    {lang === 'JP' ? '最終更新' : 'Last Update'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filteredEntries.map((entry) => {
                  const checked = checkedCodes.has(entry.SERIES_CODE);
                  const name =
                    lang === 'JP'
                      ? entry.NAME_OF_TIME_SERIES_J ?? entry.NAME_OF_TIME_SERIES_E ?? ''
                      : entry.NAME_OF_TIME_SERIES_E ?? entry.NAME_OF_TIME_SERIES_J ?? '';
                  const unit =
                    lang === 'JP'
                      ? entry.UNIT_J ?? entry.UNIT_E ?? ''
                      : entry.UNIT_E ?? entry.UNIT_J ?? '';
                  const favoriteKey = `${selectedDB}:${entry.SERIES_CODE}`;
                  const isFavorite = favoriteKeys.has(favoriteKey);

                  return (
                    <tr
                      key={entry.SERIES_CODE}
                      onClick={() => onToggleCode(entry.SERIES_CODE)}
                      className={`cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[var(--color-primary)]/5'
                          : 'hover:bg-[var(--color-border)]/20'
                      }`}
                    >
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(entry);
                          }}
                          className="text-base leading-none px-1 py-0.5 rounded hover:bg-[var(--color-border)]/40 transition-colors"
                          aria-label={
                            lang === 'JP'
                              ? (isFavorite ? 'お気に入り解除' : 'お気に入り追加')
                              : (isFavorite ? 'Remove favorite' : 'Add favorite')
                          }
                          title={
                            lang === 'JP'
                              ? (isFavorite ? 'お気に入り解除' : 'お気に入り追加')
                              : (isFavorite ? 'Remove favorite' : 'Add favorite')
                          }
                        >
                          {isFavorite ? '★' : '☆'}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleCode(entry.SERIES_CODE)}
                          onClick={(e) => e.stopPropagation()}
                          className="rounded"
                        />
                      </td>
                      <td className="px-3 py-2 font-mono text-xs whitespace-nowrap text-[var(--color-primary)]">
                        {entry.SERIES_CODE}
                      </td>
                      <td className="px-3 py-2 text-[var(--color-text)]">
                        <span className="line-clamp-2">{name}</span>
                      </td>
                      <td className="px-3 py-2 text-[var(--color-text-secondary)] hidden md:table-cell whitespace-nowrap">
                        {unit}
                      </td>
                      <td className="px-3 py-2 text-[var(--color-text-secondary)] hidden lg:table-cell whitespace-nowrap">
                        {entry.FREQUENCY}
                      </td>
                      <td className="px-3 py-2 text-[var(--color-text-secondary)] hidden lg:table-cell whitespace-nowrap">
                        {entry.LAST_UPDATE}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredEntries.length === 0 && (
              <div className="py-12 text-center text-sm text-[var(--color-text-secondary)]">
                {lang === 'JP' ? '一致する系列がありません' : 'No matching series found'}
              </div>
            )}
          </div>
        </>
      )}

      {/* Empty metadata (loaded but 0 results) */}
      {!isLoading && !error && metadataEntries.length === 0 && selectedDB && (
        <div className="py-12 text-center text-sm text-[var(--color-text-secondary)]">
          {lang === 'JP' ? 'メタデータが見つかりませんでした' : 'No metadata found for this database'}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                         */
/* ------------------------------------------------------------------ */

export default function DatabasesPage() {
  const navigate = useNavigate();
  const { lang } = useUIStore();
  const { metadataEntries, isLoading, error, fetchMeta, clearData } = useDataStore();
  const { setSelectedDB: setStoreDB, toggleCode: storeToggleCode, clearSelection } = useSearchStore();
  const favorites = useSeriesLibraryStore((state) => state.favorites);
  const toggleFavorite = useSeriesLibraryStore((state) => state.toggleFavorite);

  const [selectedDB, setSelectedDB] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [checkedCodes, setCheckedCodes] = useState<Set<string>>(new Set());

  const favoriteKeys = useMemo(
    () => new Set(favorites.map((item) => `${item.db}:${item.code}`)),
    [favorites],
  );
  const favoriteRankByKey = useMemo(() => {
    const map = new Map<string, number>();
    favorites.forEach((item, index) => {
      map.set(`${item.db}:${item.code}`, index);
    });
    return map;
  }, [favorites]);

  const handleToggleCategory = useCallback((cat: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  }, []);

  const handleSelectDB = useCallback(
    (code: string) => {
      setSelectedDB(code);
      setCheckedCodes(new Set());
      clearData();
      fetchMeta(code);
    },
    [fetchMeta, clearData],
  );

  const handleToggleCode = useCallback((code: string) => {
    setCheckedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  }, []);

  const handleViewSelected = useCallback(() => {
    if (!selectedDB || checkedCodes.size === 0) return;

    clearSelection();
    setStoreDB(selectedDB);
    for (const code of checkedCodes) {
      storeToggleCode(code);
    }
    navigate('/view', { state: { from: '/databases' } });
  }, [selectedDB, checkedCodes, clearSelection, setStoreDB, storeToggleCode, navigate]);

  const handleToggleFavorite = useCallback(
    (entry: BojMetadataEntry) => {
      if (!selectedDB) return;
      toggleFavorite({
        db: selectedDB,
        code: entry.SERIES_CODE,
        name_j: entry.NAME_OF_TIME_SERIES_J,
        name_e: entry.NAME_OF_TIME_SERIES_E,
      });
    },
    [selectedDB, toggleFavorite],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          {lang === 'JP' ? 'データベース一覧' : 'Database Browser'}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          {lang === 'JP'
            ? '日本銀行の統計データベースをカテゴリ別に閲覧できます'
            : 'Browse Bank of Japan statistical databases by category'}
        </p>
      </div>

      {/* Two-panel layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Panel: Category Tree */}
        <div
          className="w-full lg:w-80 shrink-0 bg-[var(--color-surface)] border border-[var(--color-border)]
                     rounded-lg p-4 lg:max-h-[calc(100vh-12rem)] lg:overflow-y-auto"
        >
          <h2 className="text-sm font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider mb-3">
            {lang === 'JP' ? 'カテゴリ' : 'Categories'}
          </h2>
          <CategoryTree
            expandedCategories={expandedCategories}
            selectedDB={selectedDB}
            onToggleCategory={handleToggleCategory}
            onSelectDB={handleSelectDB}
            lang={lang}
          />
        </div>

        {/* Right Panel: Metadata Browser */}
        <div
          className="flex-1 bg-[var(--color-surface)] border border-[var(--color-border)]
                     rounded-lg p-4 lg:p-6 min-h-[400px] lg:max-h-[calc(100vh-12rem)] flex flex-col overflow-hidden"
        >
          <MetadataBrowser
            selectedDB={selectedDB}
            metadataEntries={metadataEntries}
            isLoading={isLoading}
            error={error}
            checkedCodes={checkedCodes}
            favoriteKeys={favoriteKeys}
            favoriteRankByKey={favoriteRankByKey}
            onToggleCode={handleToggleCode}
            onToggleFavorite={handleToggleFavorite}
            onViewSelected={handleViewSelected}
            lang={lang}
          />
        </div>
      </div>
    </div>
  );
}
