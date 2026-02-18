import { describe, it, expect } from 'vitest';
import { DB_LIST, FREQUENCY_OPTIONS, DB_CATEGORIES, ERROR_MAP } from '../constants';

/* ------------------------------------------------------------------ */
/*  DB_LIST                                                            */
/* ------------------------------------------------------------------ */

describe('DB_LIST', () => {
  it('contains 50 databases', () => {
    expect(DB_LIST).toHaveLength(50);
  });

  it('has unique codes', () => {
    const codes = DB_LIST.map((db) => db.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('every entry has required fields', () => {
    for (const db of DB_LIST) {
      expect(db.code).toBeTruthy();
      expect(db.name_j).toBeTruthy();
      expect(db.name_e).toBeTruthy();
      expect(db.category).toBeTruthy();
    }
  });

  it('every category is in DB_CATEGORIES', () => {
    for (const db of DB_LIST) {
      expect(DB_CATEGORIES).toContain(db.category);
    }
  });

  it('covers all expected DB code prefixes', () => {
    const prefixes = new Set(DB_LIST.map((db) => db.code.replace(/\d+$/, '')));
    const expected = ['IR', 'FM', 'PS', 'MD', 'LA', 'BS', 'FF', 'OB', 'CO', 'PR', 'PF', 'BP', 'DER', 'BIS', 'OT'];
    for (const p of expected) {
      expect(prefixes.has(p)).toBe(true);
    }
  });

  // 金利カテゴリの DB 数チェック
  it('has 4 interest rate (金利) databases', () => {
    const irDBs = DB_LIST.filter((db) => db.category === '金利');
    expect(irDBs).toHaveLength(4);
  });

  // マーケット関連の DB 数チェック
  it('has 9 market-related (マーケット関連) databases', () => {
    const fmDBs = DB_LIST.filter((db) => db.category === 'マーケット関連');
    expect(fmDBs).toHaveLength(9);
  });
});

/* ------------------------------------------------------------------ */
/*  FREQUENCY_OPTIONS                                                  */
/* ------------------------------------------------------------------ */

describe('FREQUENCY_OPTIONS', () => {
  it('contains 8 frequency options', () => {
    expect(FREQUENCY_OPTIONS).toHaveLength(8);
  });

  it('has all expected frequency codes', () => {
    const codes = FREQUENCY_OPTIONS.map((f) => f.code);
    expect(codes).toEqual(['CY', 'FY', 'CH', 'FH', 'Q', 'M', 'W', 'D']);
  });

  it('every option has Japanese and English labels', () => {
    for (const opt of FREQUENCY_OPTIONS) {
      expect(opt.label_j).toBeTruthy();
      expect(opt.label_e).toBeTruthy();
    }
  });
});

/* ------------------------------------------------------------------ */
/*  DB_CATEGORIES                                                      */
/* ------------------------------------------------------------------ */

describe('DB_CATEGORIES', () => {
  it('contains 12 categories', () => {
    expect(DB_CATEGORIES).toHaveLength(12);
  });

  it('has no duplicates', () => {
    expect(new Set(DB_CATEGORIES).size).toBe(DB_CATEGORIES.length);
  });

  it('includes key categories', () => {
    expect(DB_CATEGORIES).toContain('金利');
    expect(DB_CATEGORIES).toContain('マーケット関連');
    expect(DB_CATEGORIES).toContain('物価');
    expect(DB_CATEGORIES).toContain('短観');
  });
});

/* ------------------------------------------------------------------ */
/*  ERROR_MAP                                                          */
/* ------------------------------------------------------------------ */

describe('ERROR_MAP', () => {
  it('has entries for status 400, 500, 503', () => {
    expect(ERROR_MAP).toHaveProperty('400');
    expect(ERROR_MAP).toHaveProperty('500');
    expect(ERROR_MAP).toHaveProperty('503');
  });

  it('400 errors cover all M181xxx message IDs', () => {
    const keys400 = Object.keys(ERROR_MAP[400]);
    expect(keys400.length).toBeGreaterThanOrEqual(13);
    expect(keys400).toContain('M181001E');
    expect(keys400).toContain('M181013E');
  });

  it('500 and 503 have default messages', () => {
    expect(ERROR_MAP[500]).toHaveProperty('default');
    expect(ERROR_MAP[503]).toHaveProperty('default');
  });

  it('all error messages are non-empty strings', () => {
    for (const [, messages] of Object.entries(ERROR_MAP)) {
      for (const [, msg] of Object.entries(messages)) {
        expect(typeof msg).toBe('string');
        expect(msg.length).toBeGreaterThan(0);
      }
    }
  });
});
