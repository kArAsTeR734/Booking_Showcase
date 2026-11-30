import type { DateRange } from '@/shared/contracts';

export type { DateRange } from '@/shared/contracts';

export function isValidDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
});

const dayFormat = new Intl.NumberFormat('ru-RU', {
    style: 'unit',
    unit: 'day',
    unitDisplay: 'long',
});

export function formatDateRange({ start, end }: DateRange) {
    const from = new Date(`${start}T00:00:00Z`);
    const to = new Date(`${end}T00:00:00Z`);
    const days = Math.max(1, (to.getTime() - from.getTime()) / 86_400_000);
    const dates =
        from.getUTCFullYear() === to.getUTCFullYear()
            ? dateFormat.formatRange(from, to)
            : new Intl.DateTimeFormat('ru-RU', {
                  dateStyle: 'long',
                  timeZone: 'UTC',
              }).formatRange(from, to);

    return `${dates} · ${dayFormat.format(days)}`;
}
