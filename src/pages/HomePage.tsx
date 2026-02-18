import { useState, useEffect, useCallback } from 'react';
import type { DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { DB_CATEGORIES } from '../lib/api/constants';
import { fetchDataByCode } from '../lib/api/client';
import { useUIStore } from '../lib/store/uiStore';
import { useSearchStore } from '../lib/store/searchStore';
import { useSeriesLibraryStore } from '../lib/store/seriesLibraryStore';
import MiniChart from '../components/charts/MiniChart';
import type { PeriodPreset, SavedSeries } from '../types';

const HOME_PERIODS: PeriodPreset[] = ['1Y', '3Y', '5Y', '10Y', 'ALL'];
const HOME_FETCH_BATCH_SIZE = 2;
const HOME_FETCH_BATCH_DELAY_MS = 700;

/* ------------------------------------------------------------------ */
/*  Key Indicator Presets                                              */
/* ------------------------------------------------------------------ */

interface IndicatorPreset {
  db: string;
  code: string;
  label_j: string;
  label_e: string;
  unit: string;
  color: string;
}

const KEY_INDICATORS: IndicatorPreset[] = [
  {
    db: 'FM01',
    code: 'STRDCLUCON',
    label_j: '無担保コール O/N物レート',
    label_e: 'Uncollateralized O/N Call Rate',
    unit: '年%',
    color: '#2563eb',
  },
  {
    db: 'FM08',
    code: 'FXERD01',
    label_j: '米ドル/円 為替レート',
    label_e: 'USD/JPY Exchange Rate',
    unit: 'JPY',
    color: '#059669',
  },
  {
    db: 'PR01',
    code: 'PRCG20_2200000000',
    label_j: '企業物価指数（総平均）',
    label_e: 'Corporate Goods Price Index',
    unit: '2020=100',
    color: '#d97706',
  },
  {
    db: 'MD01',
    code: 'MABS1AN11',
    label_j: 'マネタリーベース',
    label_e: 'Monetary Base',
    unit: '億円',
    color: '#7c3aed',
  },
  {
    db: 'CO',
    code: 'TK99F1000601GCQ01000',
    label_j: '短観 大企業製造業DI',
    label_e: 'Tankan DI Large Manufacturing',
    unit: '%pt',
    color: '#dc2626',
  },
  {
    db: 'BP01',
    code: 'BPBP6JYNCB',
    label_j: '経常収支',
    label_e: 'Current Account Balance',
    unit: '億円',
    color: '#0891b2',
  },
];

/* ------------------------------------------------------------------ */
/*  Category icon lookup (SVG path data)                              */
/* ------------------------------------------------------------------ */

const CATEGORY_ICONS: Record<string, string> = {
  '金利': 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  'マーケット関連': 'M3 3v18h18M9 17V9m4 8v-4m4 4V5',
  '決済関連': 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
  '預金・マネー・貸出': 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  '金融機関バランスシート': 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
  '資金循環': 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  'その他の日本銀行関連': 'M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z',
  '短観': 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  '物価': 'M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z',
  '財政関連': 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z',
  '国際収支・BIS関連': 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  'その他': 'M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z',
};

function getSavedSeriesLabel(item: SavedSeries, lang: 'JP' | 'EN'): string {
  if (lang === 'EN') {
    return item.name_e ?? item.name_j ?? item.code;
  }
  return item.name_j ?? item.name_e ?? item.code;
}

/* ------------------------------------------------------------------ */
/*  IndicatorCard                                                      */
/* ------------------------------------------------------------------ */

interface CardData {
  chartData: { date: string; value: number | null }[];
  latestValue: string;
}

interface IndicatorCardProps {
  preset: IndicatorPreset;
  data: CardData | null;
  loading: boolean;
  errored: boolean;
  lang: 'JP' | 'EN';
  onClick: () => void;
}

function IndicatorCard({ preset, data, loading, errored, lang, onClick }: IndicatorCardProps) {
  const label = lang === 'JP' ? preset.label_j : preset.label_e;

  /* Loading skeleton */
  if (loading) {
    return (
      <div className="bg-[var(--color-surface)] rounded-lg shadow p-4 animate-pulse cursor-default">
        <div className="h-20 mb-3 bg-[var(--color-border)]/40 rounded" />
        <div className="h-4 w-3/4 bg-[var(--color-border)]/40 rounded mb-2" />
        <div className="h-6 w-1/2 bg-[var(--color-border)]/40 rounded" />
      </div>
    );
  }

  /* Error / unavailable */
  if (errored || !data) {
    return (
      <button
        onClick={onClick}
        className="bg-[var(--color-surface)] rounded-lg shadow p-4 text-left w-full
                   hover:shadow-md transition-shadow cursor-pointer"
      >
        <div className="h-20 mb-3 flex items-center justify-center rounded bg-[var(--color-border)]/20">
          <svg className="w-8 h-8 text-[var(--color-text-secondary)] opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="text-sm font-medium text-[var(--color-text)] truncate">{label}</div>
        <div className="text-xs text-[var(--color-text-secondary)] mt-1">
          {lang === 'JP' ? 'データ取得不可' : 'Data unavailable'}
        </div>
      </button>
    );
  }

  /* Loaded successfully */
  return (
    <button
      onClick={onClick}
      className="text-left w-full hover:shadow-md transition-shadow cursor-pointer rounded-lg"
    >
      <MiniChart
        data={data.chartData}
        label={label}
        latestValue={data.latestValue}
        unit={preset.unit}
        color={preset.color}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  HomePage                                                           */
/* ------------------------------------------------------------------ */

export default function HomePage() {
  const navigate = useNavigate();
  const { lang } = useUIStore();
  const { setSelectedDB, toggleCode, clearSelection } = useSearchStore();
  const recents = useSeriesLibraryStore((state) => state.recents);
  const favorites = useSeriesLibraryStore((state) => state.favorites);
  const reorderFavorite = useSeriesLibraryStore((state) => state.reorderFavorite);

  /* Search state */
  const [searchQuery, setSearchQuery] = useState('');
  const [homePeriod, setHomePeriod] = useState<PeriodPreset>('1Y');
  const [draggingFavoriteKey, setDraggingFavoriteKey] = useState<string | null>(null);
  const [dragOverFavoriteKey, setDragOverFavoriteKey] = useState<string | null>(null);

  /* Indicator data state: parallel array matching KEY_INDICATORS */
  const [cardStates, setCardStates] = useState<
    { data: CardData | null; loading: boolean; errored: boolean }[]
  >(KEY_INDICATORS.map(() => ({ data: null, loading: true, errored: false })));

  /* Fetch indicator data on mount or when period changes — sequential to respect rate limits */
  useEffect(() => {
    let cancelled = false;

    /* Compute startDate from period preset */
    let startDate: string | undefined;
    if (homePeriod !== 'ALL') {
      const now = new Date();
      const yearsBack: Record<string, number> = { '1Y': 1, '3Y': 3, '5Y': 5, '10Y': 10 };
      const back = yearsBack[homePeriod] ?? 1;
      const startYear = now.getFullYear() - back;
      const startMonth = String(now.getMonth() + 1).padStart(2, '0');
      startDate = `${startYear}${startMonth}`;
    }

    async function loadAllIndicators() {
      setCardStates(KEY_INDICATORS.map(() => ({ data: null, loading: true, errored: false })));

      const loadSingleIndicator = async (index: number) => {
        const preset = KEY_INDICATORS[index];
        try {
          const response = await fetchDataByCode({
            db: preset.db,
            code: preset.code,
            lang: 'JP',
            startDate,
          });

          if (cancelled) return;

          const series = response.RESULTSET[0];
          if (!series || series.VALUES.SURVEY_DATES.length === 0) {
            setCardStates((prev) => {
              const next = [...prev];
              next[index] = { data: null, loading: false, errored: true };
              return next;
            });
            return;
          }

          const allChartData = series.VALUES.SURVEY_DATES.map((date, j) => ({
            date: String(date),
            value: series.VALUES.VALUES[j],
          }));

          const filtered = startDate
            ? allChartData.filter((d) => d.date >= startDate)
            : allChartData;

          const maxPoints = 200;
          const trimmed = filtered.length > maxPoints
            ? filtered.slice(-maxPoints)
            : filtered;

          let latestValue = '--';
          for (let k = series.VALUES.VALUES.length - 1; k >= 0; k--) {
            if (series.VALUES.VALUES[k] != null) {
              latestValue = series.VALUES.VALUES[k]!.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              });
              break;
            }
          }

          setCardStates((prev) => {
            const next = [...prev];
            next[index] = { data: { chartData: trimmed, latestValue }, loading: false, errored: false };
            return next;
          });
        } catch {
          if (cancelled) return;
          setCardStates((prev) => {
            const next = [...prev];
            next[index] = { data: null, loading: false, errored: true };
            return next;
          });
        }
      };

      for (let offset = 0; offset < KEY_INDICATORS.length; offset += HOME_FETCH_BATCH_SIZE) {
        if (cancelled) return;
        const size = Math.min(HOME_FETCH_BATCH_SIZE, KEY_INDICATORS.length - offset);
        const jobs = Array.from({ length: size }, (_, i) => loadSingleIndicator(offset + i));
        await Promise.all(jobs);

        if (cancelled) return;
        if (offset + HOME_FETCH_BATCH_SIZE < KEY_INDICATORS.length) {
          await new Promise((r) => setTimeout(r, HOME_FETCH_BATCH_DELAY_MS));
        }
      }
    }

    loadAllIndicators();

    return () => {
      cancelled = true;
    };
  }, [homePeriod]);

  const openSeries = useCallback(
    (db: string, code: string) => {
      clearSelection();
      setSelectedDB(db);
      toggleCode(code);
      navigate('/view', { state: { from: '/' } });
    },
    [clearSelection, setSelectedDB, toggleCode, navigate],
  );

  /* Navigate to /view with the selected indicator */
  const handleCardClick = useCallback(
    (preset: IndicatorPreset) => {
      openSeries(preset.db, preset.code);
    },
    [openSeries],
  );

  const handleOpenSavedSeries = useCallback(
    (item: SavedSeries) => {
      openSeries(item.db, item.code);
    },
    [openSeries],
  );

  const getSeriesKey = (item: SavedSeries) => `${item.db}:${item.code}`;

  const handleFavoriteDragStart = useCallback((event: DragEvent<HTMLDivElement>, item: SavedSeries) => {
    event.dataTransfer.setData('text/plain', getSeriesKey(item));
    event.dataTransfer.effectAllowed = 'move';
    setDraggingFavoriteKey(getSeriesKey(item));
  }, []);

  const handleFavoriteDragEnter = useCallback((item: SavedSeries) => {
    setDragOverFavoriteKey(getSeriesKey(item));
  }, []);

  const handleFavoriteDrop = useCallback((item: SavedSeries) => {
    const targetKey = getSeriesKey(item);
    if (draggingFavoriteKey && draggingFavoriteKey !== targetKey) {
      reorderFavorite(draggingFavoriteKey, targetKey);
    }
    setDraggingFavoriteKey(null);
    setDragOverFavoriteKey(null);
  }, [draggingFavoriteKey, reorderFavorite]);

  const clearFavoriteDragState = useCallback(() => {
    setDraggingFavoriteKey(null);
    setDragOverFavoriteKey(null);
  }, []);

  /* Search submission */
  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (searchQuery.trim()) {
        navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`, {
          state: { from: '/' },
        });
      }
    },
    [searchQuery, navigate],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* ============================================ */}
      {/*  Hero Section                                */}
      {/* ============================================ */}
      <section className="py-12 sm:py-16 text-center">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[var(--color-text)] leading-tight">
          {lang === 'JP' ? (
            <>
              BOJ
              <span className="text-[var(--color-primary)]"> 時系列統計</span>
              データビューアー
            </>
          ) : (
            <>
              BOJ
              <span className="text-[var(--color-primary)]"> Time-Series Statistics</span>
              {' '}Viewer
            </>
          )}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[var(--color-text-secondary)] max-w-2xl mx-auto">
          {lang === 'JP'
            ? '日本銀行が提供する各種統計データをリアルタイムに検索・可視化するツールです。金利、為替、物価など主要指標を簡単に閲覧できます。'
            : 'Search, visualize, and analyze time-series statistical data provided by the Bank of Japan. Easily browse key indicators including interest rates, exchange rates, and price indices.'}
        </p>

        {/* Quick Search */}
        <form onSubmit={handleSearch} className="mt-8 max-w-xl mx-auto">
          <div className="relative">
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-secondary)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'JP'
                  ? '系列コードまたはキーワードで検索...'
                  : 'Search by series code or keyword...'
              }
              className="w-full pl-12 pr-24 py-3 text-base rounded-xl border border-[var(--color-border)]
                         bg-[var(--color-surface)] text-[var(--color-text)]
                         placeholder:text-[var(--color-text-secondary)]
                         focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40
                         shadow-sm"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 text-sm font-medium
                         rounded-lg bg-[var(--color-primary)] text-white
                         hover:opacity-90 transition-opacity"
            >
              {lang === 'JP' ? '検索' : 'Search'}
            </button>
          </div>
        </form>
      </section>

      {/* ============================================ */}
      {/*  Quick Access                                */}
      {/* ============================================ */}
      {(favorites.length > 0 || recents.length > 0) && (
        <section className="pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-sm">★</span>
                <h2 className="text-lg font-bold text-[var(--color-text)]">
                  {lang === 'JP' ? 'お気に入り系列' : 'Favorite Series'}
                </h2>
              </div>
              {favorites.length > 1 && (
                <p className="text-xs text-[var(--color-text-secondary)] mb-3">
                  {lang === 'JP'
                    ? 'ドラッグして表示順を並べ替えできます。'
                    : 'Drag items to reorder favorites.'}
                </p>
              )}
              {favorites.length === 0 ? (
                <p className="text-sm text-[var(--color-text-secondary)]">
                  {lang === 'JP'
                    ? '閲覧画面で★を押すとここに保存されます。'
                    : 'Press the star in the view page to save favorites here.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {favorites.slice(0, 6).map((item) => (
                    <div
                      key={`${item.db}:${item.code}`}
                      draggable={favorites.length > 1}
                      onDragStart={(e) => handleFavoriteDragStart(e, item)}
                      onDragEnter={() => handleFavoriteDragEnter(item)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleFavoriteDrop(item)}
                      onDragEnd={clearFavoriteDragState}
                      className="w-full"
                    >
                      <button
                        onClick={() => handleOpenSavedSeries(item)}
                        className="w-full text-left px-3 py-2 rounded-lg border transition-colors"
                        style={{
                          borderColor:
                            dragOverFavoriteKey === getSeriesKey(item)
                              ? 'var(--color-primary)'
                              : 'var(--color-border)',
                          backgroundColor:
                            draggingFavoriteKey === getSeriesKey(item)
                              ? 'var(--color-bg)'
                              : 'transparent',
                          cursor: favorites.length > 1 ? 'grab' : 'pointer',
                        }}
                      >
                        <div className="text-xs font-mono text-[var(--color-primary)]">{item.db} / {item.code}</div>
                        <div className="text-sm text-[var(--color-text)] truncate">{getSavedSeriesLabel(item, lang)}</div>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-lg font-bold text-[var(--color-text)]">
                  {lang === 'JP' ? '最近見た系列' : 'Recently Viewed'}
                </h2>
              </div>
              {recents.length === 0 ? (
                <p className="text-sm text-[var(--color-text-secondary)]">
                  {lang === 'JP'
                    ? '閲覧した系列がここに表示されます。'
                    : 'Viewed series will appear here.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {recents.slice(0, 6).map((item) => (
                    <button
                      key={`${item.db}:${item.code}`}
                      onClick={() => handleOpenSavedSeries(item)}
                      className="w-full text-left px-3 py-2 rounded-lg border border-[var(--color-border)]
                                 hover:border-[var(--color-primary)] hover:bg-[var(--color-bg)] transition-colors"
                    >
                      <div className="text-xs font-mono text-[var(--color-primary)]">{item.db} / {item.code}</div>
                      <div className="text-sm text-[var(--color-text)] truncate">{getSavedSeriesLabel(item, lang)}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ============================================ */}
      {/*  Key Indicators                              */}
      {/* ============================================ */}
      <section className="pb-12">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[var(--color-text)] mb-1">
              {lang === 'JP' ? '主要経済指標' : 'Key Economic Indicators'}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {lang === 'JP'
                ? '日本経済の主要な統計データの最新推移'
                : 'Latest trends of key Japanese economic statistics'}
            </p>
          </div>
          {/* Period selector */}
          <div className="flex gap-1">
            {HOME_PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setHomePeriod(p)}
                className="px-3 py-1.5 text-sm rounded-md font-medium transition-colors"
                style={{
                  backgroundColor: homePeriod === p ? 'var(--color-primary)' : 'transparent',
                  color: homePeriod === p ? '#fff' : 'var(--color-text-secondary)',
                  border: `1px solid ${homePeriod === p ? 'var(--color-primary)' : 'var(--color-border)'}`,
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {KEY_INDICATORS.map((preset, i) => (
            <IndicatorCard
              key={preset.code}
              preset={preset}
              data={cardStates[i].data}
              loading={cardStates[i].loading}
              errored={cardStates[i].errored}
              lang={lang}
              onClick={() => handleCardClick(preset)}
            />
          ))}
        </div>
      </section>

      {/* ============================================ */}
      {/*  Category Quick Links                        */}
      {/* ============================================ */}
      <section className="pb-16">
        <h2 className="text-xl font-bold text-[var(--color-text)] mb-1">
          {lang === 'JP' ? 'カテゴリから探す' : 'Browse by Category'}
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
          {lang === 'JP'
            ? '12の統計カテゴリから目的のデータベースを探せます'
            : 'Find databases across 12 statistical categories'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {DB_CATEGORIES.map((cat) => {
            const iconPath = CATEGORY_ICONS[cat] ?? CATEGORY_ICONS['その他'];
            return (
              <button
                key={cat}
                onClick={() => navigate('/databases')}
                className="flex items-center gap-3 p-4 rounded-lg border border-[var(--color-border)]
                           bg-[var(--color-surface)] text-left
                           hover:border-[var(--color-primary)] hover:shadow-sm
                           transition-all group"
              >
                <div
                  className="w-10 h-10 shrink-0 rounded-lg flex items-center justify-center
                             bg-[var(--color-primary)]/10 text-[var(--color-primary)]
                             group-hover:bg-[var(--color-primary)] group-hover:text-white
                             transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d={iconPath} />
                  </svg>
                </div>
                <span className="text-sm font-medium text-[var(--color-text)] leading-tight line-clamp-2">
                  {cat}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
