import { FREQUENCY_OPTIONS } from '../../lib/api/constants';
import { useSearchStore } from '../../lib/store/searchStore';
import type { Lang, FrequencyCode } from '../../types';

interface FrequencySelectProps {
  lang: Lang;
}

export default function FrequencySelect({ lang }: FrequencySelectProps) {
  const { frequency, setFrequency } = useSearchStore();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFrequency(value === '' ? null : (value as FrequencyCode));
  };

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor="frequency-select"
        className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]"
      >
        {lang === 'JP' ? '頻度' : 'Frequency'}
      </label>
      <select
        id="frequency-select"
        value={frequency ?? ''}
        onChange={handleChange}
        className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-[var(--color-primary)] transition-colors"
      >
        <option value="">
          {lang === 'JP' ? '-- 指定なし --' : '-- Any --'}
        </option>
        {FREQUENCY_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.code} - {lang === 'JP' ? opt.label_j : opt.label_e}
          </option>
        ))}
      </select>
    </div>
  );
}
