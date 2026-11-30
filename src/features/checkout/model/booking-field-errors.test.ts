import { expect, it } from 'vitest';
import { bookingFieldErrors } from './booking-field-errors';
it('извлекает ошибки контактов и безопасно обрабатывает неизвестное тело', () => {
    expect(
        bookingFieldErrors({
            properties: { contacts: { properties: { phone: { errors: ['invalid'] } } } },
        }),
    ).toEqual({ name: undefined, phone: 'Проверьте телефон' });
    expect(bookingFieldErrors(null)).toEqual({ name: undefined, phone: undefined });
});
