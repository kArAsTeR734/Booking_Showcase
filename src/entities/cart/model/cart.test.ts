import { beforeEach, describe, expect, it } from 'vitest';
import { parseStoredCart, rentalCost, useCart } from './cart';

const period = { start: '2026-09-14', end: '2026-09-17' };
beforeEach(() => useCart.setState({ period: null, items: [], serviceIds: [] }));
describe('cart', () => {
    it('combines quantities and counts items for one period', () => {
        expect(useCart.getState().add('backpack', period)).toBe(true);
        expect(useCart.getState().add('backpack', period)).toBe(true);
        expect(useCart.getState().add('tent', period)).toBe(true);
        expect(useCart.getState()).toMatchObject({
            period,
            items: [
                { productId: 'backpack', quantity: 2 },
                { productId: 'tent', quantity: 1 },
            ],
        });
    });
    it('does not modify the cart when periods differ', () => {
        useCart.getState().add('tent', period);
        expect(useCart.getState().add('backpack', { start: '2026-09-15', end: '2026-09-18' })).toBe(
            false,
        );
        expect(useCart.getState()).toMatchObject({
            period,
            items: [{ productId: 'tent', quantity: 1 }],
        });
    });
    it('calculates rent without deposit', () => expect(rentalCost(400, period)).toBe(1200));
    it('изменяет количество и период, очищает услуги после удаления последней строки', () => {
        const cart = useCart.getState();
        cart.add('tent', period);
        cart.setQuantity('tent', 2);
        cart.setQuantity('tent', 0);
        cart.setPeriod({ start: '2026-09-15', end: '2026-09-19' });
        cart.setService('insurance', true);
        expect(useCart.getState()).toMatchObject({
            items: [{ productId: 'tent', quantity: 2 }],
            period: { start: '2026-09-15', end: '2026-09-19' },
            serviceIds: ['insurance'],
        });
        cart.remove('tent');
        expect(useCart.getState()).toMatchObject({ items: [], period: null, serviceIds: [] });
    });
    it('восстанавливает старую запись без услуг', () => {
        expect(
            parseStoredCart({ period, items: [{ productId: 'tent', quantity: 2 }] }),
        ).toMatchObject({
            period,
            items: [{ productId: 'tent', quantity: 2 }],
            serviceIds: [],
        });
        expect(parseStoredCart({ period, items: [{ productId: 'tent', quantity: 0 }] })).toBeNull();
    });
});
