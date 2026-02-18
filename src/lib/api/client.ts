import type { BojDataResponse, BojMetadataResponse, FrequencyCode, Lang } from '../../types';
import { ERROR_MAP } from './constants';

const BASE_URL = '/api/boj';

class BojApiError extends Error {
  status: number;
  messageId: string;

  constructor(status: number, messageId: string, message: string) {
    super(message);
    this.name = 'BojApiError';
    this.status = status;
    this.messageId = messageId;
  }
}

function resolveErrorMessage(status: number, messageId: string): string {
  const statusErrors = ERROR_MAP[status];
  if (statusErrors) {
    return statusErrors[messageId] ?? statusErrors['default'] ?? `エラー (${status}): ${messageId}`;
  }
  return `エラー (${status}): ${messageId}`;
}

async function request<T>(path: string, params: Record<string, string>, retries = 3): Promise<T> {
  const url = new URL(path, window.location.origin);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < retries; attempt++) {
    if (attempt > 0) {
      /* Exponential back-off: 1s, 2s, 4s … */
      await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt - 1)));
    }

    try {
      const res = await fetch(url.toString());

      /* Retry on 429 (rate limit) */
      if (res.status === 429 && attempt < retries - 1) {
        lastError = new BojApiError(429, 'RATE_LIMIT', 'Rate limited, retrying…');
        continue;
      }

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const messageId = body?.MESSAGEID ?? 'default';
        throw new BojApiError(res.status, messageId, resolveErrorMessage(res.status, messageId));
      }

      const data = await res.json();
      /* BOJ API returns STATUS: 200 on success (not 0) */
      if (data.STATUS !== 200) {
        throw new BojApiError(data.STATUS, data.MESSAGEID, resolveErrorMessage(data.STATUS, data.MESSAGEID));
      }

      return data as T;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      /* Only retry on 429 – other errors throw immediately */
      if (!(e instanceof BojApiError && e.status === 429 && attempt < retries - 1)) {
        throw e;
      }
    }
  }

  throw lastError ?? new Error('Request failed after retries');
}

function mergeDataResponses(base: BojDataResponse, next: BojDataResponse): BojDataResponse {
  for (const nextSeries of next.RESULTSET) {
    const existing = base.RESULTSET.find((s) => s.SERIES_CODE === nextSeries.SERIES_CODE);
    if (existing) {
      existing.VALUES.SURVEY_DATES.push(...nextSeries.VALUES.SURVEY_DATES);
      existing.VALUES.VALUES.push(...nextSeries.VALUES.VALUES);
    } else {
      base.RESULTSET.push(nextSeries);
    }
  }
  base.NEXTPOSITION = next.NEXTPOSITION;
  return base;
}

interface FetchByCodeParams {
  db: string;
  code: string;
  startDate?: string;
  endDate?: string;
  lang?: Lang;
}

export async function fetchDataByCode(params: FetchByCodeParams): Promise<BojDataResponse> {
  const queryParams: Record<string, string> = {
    DB: params.db,
    CODE: params.code,
    FORMAT: 'JSON',
    LANG: params.lang ?? 'JP',
  };
  if (params.startDate) queryParams.STARTDATE = params.startDate;
  if (params.endDate) queryParams.ENDDATE = params.endDate;

  let result = await request<BojDataResponse>(`${BASE_URL}/data`, queryParams);

  while (result.NEXTPOSITION != null) {
    queryParams.STARTPOSITION = String(result.NEXTPOSITION);
    const next = await request<BojDataResponse>(`${BASE_URL}/data`, queryParams);
    result = mergeDataResponses(result, next);
  }

  return result;
}

interface FetchByLayerParams {
  db: string;
  layer: string;
  frequency: FrequencyCode;
  startDate?: string;
  endDate?: string;
  lang?: Lang;
}

export async function fetchDataByLayer(params: FetchByLayerParams): Promise<BojDataResponse> {
  const queryParams: Record<string, string> = {
    DB: params.db,
    LAYER: params.layer,
    FREQUENCY: params.frequency,
    FORMAT: 'JSON',
    LANG: params.lang ?? 'JP',
  };
  if (params.startDate) queryParams.STARTDATE = params.startDate;
  if (params.endDate) queryParams.ENDDATE = params.endDate;

  let result = await request<BojDataResponse>(`${BASE_URL}/layer`, queryParams);

  while (result.NEXTPOSITION != null) {
    queryParams.STARTPOSITION = String(result.NEXTPOSITION);
    const next = await request<BojDataResponse>(`${BASE_URL}/layer`, queryParams);
    result = mergeDataResponses(result, next);
  }

  return result;
}

interface FetchMetadataParams {
  db: string;
  lang?: Lang;
}

export async function fetchMetadata(params: FetchMetadataParams): Promise<BojMetadataResponse> {
  return request<BojMetadataResponse>(`${BASE_URL}/metadata`, {
    DB: params.db,
    FORMAT: 'JSON',
    LANG: params.lang ?? 'JP',
  });
}

export { BojApiError };
