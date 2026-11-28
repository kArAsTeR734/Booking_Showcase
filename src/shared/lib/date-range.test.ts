import { describe, expect, it } from 'vitest';
import { formatDateRange, isValidDate } from './date-range';

describe('formatDateRange', () => {
  it('показывает даты и длительность проката на русском', () => {
    expect(formatDateRange({ start: '2026-09-14', end: '2026-09-17' })).toMatch(
      /14\s*–\s*17 сентября · 3 дня/,
    );
  });

  it('считает выдачу и возврат в один день за день проката', () => {
    expect(formatDateRange({ start: '2026-09-14', end: '2026-09-14' })).toBe(
      '14 сентября · 1 день',
    );
  });

  it('показывает оба года, если прокат заканчивается в следующем году', () => {
    expect(formatDateRange({ start: '2026-12-31', end: '2027-01-02' })).toMatch(
      /2026.*2027.*2 дня/,
    );
  });
});

describe('isValidDate', () => {
  it.each(['2028-02-29', '2026-12-31'])('accepts calendar dates in YYYY-MM-DD: %s', (value) => {
    expect(isValidDate(value)).toBe(true);
  });
  it.each(['22026-12-01', '2026-02-29', '2026-13-01', '2026-1-01', ''])(
    'rejects invalid dates: %s',
    (value) => {
      expect(isValidDate(value)).toBe(false);
    },
  );
});
