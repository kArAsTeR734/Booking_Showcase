import { describe, expect, it } from 'vitest';
import { validateDateRange } from './validate-date-range';

describe('validateDateRange', () => {
    it('принимает корректные даты и високосный день', () => {
        expect(validateDateRange('2028-02-29', '2028-03-02', false)).toEqual({});
    });
    it.each(['10000-06-09', '22026-12-01', '2026-02-29', '', '2026-1-01'])(
        'отклоняет некорректное начало: %s',
        (start) => {
            expect(validateDateRange(start, '2026-12-01', false)).toHaveProperty('start');
        },
    );
    it.each(['10000-06-12', '22026-12-01', '2026-02-29', '', '2026-1-01'])(
        'отклоняет некорректный конец: %s',
        (end) => {
            expect(validateDateRange('2026-01-01', end, false)).toHaveProperty('end');
        },
    );
    it('проверяет порядок дат и настройку аренды на один день', () => {
        expect(validateDateRange('2026-09-14', '2026-09-14', false)).toHaveProperty('end');
        expect(validateDateRange('2026-09-14', '2026-09-14', true)).toEqual({});
        expect(validateDateRange('2026-09-14', '2026-09-13', true)).toHaveProperty('end');
    });
});
