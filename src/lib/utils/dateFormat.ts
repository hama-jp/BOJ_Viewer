import type { PeriodPreset } from '../../types';

/**
 * BOJ APIが返すFREQUENCY値（フルネームの場合がある）を短縮コードに正規化する。
 * 例: "QUARTERLY" → "Q", "MONTHLY" → "M", "DAILY" → "D"
 */
export function normalizeFrequency(raw: string): string {
  if (!raw) return raw;
  const upper = raw.toUpperCase();

  // 既にショートコードの場合はそのまま返す
  if (['CY', 'FY', 'CH', 'FH', 'Q', 'M', 'W', 'D'].includes(upper)) return upper;

  // フルネームからショートコードへのマッピング（HALF含む条件を先に判定）
  if (upper.includes('CALENDAR') && upper.includes('HALF')) return 'CH';
  if (upper.includes('FISCAL') && upper.includes('HALF')) return 'FH';
  if (upper.includes('CALENDAR') && upper.includes('YEAR')) return 'CY';
  if (upper.includes('FISCAL') && upper.includes('YEAR')) return 'FY';
  if (upper.includes('QUARTER')) return 'Q';
  if (upper.includes('MONTH')) return 'M';
  if (upper.includes('WEEK')) return 'W';
  if (upper.includes('DAI') || upper.includes('DAILY')) return 'D';
  if (upper.includes('SEMI')) return 'CH'; // SEMIANNUALもここでキャッチ（ANNUALより先に判定）
  if (upper.includes('ANNUAL') || upper.includes('YEARLY')) return 'CY';

  return raw;
}

/**
 * BOJ APIの日付文字列をフォーマットする
 * "202401" → frequency に応じた表示形式
 */
export function formatSurveyDate(date: string, frequency: string): string {
  if (!date || date.length < 4) return date;

  const freq = normalizeFrequency(frequency);
  const year = date.slice(0, 4);

  switch (freq) {
    case 'CY':
    case 'FY':
      return year;

    case 'CH':
    case 'FH': {
      const half = date.slice(4, 6);
      return half <= '06' ? `${year} H1` : `${year} H2`;
    }

    case 'Q': {
      const month = date.slice(4, 6);
      const quarter = Math.ceil(Number(month) / 3);
      return `${year} Q${quarter}`;
    }

    case 'M':
      return date.length >= 6 ? `${year}/${date.slice(4, 6)}` : year;

    case 'W':
    case 'D':
      if (date.length >= 8) {
        return `${year}/${date.slice(4, 6)}/${date.slice(6, 8)}`;
      }
      return date.length >= 6 ? `${year}/${date.slice(4, 6)}` : year;

    default:
      return date.length >= 6 ? `${year}/${date.slice(4, 6)}` : year;
  }
}

/**
 * BOJ日付文字列をソート用タイムスタンプに変換
 */
export function parseDateToTimestamp(date: string): number {
  if (!date || date.length < 4) return 0;

  const year = Number(date.slice(0, 4));
  const month = date.length >= 6 ? Number(date.slice(4, 6)) - 1 : 0;
  const day = date.length >= 8 ? Number(date.slice(6, 8)) : 1;

  return new Date(year, month, day).getTime();
}

/**
 * プリセット期間から開始・終了日を計算
 * 基準日は現在日付
 */
export function getDateRangeForPreset(preset: PeriodPreset): { start: string; end: string } {
  const now = new Date();
  const endYear = now.getFullYear();
  const endMonth = String(now.getMonth() + 1).padStart(2, '0');
  const end = `${endYear}${endMonth}`;

  if (preset === 'ALL') {
    return { start: '', end: '' };
  }

  const yearsBack: Record<string, number> = {
    '1Y': 1,
    '3Y': 3,
    '5Y': 5,
    '10Y': 10,
  };

  const startYear = endYear - (yearsBack[preset] ?? 5);
  const start = `${startYear}${endMonth}`;

  return { start, end };
}
