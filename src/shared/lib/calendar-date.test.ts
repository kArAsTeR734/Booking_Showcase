import { expect, it } from 'vitest';
import { calendarDate } from './calendar-date';

it('учитывает календарную дату часового пояса пункта выдачи', () => {
    const time = new Date('2026-09-17T21:00:00Z');
    expect(calendarDate(time, 'UTC')).toBe('2026-09-17');
    expect(calendarDate(time, 'Europe/Volgograd')).toBe('2026-09-18');
});
