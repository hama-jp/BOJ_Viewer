import type { ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
  lang: 'JP' | 'EN';
  onToggleLang: () => void;
  onToggleTheme: () => void;
}

export default function Layout({ children, lang, onToggleLang, onToggleTheme }: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-text)]">
      <Header lang={lang} onToggleLang={onToggleLang} onToggleTheme={onToggleTheme} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
      <Footer />
    </div>
  );
}
