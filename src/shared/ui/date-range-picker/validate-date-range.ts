import { isValidDate } from '../../lib';

export function validateDateRange(
    start: string,
    end: FormDataEntryValue | null,
    allowSameDay: boolean,
) {
    if (!isValidDate(start)) return { start: 'Укажите корректную дату в формате ГГГГ-ММ-ДД.' };
    if (typeof end !== 'string' || !isValidDate(end))
        return { end: 'Укажите корректную дату в формате ГГГГ-ММ-ДД.' };
    if (end < start || (!allowSameDay && end === start))
        return { end: 'Дата возврата должна быть позже даты выдачи.' };
    return {};
}
