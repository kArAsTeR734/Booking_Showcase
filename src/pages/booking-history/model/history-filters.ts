import {
    bookingStatusLabels,
    type BookingHistoryItem,
    type BookingHistoryStatus,
} from '@/entities/booking';
import { calendarDate, periodDays } from '@/shared/lib';

export const historyPeriods = [
    { value: '1', label: 'За 1 месяц', months: 1 },
    { value: '3', label: 'За 3 месяца', months: 3 },
    { value: '6', label: 'За 6 месяцев', months: 6 },
    { value: '12', label: 'За 12 месяцев', months: 12 },
    { value: 'all', label: 'За всё время', months: null },
] as const;

export const historyStatuses = [
    { value: 'all', label: 'Все статусы' },
    { value: 'confirmed', label: bookingStatusLabels.confirmed },
    { value: 'completed', label: bookingStatusLabels.completed },
    { value: 'cancelled', label: bookingStatusLabels.cancelled },
] as const;

export type HistoryFilters = {
    search: string;
    status: BookingHistoryStatus | 'all';
    period: (typeof historyPeriods)[number]['value'];
};

export const defaultHistoryFilters: HistoryFilters = { search: '', status: 'all', period: '12' };
export const cancelledHistoryFilters: HistoryFilters = {
    search: '',
    status: 'cancelled',
    period: 'all',
};

export function historyPeriodStart(today: string, months: number) {
    const start = new Date(`${today}T00:00:00Z`);
    const day = start.getUTCDate();
    start.setUTCDate(1);
    start.setUTCMonth(start.getUTCMonth() - months);
    const monthEnd = new Date(start);
    monthEnd.setUTCMonth(start.getUTCMonth() + 1, 0);
    start.setUTCDate(Math.min(day, monthEnd.getUTCDate()));
    return start.toISOString().slice(0, 10);
}

export function selectBookingHistory(
    bookings: readonly BookingHistoryItem[],
    filters: HistoryFilters,
    now: Date,
) {
    const months = historyPeriods.find(({ value }) => value === filters.period)?.months;
    const from = months ? historyPeriodStart(calendarDate(now), months) : null;
    const search = filters.search.trim().toLocaleLowerCase('ru-RU');
    const numberSearch = search.replace(/^#/, '');
    const summary = { active: 0, completed: 0, days: 0 };
    const visible: BookingHistoryItem[] = [];

    for (const booking of bookings) {
        if (from && calendarDate(new Date(booking.createdAt)) < from) continue;

        if (booking.historyStatus === 'confirmed') summary.active += 1;
        if (booking.historyStatus === 'completed') {
            summary.completed += 1;
            summary.days += periodDays(booking.period);
        }

        if (filters.status !== 'all' && booking.historyStatus !== filters.status) continue;
        const matchesNumber =
            numberSearch && booking.number.toLocaleLowerCase('ru-RU').includes(numberSearch);
        const matchesItem =
            search &&
            booking.items.some(({ name }) => name.toLocaleLowerCase('ru-RU').includes(search));
        if (!search || matchesNumber || matchesItem) visible.push(booking);
    }

    visible.sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
    return { visible, summary };
}
