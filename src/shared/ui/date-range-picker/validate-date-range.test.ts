import { describe, expect, it } from 'vitest';
import { validateDateRange } from './validate-date-range';

describe('validateDateRange', () => {
  it('accepts a valid range and a leap day', () => {
    expect(validateDateRange('2028-02-29', '2028-03-02', false)).toEqual({});
  });
  it.each(['22026-12-01', '2026-02-29', '', '2026-1-01'])(
    'rejects invalid start dates: %s',
    (start) => {
      expect(validateDateRange(start, '2026-12-01', false)).toHaveProperty('start');
    },
  );
  it.each(['22026-12-01', '2026-02-29', '', '2026-1-01'])(
    'rejects invalid end dates: %s',
    (end) => {
      expect(validateDateRange('2026-01-01', end, false)).toHaveProperty('end');
    },
  );
  it('applies the same-day option and rejects an earlier return', () => {
    expect(validateDateRange('2026-09-14', '2026-09-14', false)).toHaveProperty('end');
    expect(validateDateRange('2026-09-14', '2026-09-14', true)).toEqual({});
    expect(validateDateRange('2026-09-14', '2026-09-13', true)).toHaveProperty('end');
  });
});
