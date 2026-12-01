import { describe, expect, it } from 'vitest';
import { bookingHistorySchema, bookingSchema, checkoutOptionsSchema } from './booking';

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

describe('схемы истории', () => {
    const snapshot = {
        id: 'booking-id',
        number: 'NR-1',
        status: 'paid',
        historyStatus: 'confirmed',
        createdAt: '2026-09-01T12:00:00+03:00',
        items: [
            {
                id: 'tent',
                category: 'tents',
                name: 'Палатка',
                dailyRate: 500,
                deposit: 1000,
                quantity: 1,
                imageSrc: null,
            },
        ],
        period: { start: '2026-09-14', end: '2026-09-17' },
        contacts: { name: 'Клиент', phone: '+7 900 123 45 67' },
        pickup: { address: 'ул. Лесная, 18', pickupTime: '10:00', returnTime: '18:00' },
        services: [],
        totals: { days: 3, rental: 1500, deposit: 1000, services: 0, total: 2500 },
    };

    it('сохраняет время возврата, если оно входит в снимок брони', () => {
        expect(bookingSchema.parse(snapshot)).toEqual(snapshot);
    });

    it('проверяет статус и дату создания, оставляя только данные для карточки', () => {
        expect(bookingHistorySchema.parse({ items: [snapshot] }).items[0]).toEqual({
            id: snapshot.id,
            number: snapshot.number,
            createdAt: snapshot.createdAt,
            period: snapshot.period,
            historyStatus: 'confirmed',
            items: [{ name: 'Палатка', imageSrc: null }],
            totals: { total: 2500 },
        });
        expect(
            bookingHistorySchema.safeParse({ items: [{ ...snapshot, historyStatus: undefined }] })
                .success,
        ).toBe(false);
        expect(
            bookingHistorySchema.safeParse({ items: [{ ...snapshot, createdAt: '2026-09-01' }] })
                .success,
        ).toBe(false);
    });
});
