import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchDataByCode, fetchDataByLayer, fetchMetadata, BojApiError } from '../client';
import type { BojDataResponse, BojMetadataResponse } from '../../../types';

/* ------------------------------------------------------------------ */
/*  Mock fetch                                                         */
/* ------------------------------------------------------------------ */

const mockFetch = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch);
  // client.ts uses `window.location.origin` — need both window and location
  vi.stubGlobal('window', { location: { origin: 'http://localhost:8080' } });
  vi.stubGlobal('location', { origin: 'http://localhost:8080' });
  mockFetch.mockReset();
});

function makeDataResponse(
  series: { code: string; dates: string[]; values: (number | null)[] }[],
  nextPosition: number | null = null,
): BojDataResponse {
  return {
    STATUS: 200,
    MESSAGEID: '',
    MESSAGE: '',
    DATE: '2024-01-01',
    PARAMETER: { FORMAT: 'JSON', LANG: 'JP', DB: 'IR01' },
    NEXTPOSITION: nextPosition,
    RESULTSET: series.map((s) => ({
      SERIES_CODE: s.code,
      FREQUENCY: 'M',
      LAST_UPDATE: '2024-01-01',
      VALUES: { SURVEY_DATES: s.dates, VALUES: s.values },
    })),
  };
}

function makeMetadataResponse(): BojMetadataResponse {
  return {
    STATUS: 200,
    MESSAGEID: '',
    MESSAGE: '',
    DATE: '2024-01-01',
    DB: 'IR01',
    RESULTSET: [
      {
        SERIES_CODE: 'IR01_01',
        FREQUENCY: 'M',
        LAST_UPDATE: '2024-01-01',
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/*  fetchDataByCode                                                    */
/* ------------------------------------------------------------------ */

describe('fetchDataByCode', () => {
  it('sends correct parameters', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(makeDataResponse([{ code: 'S1', dates: ['202401'], values: [10] }])),
    });

    await fetchDataByCode({ db: 'IR01', code: 'S1,S2', startDate: '202301', endDate: '202412' });

    const calledUrl = new URL(mockFetch.mock.calls[0][0]);
    expect(calledUrl.pathname).toBe('/api/boj/data');
    expect(calledUrl.searchParams.get('DB')).toBe('IR01');
    expect(calledUrl.searchParams.get('CODE')).toBe('S1,S2');
    expect(calledUrl.searchParams.get('FORMAT')).toBe('JSON');
    expect(calledUrl.searchParams.get('LANG')).toBe('JP');
    expect(calledUrl.searchParams.get('STARTDATE')).toBe('202301');
    expect(calledUrl.searchParams.get('ENDDATE')).toBe('202412');
  });

  it('uses comma-separated codes (not semicolons)', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(makeDataResponse([{ code: 'S1', dates: [], values: [] }])),
    });

    await fetchDataByCode({ db: 'IR01', code: 'A,B,C' });

    const calledUrl = new URL(mockFetch.mock.calls[0][0]);
    expect(calledUrl.searchParams.get('CODE')).toBe('A,B,C');
    expect(calledUrl.searchParams.get('CODE')).not.toContain(';');
  });

  it('paginates when NEXTPOSITION is present', async () => {
    const page1 = makeDataResponse([{ code: 'S1', dates: ['202401'], values: [10] }], 100);
    const page2 = makeDataResponse([{ code: 'S1', dates: ['202402'], values: [20] }]);

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(page1) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(page2) });

    const result = await fetchDataByCode({ db: 'IR01', code: 'S1' });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    // Second call should include STARTPOSITION
    const secondUrl = new URL(mockFetch.mock.calls[1][0]);
    expect(secondUrl.searchParams.get('STARTPOSITION')).toBe('100');

    // Merged result should have both dates
    const s1 = result.RESULTSET.find((s) => s.SERIES_CODE === 'S1');
    expect(s1?.VALUES.SURVEY_DATES).toEqual(['202401', '202402']);
    expect(s1?.VALUES.VALUES).toEqual([10, 20]);
  });

  it('throws BojApiError on non-ok response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ MESSAGEID: 'M181004E' }),
    });

    await expect(fetchDataByCode({ db: '', code: 'S1' }))
      .rejects.toThrow(BojApiError);
  });

  it('throws on STATUS !== 200 in response body', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ STATUS: 400, MESSAGEID: 'M181005E' }),
    });

    await expect(fetchDataByCode({ db: 'INVALID', code: 'S1' }))
      .rejects.toThrow(BojApiError);
  });
});

/* ------------------------------------------------------------------ */
/*  fetchDataByLayer                                                   */
/* ------------------------------------------------------------------ */

describe('fetchDataByLayer', () => {
  it('sends request to /layer endpoint with LAYER parameter', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(makeDataResponse([{ code: 'S1', dates: ['202401'], values: [10] }])),
    });

    await fetchDataByLayer({ db: 'IR01', layer: '1', frequency: 'M' });

    const calledUrl = new URL(mockFetch.mock.calls[0][0]);
    expect(calledUrl.pathname).toBe('/api/boj/layer');
    expect(calledUrl.searchParams.get('LAYER')).toBe('1');
    expect(calledUrl.searchParams.get('FREQUENCY')).toBe('M');
    // Should NOT use LAYER1 (old bug)
    expect(calledUrl.searchParams.has('LAYER1')).toBe(false);
  });

  it('paginates layer data', async () => {
    const page1 = makeDataResponse([{ code: 'S1', dates: ['202401'], values: [10] }], 50);
    const page2 = makeDataResponse([{ code: 'S1', dates: ['202402'], values: [20] }]);

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(page1) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(page2) });

    const result = await fetchDataByLayer({ db: 'IR01', layer: '1', frequency: 'Q' });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    // Both calls should use /layer endpoint
    for (const call of mockFetch.mock.calls) {
      expect(new URL(call[0]).pathname).toBe('/api/boj/layer');
    }

    const s1 = result.RESULTSET.find((s) => s.SERIES_CODE === 'S1');
    expect(s1?.VALUES.SURVEY_DATES).toEqual(['202401', '202402']);
  });
});

/* ------------------------------------------------------------------ */
/*  fetchMetadata                                                      */
/* ------------------------------------------------------------------ */

describe('fetchMetadata', () => {
  it('sends request to /metadata endpoint', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(makeMetadataResponse()),
    });

    const result = await fetchMetadata({ db: 'IR01' });

    const calledUrl = new URL(mockFetch.mock.calls[0][0]);
    expect(calledUrl.pathname).toBe('/api/boj/metadata');
    expect(calledUrl.searchParams.get('DB')).toBe('IR01');
    expect(result.RESULTSET).toHaveLength(1);
  });

  it('supports English language parameter', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(makeMetadataResponse()),
    });

    await fetchMetadata({ db: 'IR01', lang: 'EN' });

    const calledUrl = new URL(mockFetch.mock.calls[0][0]);
    expect(calledUrl.searchParams.get('LANG')).toBe('EN');
  });
});

/* ------------------------------------------------------------------ */
/*  BojApiError                                                        */
/* ------------------------------------------------------------------ */

describe('BojApiError', () => {
  it('has correct properties', () => {
    const err = new BojApiError(400, 'M181004E', 'DBが指定されていません');
    expect(err.status).toBe(400);
    expect(err.messageId).toBe('M181004E');
    expect(err.message).toBe('DBが指定されていません');
    expect(err.name).toBe('BojApiError');
    expect(err).toBeInstanceOf(Error);
  });
});
