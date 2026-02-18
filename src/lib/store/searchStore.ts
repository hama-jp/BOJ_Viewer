import { create } from 'zustand';
import type { FrequencyCode } from '../../types';

interface SearchState {
  selectedDB: string | null;
  frequency: FrequencyCode | null;
  startDate: string;
  endDate: string;
  selectedCodes: string[];
  setSelectedDB: (db: string | null) => void;
  setFrequency: (freq: FrequencyCode | null) => void;
  setDateRange: (start: string, end: string) => void;
  toggleCode: (code: string) => void;
  clearSelection: () => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  selectedDB: null,
  frequency: null,
  startDate: '',
  endDate: '',
  selectedCodes: [],

  setSelectedDB: (db) => set({ selectedDB: db }),

  setFrequency: (freq) => set({ frequency: freq }),

  setDateRange: (start, end) => set({ startDate: start, endDate: end }),

  toggleCode: (code) =>
    set((state) => ({
      selectedCodes: state.selectedCodes.includes(code)
        ? state.selectedCodes.filter((c) => c !== code)
        : [...state.selectedCodes, code],
    })),

  clearSelection: () =>
    set({
      selectedDB: null,
      frequency: null,
      startDate: '',
      endDate: '',
      selectedCodes: [],
    }),
}));
