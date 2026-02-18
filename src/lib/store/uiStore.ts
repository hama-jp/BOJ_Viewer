import { create } from 'zustand';
import type { ThemeMode, Lang, ChartType, PeriodPreset } from '../../types';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const stored = localStorage.getItem('theme');
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

interface UIState {
  theme: ThemeMode;
  lang: Lang;
  chartType: ChartType;
  periodPreset: PeriodPreset;
  toggleTheme: () => void;
  setLang: (lang: Lang) => void;
  setChartType: (type: ChartType) => void;
  setPeriodPreset: (preset: PeriodPreset) => void;
}

const initialTheme = getInitialTheme();
applyTheme(initialTheme);

export const useUIStore = create<UIState>((set) => ({
  theme: initialTheme,
  lang: 'JP',
  chartType: 'line',
  periodPreset: '5Y',

  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', next);
      applyTheme(next);
      return { theme: next };
    }),

  setLang: (lang) => set({ lang }),

  setChartType: (chartType) => set({ chartType }),

  setPeriodPreset: (periodPreset) => set({ periodPreset }),
}));
