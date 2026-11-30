import { expect, it } from 'vitest';
import { calculateCart } from './calculate-cart';

it('считает аренду за дни и единицы, а услуги один раз', () => {
    const period = { start: '2026-09-14', end: '2026-09-17' };
    const items = [
        { dailyRate: 900, deposit: 3000, quantity: 2 },
        { dailyRate: 400, deposit: 1500, quantity: 1 },
    ];
    expect(calculateCart(period, items, [])).toEqual({
        days: 3,
        rental: 6600,
        deposit: 7500,
        services: 0,
        total: 14100,
    });
    expect(calculateCart(period, items, [{ price: 390 }, { price: 250 }]).total).toBe(14740);
});
