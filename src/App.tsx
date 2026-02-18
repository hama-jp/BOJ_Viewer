import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import { useUIStore } from './lib/store/uiStore';

const HomePage = lazy(() => import('./pages/HomePage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const ViewPage = lazy(() => import('./pages/ViewPage'));
const ComparePage = lazy(() => import('./pages/ComparePage'));
const DatabasesPage = lazy(() => import('./pages/DatabasesPage'));

export default function App() {
  const { lang, toggleTheme, setLang } = useUIStore();

  const handleToggleLang = () => {
    setLang(lang === 'JP' ? 'EN' : 'JP');
  };

  return (
    <BrowserRouter>
      <Layout lang={lang} onToggleLang={handleToggleLang} onToggleTheme={toggleTheme}>
        <Suspense
          fallback={(
            <div className="flex items-center justify-center min-h-[40vh]">
              <div className="w-8 h-8 border-4 border-[var(--color-border)] border-t-[var(--color-primary)] rounded-full animate-spin" />
            </div>
          )}
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/view" element={<ViewPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/databases" element={<DatabasesPage />} />
          </Routes>
        </Suspense>
      </Layout>
    </BrowserRouter>
  );
}
