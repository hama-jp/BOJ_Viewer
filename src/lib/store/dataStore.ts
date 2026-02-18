import { create } from 'zustand';
import type { BojTimeSeries, BojMetadataEntry, FrequencyCode } from '../../types';
import { fetchDataByCode, fetchDataByLayer, fetchMetadata } from '../api/client';

interface DataState {
  seriesData: BojTimeSeries[];
  metadataEntries: BojMetadataEntry[];
  isLoading: boolean;
  error: string | null;
  fetchData: (db: string, codes: string[], startDate?: string, endDate?: string) => Promise<void>;
  fetchLayerData: (db: string, layer: string, frequency: FrequencyCode, startDate?: string, endDate?: string) => Promise<void>;
  fetchMeta: (db: string) => Promise<void>;
  clearData: () => void;
}

export const useDataStore = create<DataState>((set) => ({
  seriesData: [],
  metadataEntries: [],
  isLoading: false,
  error: null,

  fetchData: async (db, codes, startDate, endDate) => {
    set({ isLoading: true, error: null });
    try {
      const code = codes.join(',');
      const response = await fetchDataByCode({ db, code, startDate, endDate });
      set({ seriesData: response.RESULTSET, isLoading: false });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e), isLoading: false });
    }
  },

  fetchLayerData: async (db, layer, frequency, startDate, endDate) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetchDataByLayer({ db, layer, frequency, startDate, endDate });
      set({ seriesData: response.RESULTSET, isLoading: false });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e), isLoading: false });
    }
  },

  fetchMeta: async (db) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetchMetadata({ db });
      set({ metadataEntries: response.RESULTSET, isLoading: false });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e), isLoading: false });
    }
  },

  clearData: () => set({ seriesData: [], metadataEntries: [], error: null }),
}));
