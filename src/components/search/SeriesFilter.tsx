import { useEffect, useState, useMemo } from 'react';
import { useSearchStore } from '../../lib/store/searchStore';
import { useSeriesLibraryStore } from '../../lib/store/seriesLibraryStore';
import type { BojMetadataEntry, Lang } from '../../types';
import { Badge } from '../ui';

interface SeriesFilterProps {
  entries: BojMetadataEntry[];
  lang: Lang;
  initialFilter?: string;
}

export default function SeriesFilter({ entries, lang, initialFilter = '' }: SeriesFilterProps) {
  const { selectedDB, selectedCodes, toggleCode } = useSearchStore();
  const favorites = useSeriesLibraryStore((state) => state.favorites);
  const toggleFavorite = useSeriesLibraryStore((state) => state.toggleFavorite);
  const [filterText, setFilterText] = useState(initialFilter);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  useEffect(() => {
    setFilterText(initialFilter);
  }, [initialFilter]);

  const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes]);
  const favoriteKeySet = useMemo(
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
  const favoritesInEntriesCount = useMemo(() => {
    if (!selectedDB) return 0;
    let count = 0;
    for (const entry of entries) {
      if (favoriteKeySet.has(`${selectedDB}:${entry.SERIES_CODE}`)) {
        count++;
      }
    }
    return count;
  }, [entries, selectedDB, favoriteKeySet]);

  const filtered = useMemo(() => {
    const lower = filterText.trim().toLowerCase();
    const rows = entries
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => {
        if (showFavoritesOnly) {
          if (!selectedDB) return false;
          const favoriteKey = `${selectedDB}:${entry.SERIES_CODE}`;
          if (!favoriteKeySet.has(favoriteKey)) return false;
        }

        if (!lower) return true;

        const name =
          lang === 'JP'
            ? (entry.NAME_OF_TIME_SERIES_J ?? '')
            : (entry.NAME_OF_TIME_SERIES_E ?? '');
        return (
          entry.SERIES_CODE.toLowerCase().includes(lower) ||
          name.toLowerCase().includes(lower)
        );
      });

    rows.sort((a, b) => {
      if (!selectedDB) return a.index - b.index;

      const keyA = `${selectedDB}:${a.entry.SERIES_CODE}`;
      const keyB = `${selectedDB}:${b.entry.SERIES_CODE}`;
      const favA = favoriteKeySet.has(keyA);
      const favB = favoriteKeySet.has(keyB);

      if (favA !== favB) return favA ? -1 : 1;
      if (favA && favB) {
        const rankA = favoriteRankByKey.get(keyA) ?? Number.MAX_SAFE_INTEGER;
        const rankB = favoriteRankByKey.get(keyB) ?? Number.MAX_SAFE_INTEGER;
        if (rankA !== rankB) return rankA - rankB;
      }
      return a.index - b.index;
    });

    return rows.map((row) => row.entry);
  }, [entries, filterText, lang, showFavoritesOnly, selectedDB, favoriteKeySet, favoriteRankByKey]);

  const handleSelectAll = () => {
    const codes = filtered.map((e) => e.SERIES_CODE);
    for (const code of codes) {
      if (!selectedSet.has(code)) {
        toggleCode(code);
      }
    }
  };

  const visibleFavoriteEntries = useMemo(() => {
    if (!selectedDB) return [] as BojMetadataEntry[];
    return filtered.filter((entry) => favoriteKeySet.has(`${selectedDB}:${entry.SERIES_CODE}`));
  }, [filtered, selectedDB, favoriteKeySet]);
  const visibleFavoriteCodes = useMemo(
    () => visibleFavoriteEntries.map((entry) => entry.SERIES_CODE),
    [visibleFavoriteEntries],
  );

  const handleSelectVisibleFavorites = () => {
    for (const code of visibleFavoriteCodes) {
      if (!selectedSet.has(code)) {
        toggleCode(code);
      }
    }
  };
  const handleUnfavoriteVisible = () => {
    if (!selectedDB) return;
    for (const entry of visibleFavoriteEntries) {
      toggleFavorite({
        db: selectedDB,
        code: entry.SERIES_CODE,
        name_j: entry.NAME_OF_TIME_SERIES_J,
        name_e: entry.NAME_OF_TIME_SERIES_E,
      });
    }
  };

  const handleClearAll = () => {
    for (const code of selectedCodes) {
      toggleCode(code);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Header with count */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
          {lang === 'JP' ? '系列を選択' : 'Select Series'}
        </label>
        <Badge variant="primary">
          {selectedCodes.length} {lang === 'JP' ? '件選択中' : 'selected'}
        </Badge>
      </div>

      {/* Filter input */}
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-secondary)]"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607Z"
          />
        </svg>
        <input
          type="text"
          placeholder={
            lang === 'JP'
              ? '系列コードまたは名前で絞り込み...'
              : 'Filter by code or name...'
          }
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-[var(--color-primary)] transition-colors"
        />
      </div>

      {/* Select all / Clear all */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleSelectAll}
          className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
        >
          {lang === 'JP' ? '表示分を全選択' : 'Select all visible'}
        </button>
        <span className="text-[var(--color-border)]">|</span>
        <button
          type="button"
          onClick={handleClearAll}
          className="text-xs font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
        >
          {lang === 'JP' ? '全解除' : 'Clear all'}
        </button>
        <span className="text-[var(--color-border)]">|</span>
        <button
          type="button"
          onClick={handleSelectVisibleFavorites}
          disabled={visibleFavoriteCodes.length === 0}
          className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer disabled:no-underline disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {lang === 'JP'
            ? `表示中のお気に入りを選択 (${visibleFavoriteCodes.length})`
            : `Select visible favorites (${visibleFavoriteCodes.length})`}
        </button>
        <span className="text-[var(--color-border)]">|</span>
        <button
          type="button"
          onClick={handleUnfavoriteVisible}
          disabled={visibleFavoriteEntries.length === 0}
          className="text-xs font-medium text-[var(--color-accent)] hover:underline cursor-pointer disabled:no-underline disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {lang === 'JP'
            ? `表示中のお気に入りを解除 (${visibleFavoriteEntries.length})`
            : `Unfavorite visible (${visibleFavoriteEntries.length})`}
        </button>
        <span className="text-[var(--color-border)]">|</span>
        <button
          type="button"
          onClick={() => setShowFavoritesOnly((prev) => !prev)}
          className="text-xs font-medium text-[var(--color-text-secondary)] hover:underline cursor-pointer"
        >
          {showFavoritesOnly
            ? (lang === 'JP' ? '全系列を表示' : 'Show all')
            : (lang === 'JP' ? `お気に入りのみ (${favoritesInEntriesCount})` : `Favorites only (${favoritesInEntriesCount})`)}
        </button>
        <span className="ml-auto text-xs text-[var(--color-text-secondary)]">
          {filtered.length} / {entries.length}
        </span>
      </div>
      <p className="text-[11px] text-[var(--color-text-secondary)]">
        {lang === 'JP'
          ? '☆でお気に入り登録、★で解除できます。'
          : 'Use ☆ to add favorites and ★ to remove.'}
      </p>

      {/* Series list */}
      <div className="border border-[var(--color-border)] rounded-lg overflow-hidden max-h-[400px] overflow-y-auto bg-[var(--color-surface)]">
        {filtered.length === 0 ? (
          <p className="p-4 text-sm text-center text-[var(--color-text-secondary)]">
            {lang === 'JP' ? '該当する系列がありません' : 'No matching series found'}
          </p>
        ) : (
          filtered.map((entry) => {
            const isSelected = selectedSet.has(entry.SERIES_CODE);
            const name =
              lang === 'JP'
                ? (entry.NAME_OF_TIME_SERIES_J ?? entry.SERIES_CODE)
                : (entry.NAME_OF_TIME_SERIES_E ?? entry.SERIES_CODE);
            const unit =
              lang === 'JP' ? (entry.UNIT_J ?? '') : (entry.UNIT_E ?? '');

            const favoriteKey = selectedDB ? `${selectedDB}:${entry.SERIES_CODE}` : '';
            const isFavorite = favoriteKey !== '' && favoriteKeySet.has(favoriteKey);

            return (
              <div
                key={entry.SERIES_CODE}
                onClick={() => toggleCode(entry.SERIES_CODE)}
                className={`flex items-start gap-3 px-3 py-2.5 border-b border-[var(--color-border)]/50 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[var(--color-primary)]/5'
                    : 'hover:bg-[var(--color-bg)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleCode(entry.SERIES_CODE)}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-0.5 shrink-0 accent-[var(--color-primary)]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-[var(--color-primary)] font-semibold">
                      {entry.SERIES_CODE}
                    </span>
                    {unit && <Badge variant="muted">{unit}</Badge>}
                    <Badge variant="default">{entry.FREQUENCY}</Badge>
                  </div>
                  <p className="text-sm text-[var(--color-text)] mt-0.5 leading-snug truncate">
                    {name}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    {lang === 'JP' ? '最終更新: ' : 'Updated: '}
                    {entry.LAST_UPDATE}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!selectedDB) return;
                    toggleFavorite({
                      db: selectedDB,
                      code: entry.SERIES_CODE,
                      name_j: entry.NAME_OF_TIME_SERIES_J,
                      name_e: entry.NAME_OF_TIME_SERIES_E,
                    });
                  }}
                  disabled={!selectedDB}
                  className="shrink-0 text-base leading-none px-1 py-0.5 rounded hover:bg-[var(--color-border)]/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
