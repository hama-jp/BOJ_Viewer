// === BOJ API レスポンス型 ===

export type FrequencyCode = 'CY' | 'FY' | 'CH' | 'FH' | 'Q' | 'M' | 'W' | 'D';

export interface BojDataResponse {
  STATUS: number;
  MESSAGEID: string;
  MESSAGE: string;
  DATE: string;
  PARAMETER: BojParameter;
  NEXTPOSITION: number | null;
  RESULTSET: BojTimeSeries[];
}

export interface BojParameter {
  FORMAT: 'JSON' | 'CSV';
  LANG: 'JP' | 'EN';
  DB: string;
  STARTDATE?: string;
  ENDDATE?: string;
  STARTPOSITION?: string;
  LAYER1?: string;
  LAYER2?: string;
  LAYER3?: string;
  LAYER4?: string;
  LAYER5?: string;
  FREQUENCY?: FrequencyCode;
}

export interface BojTimeSeries {
  SERIES_CODE: string;
  NAME_OF_TIME_SERIES_J?: string;
  NAME_OF_TIME_SERIES_E?: string;
  UNIT_J?: string;
  UNIT_E?: string;
  FREQUENCY: string;
  CATEGORY_J?: string;
  CATEGORY_E?: string;
  LAST_UPDATE: string;
  VALUES: {
    SURVEY_DATES: string[];
    VALUES: (number | null)[];
  };
}

export interface BojMetadataResponse {
  STATUS: number;
  MESSAGEID: string;
  MESSAGE: string;
  DATE: string;
  DB: string;
  RESULTSET: BojMetadataEntry[];
}

export interface BojMetadataEntry {
  SERIES_CODE: string;
  NAME_OF_TIME_SERIES_J?: string;
  NAME_OF_TIME_SERIES_E?: string;
  UNIT_J?: string;
  UNIT_E?: string;
  FREQUENCY: string;
  LAYER1?: number;
  LAYER2?: number;
  LAYER3?: number;
  LAYER4?: number;
  LAYER5?: number;
  LAST_UPDATE: string;
  NOTES_J?: string;
  NOTES?: string;
}

// === DB情報 ===

export interface DBInfo {
  code: string;
  name_j: string;
  name_e: string;
  category: string;
}

export type DBCategory =
  | '金利'
  | 'マーケット関連'
  | '決済関連'
  | '預金・マネー・貸出'
  | '金融機関バランスシート'
  | '資金循環'
  | 'その他の日本銀行関連'
  | '短観'
  | '物価'
  | '財政関連'
  | '国際収支・BIS関連'
  | 'その他';

// === アプリ内部型 ===

export interface ChartDataPoint {
  date: string;
  [seriesCode: string]: string | number | null;
}

export interface SavedSeries {
  db: string;
  code: string;
  name_j?: string;
  name_e?: string;
  updatedAt: string;
}

export type ChartType = 'line' | 'bar' | 'area';

export type PeriodPreset = '1Y' | '3Y' | '5Y' | '10Y' | 'ALL';

export type Lang = 'JP' | 'EN';

export type ThemeMode = 'light' | 'dark';
