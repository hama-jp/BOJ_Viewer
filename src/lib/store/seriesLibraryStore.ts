import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SavedSeries } from '../../types';

interface SeriesInput {
  db: string;
  code: string;
  name_j?: string;
  name_e?: string;
}

interface SeriesLibraryState {
  recents: SavedSeries[];
  favorites: SavedSeries[];
  addRecent: (series: SeriesInput) => void;
  toggleFavorite: (series: SeriesInput) => void;
  reorderFavorite: (sourceKey: string, targetKey: string) => void;
}

const MAX_RECENTS = 10;

function isSameSeries(a: { db: string; code: string }, b: { db: string; code: string }) {
  return a.db === b.db && a.code === b.code;
}

function toSeriesKey(item: { db: string; code: string }) {
  return `${item.db}:${item.code}`;
}

export const useSeriesLibraryStore = create<SeriesLibraryState>()(
  persist(
    (set) => ({
      recents: [],
      favorites: [],

      addRecent: (series) =>
        set((state) => {
          const next: SavedSeries = { ...series, updatedAt: new Date().toISOString() };
          const withoutSame = state.recents.filter((item) => !isSameSeries(item, series));
          return { recents: [next, ...withoutSame].slice(0, MAX_RECENTS) };
        }),

      toggleFavorite: (series) =>
        set((state) => {
          const exists = state.favorites.some((item) => isSameSeries(item, series));
          if (exists) {
            return {
              favorites: state.favorites.filter((item) => !isSameSeries(item, series)),
            };
          }
          const next: SavedSeries = { ...series, updatedAt: new Date().toISOString() };
          return { favorites: [next, ...state.favorites] };
        }),

      reorderFavorite: (sourceKey, targetKey) =>
        set((state) => {
          const fromIndex = state.favorites.findIndex((item) => toSeriesKey(item) === sourceKey);
          const toIndex = state.favorites.findIndex((item) => toSeriesKey(item) === targetKey);
          if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
            return state;
          }

          const next = [...state.favorites];
          const [moved] = next.splice(fromIndex, 1);
          next.splice(toIndex, 0, moved);
          return { favorites: next };
        }),
    }),
    {
      name: 'boj-series-library',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        recents: state.recents,
        favorites: state.favorites,
      }),
    },
  ),
);
