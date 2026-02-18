import { useState } from 'react';
import { Link } from 'react-router-dom';

interface HeaderProps {
  lang: 'JP' | 'EN';
  onToggleLang: () => void;
  onToggleTheme: () => void;
}

const NAV_ITEMS = [
  { to: '/', label_j: 'ホーム', label_e: 'Home' },
  { to: '/search', label_j: 'データ検索', label_e: 'Search' },
  { to: '/databases', label_j: 'DB一覧', label_e: 'Databases' },
] as const;

export default function Header({ lang, onToggleLang, onToggleTheme }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="bg-[var(--color-primary)] text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo / Title */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="text-lg font-bold tracking-tight">
              {lang === 'JP' ? 'BOJ 時系列統計データビューアー' : 'BOJ Time-Series Stats Viewer'}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="px-3 py-2 rounded-md text-sm font-medium hover:bg-white/15 transition-colors"
              >
                {lang === 'JP' ? item.label_j : item.label_e}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="hidden md:flex items-center gap-2">
            {/* Language toggle switch */}
            <button
              onClick={onToggleLang}
              className="relative flex items-center w-[72px] h-8 rounded-full bg-white/20 cursor-pointer transition-colors"
              aria-label={lang === 'JP' ? 'Switch to English' : '日本語に切り替え'}
            >
              {/* Fixed labels – always at the same position */}
              <span className="absolute inset-0 flex">
                <span className={`flex-1 flex items-center justify-center text-[11px] font-bold transition-opacity duration-200 ${lang === 'JP' ? 'opacity-0' : 'opacity-60'}`}>JP</span>
                <span className={`flex-1 flex items-center justify-center text-[11px] font-bold transition-opacity duration-200 ${lang === 'EN' ? 'opacity-0' : 'opacity-60'}`}>EN</span>
              </span>
              {/* Sliding knob */}
              <span
                className="absolute top-1 h-6 w-[34px] rounded-full bg-white shadow-sm transition-all duration-200 flex items-center justify-center text-[11px] font-bold text-[var(--color-primary)]"
                style={{ left: lang === 'JP' ? '2px' : 'calc(100% - 36px)' }}
              >
                {lang === 'JP' ? 'JP' : 'EN'}
              </span>
            </button>
            <button
              onClick={onToggleTheme}
              className="p-2 rounded hover:bg-white/15 transition-colors"
              aria-label="Toggle theme"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m8.66-13.66l-.71.71M4.05 19.95l-.71.71M21 12h-1M4 12H3m16.66 7.66l-.71-.71M4.05 4.05l-.71-.71M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded hover:bg-white/15 transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-white/20">
          <div className="px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block px-3 py-2 rounded-md text-sm font-medium hover:bg-white/15 transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                {lang === 'JP' ? item.label_j : item.label_e}
              </Link>
            ))}
            <div className="flex items-center gap-2 pt-2 border-t border-white/20">
              {/* Language toggle switch (mobile) */}
              <button
                onClick={onToggleLang}
                className="relative flex items-center w-[72px] h-8 rounded-full bg-white/20 cursor-pointer transition-colors"
                aria-label={lang === 'JP' ? 'Switch to English' : '日本語に切り替え'}
              >
                <span className="absolute inset-0 flex">
                  <span className={`flex-1 flex items-center justify-center text-[11px] font-bold transition-opacity duration-200 ${lang === 'JP' ? 'opacity-0' : 'opacity-60'}`}>JP</span>
                  <span className={`flex-1 flex items-center justify-center text-[11px] font-bold transition-opacity duration-200 ${lang === 'EN' ? 'opacity-0' : 'opacity-60'}`}>EN</span>
                </span>
                <span
                  className="absolute top-1 h-6 w-[34px] rounded-full bg-white shadow-sm transition-all duration-200 flex items-center justify-center text-[11px] font-bold text-[var(--color-primary)]"
                  style={{ left: lang === 'JP' ? '2px' : 'calc(100% - 36px)' }}
                >
                  {lang === 'JP' ? 'JP' : 'EN'}
                </span>
              </button>
              <button
                onClick={onToggleTheme}
                className="p-2 rounded hover:bg-white/15 transition-colors"
                aria-label="Toggle theme"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m8.66-13.66l-.71.71M4.05 19.95l-.71.71M21 12h-1M4 12H3m16.66 7.66l-.71-.71M4.05 4.05l-.71-.71M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
