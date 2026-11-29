import { describe, expect, it } from 'vitest';
import { checkoutOptionsSchema } from './booking';

describe('checkoutOptionsSchema', () => {
    const options = {
        pickup: { address: 'ул. Лесная, 18', pickupTime: '10:00' },
        services: [],
    };

    it('принимает настройки без неподтверждённого времени возврата', () => {
        expect(checkoutOptionsSchema.parse(options)).toEqual(options);
    });

    it('читает ранее сохранённый ответ с лишним полем времени возврата', () => {
        const oldOptions = { ...options, pickup: { ...options.pickup, returnTime: '18:00' } };
        expect(checkoutOptionsSchema.parse(oldOptions)).toEqual(options);
    });
});
