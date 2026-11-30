import { expect, it } from 'vitest';
import {
    dateRangeSchema,
    rentalAmountsSchema,
    rentalContactSchema,
    rentalItemSelectionSchema,
    rentalPeriodSchema,
    rentalTotalsSchema,
} from './rental-order';

it('проверяет даты и требует более позднего возврата при оформлении', () => {
    const dates = { start: '2028-02-29', end: '2028-03-01' };
    const sameDay = { ...dates, end: dates.start };
    expect(rentalPeriodSchema.parse(dates)).toEqual(dates);
    expect(dateRangeSchema.parse(sameDay)).toEqual(sameDay);
    expect(rentalPeriodSchema.safeParse(sameDay).success).toBe(false);
    expect(rentalPeriodSchema.safeParse({ start: dates.end, end: dates.start }).success).toBe(
        false,
    );
    expect(dateRangeSchema.safeParse({ ...dates, start: '2027-02-29' }).success).toBe(false);
});

it('проверяет идентификатор и безопасное целое количество позиции', () => {
    const item = { productId: 'tent', quantity: 2 };
    expect(rentalItemSelectionSchema.parse(item)).toEqual(item);
    expect(rentalItemSelectionSchema.safeParse({ ...item, productId: '' }).success).toBe(false);
    for (const quantity of [0, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
        expect(rentalItemSelectionSchema.safeParse({ ...item, quantity }).success).toBe(false);
    }
});

it('читает денежные поля и требует длительность в полном расчёте', () => {
    const amounts = { rental: 1000, deposit: 500, services: 0, total: 1500 };
    expect(rentalAmountsSchema.parse(amounts)).toEqual(amounts);
    expect(rentalTotalsSchema.parse({ ...amounts, days: 2 })).toEqual({ ...amounts, days: 2 });
    expect(rentalTotalsSchema.safeParse(amounts).success).toBe(false);
});

it('читает контактные данные снимка как строки', () => {
    const contact = { name: 'Иван', phone: '+7 900 123 45 67' };
    expect(rentalContactSchema.parse(contact)).toEqual(contact);
    expect(rentalContactSchema.safeParse({ ...contact, phone: 79001234567 }).success).toBe(false);
});
