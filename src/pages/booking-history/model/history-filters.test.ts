import { describe, expect, it } from 'vitest';
import type { BookingHistoryItem } from '@/entities/booking';
import { defaultHistoryFilters, historyPeriodStart, selectBookingHistory } from './history-filters';

function booking(
    id: string,
    historyStatus: BookingHistoryItem['historyStatus'],
    createdAt: string,
    end = '2026-09-17',
): BookingHistoryItem {
    return {
        id,
        number: `NR-${id}`,
        historyStatus,
        createdAt: new Date(createdAt).toISOString(),
        period: { start: '2026-09-14', end },
        items: [{ name: 'Походный рюкзак' }, { name: 'Палатка на двоих' }],
        totals: { total: 1000 },
    };
}

describe('historyPeriodStart', () => {
    it('вычитает календарные месяцы, ограничивая день концом месяца', () => {
        expect(historyPeriodStart('2028-03-31', 1)).toBe('2028-02-29');
        expect(historyPeriodStart('2027-03-31', 1)).toBe('2027-02-28');
        expect(historyPeriodStart('2028-02-29', 12)).toBe('2027-02-28');
        expect(historyPeriodStart('2026-01-15', 3)).toBe('2025-10-15');
    });
});

describe('selectBookingHistory', () => {
    const today = new Date(2026, 9, 16, 12);
    const inPeriod = [
        booking('01', 'confirmed', '2026-09-16T12:00:00'),
        booking('02', 'completed', '2026-09-18T13:00:00', '2026-09-16'),
        booking('03', 'completed', '2026-09-18T14:00:00'),
        booking('04', 'cancelled', '2026-10-05T13:00:00'),
    ];
    const earlier = booking('05', 'completed', '2026-09-15T23:59:59');
    const all = [earlier, ...inPeriod];
    const filters = { ...defaultHistoryFilters, period: '1' } as const;

    it('включает нижнюю границу периода и сортирует от новых к старым', () => {
        const { visible, summary } = selectBookingHistory(all, filters, today);
        expect(visible.map(({ id }) => id)).toEqual(['04', '03', '02', '01']);
        expect(summary).toEqual({ active: 1, completed: 2, days: 5 });
        expect(selectBookingHistory(all, defaultHistoryFilters, today).visible).toHaveLength(5);
    });

    it('совмещает поиск и статус, сохраняя сводку за период', () => {
        const { visible, summary } = selectBookingHistory(
            all,
            { ...filters, search: '  #nr-0 ', status: 'confirmed' },
            today,
        );
        expect(visible).toEqual([inPeriod[0]]);
        expect(summary).toEqual({ active: 1, completed: 2, days: 5 });
        expect(
            selectBookingHistory(
                all,
                { ...filters, search: '  ПАЛАТКа  ', status: 'completed' },
                today,
            ).visible,
        ).toEqual([inPeriod[2], inPeriod[1]]);
        expect(
            selectBookingHistory(all, { ...filters, search: 'неизвестный товар' }, today).visible,
        ).toEqual([]);
    });

    it('за всё время снимает ограничение, а пустой период возвращает нули', () => {
        expect(
            selectBookingHistory(all, { ...filters, period: 'all' }, new Date(2040, 0, 1)).visible,
        ).toHaveLength(5);
        expect(selectBookingHistory(all, filters, new Date(2040, 0, 1))).toEqual({
            visible: [],
            summary: { active: 0, completed: 0, days: 0 },
        });
    });
});
