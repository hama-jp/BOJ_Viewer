import { useState, useMemo } from 'react';
import { DB_LIST, DB_CATEGORIES } from '../../lib/api/constants';
import { useSearchStore } from '../../lib/store/searchStore';
import type { Lang } from '../../types';

interface DBSelectorProps {
  lang: Lang;
}

export default function DBSelector({ lang }: DBSelectorProps) {
  const { selectedDB, setSelectedDB } = useSearchStore();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const grouped = useMemo(() => {
    const map = new Map<string, typeof DB_LIST>();
    for (const cat of DB_CATEGORIES) {
      map.set(cat, []);
    }
    for (const db of DB_LIST) {
      const list = map.get(db.category);
      if (list) list.push(db);
    }
    return map;
  }, []);

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const handleSelectDB = (code: string) => {
    setSelectedDB(code === selectedDB ? null : code);
  };

  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] mb-1">
        {lang === 'JP' ? 'データベース選択' : 'Select Database'}
      </label>

      <div className="border border-[var(--color-border)] rounded-lg overflow-hidden max-h-[420px] overflow-y-auto bg-[var(--color-surface)]">
        {DB_CATEGORIES.map((category) => {
          const items = grouped.get(category) ?? [];
          if (items.length === 0) return null;
          const isExpanded = expandedCategories.has(category);

          return (
            <div key={category}>
              {/* Category header */}
              <button
                type="button"
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center justify-between px-3 py-2 text-sm font-semibold bg-[var(--color-bg)] hover:bg-[var(--color-border)]/50 transition-colors border-b border-[var(--color-border)] cursor-pointer"
              >
                <span className="text-[var(--color-text)]">{category}</span>
                <span className="flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                  <span className="text-xs tabular-nums">{items.length}</span>
                  <svg
                    className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
              </button>

              {/* DB items */}
              {isExpanded && (
                <div className="divide-y divide-[var(--color-border)]/50">
                  {items.map((db) => {
                    const isSelected = selectedDB === db.code;
                    return (
                      <button
                        key={db.code}
                        type="button"
                        onClick={() => handleSelectDB(db.code)}
                        className={`w-full text-left px-3 py-2 text-sm transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-medium'
                            : 'hover:bg-[var(--color-bg)] text-[var(--color-text)]'
                        }`}
                      >
                        <span className="font-mono text-xs text-[var(--color-text-secondary)] mr-2">
                          {db.code}
                        </span>
                        {lang === 'JP' ? db.name_j : db.name_e}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedDB && (
        <p className="text-xs text-[var(--color-primary)] mt-1">
          {lang === 'JP' ? '選択中: ' : 'Selected: '}
          <span className="font-semibold">{selectedDB}</span>
        </p>
      )}
    </div>
  );
}
