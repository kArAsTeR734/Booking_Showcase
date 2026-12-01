import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
    getAttemptSnapshot,
    matchesCart,
    parseAttempt,
    readAttempt,
    removeAttempt,
    saveAttempt,
    type Attempt,
} from './attempt';

const body: Attempt['body'] = {
    period: { start: '2026-09-14', end: '2026-09-17' },
    items: [{ productId: 'tent', quantity: 1 }],
    serviceIds: [],
    contacts: { name: 'Иван', phone: '1234567' },
};
const attempt: Attempt = { owner: 'owner-a', key: 'key-a', body, paid: false };

beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => data.set(key, value),
        removeItem: (key: string) => data.delete(key),
    });
    vi.stubGlobal('window', { dispatchEvent: vi.fn() });
});
afterEach(() => vi.unstubAllGlobals());

it('сравнивает корзину со снимком до очистки', () => {
    expect(matchesCart(attempt, body)).toBe(true);
    expect(matchesCart(attempt, { ...body, items: [{ productId: 'tent', quantity: 2 }] })).toBe(
        false,
    );
});
it('восстанавливает только корректную запись попытки', () => {
    expect(parseAttempt(JSON.stringify(attempt))).toEqual(attempt);
    expect(parseAttempt('{broken')).toBeNull();
    expect(parseAttempt(JSON.stringify({ ...attempt, body: { ...body, items: [] } }))).toBeNull();
});

it('сохраняет название и цену услуг из сохранённого расчёта и проверяет итог', () => {
    const quote: NonNullable<Attempt['quote']> = {
        items: [{ ...body.items[0], name: 'Палатка' }],
        services: [{ id: 'insurance', name: 'Сохранённое название', price: 390 }],
        totals: { rental: 900, deposit: 1000, services: 390, total: 2290 },
    };
    const quoted: Attempt = {
        ...attempt,
        body: { ...body, serviceIds: ['insurance'] },
        quote,
    };
    expect(parseAttempt(JSON.stringify(quoted))).toEqual(quoted);
    expect(
        parseAttempt(
            JSON.stringify({
                ...quoted,
                quote: { ...quote, totals: { ...quote.totals, total: -1 } },
            }),
        ),
    ).toBeNull();
    expect(
        parseAttempt(
            JSON.stringify({ ...quoted, body: { ...quoted.body, serviceIds: ['unknown'] } }),
        ),
    ).toBeNull();
});
it('сохраняет попытки владельцев отдельно и удаляет только указанную попытку', () => {
    const second: Attempt = { ...attempt, owner: 'owner-b', key: 'key-b' };
    saveAttempt(attempt);
    saveAttempt(second);
    expect(readAttempt('owner-a')).toEqual(attempt);
    expect(readAttempt('owner-b')).toEqual(second);
    removeAttempt('owner-a', 'wrong-key');
    expect(readAttempt('owner-a')).toEqual(attempt);
    removeAttempt('owner-b', 'key-b');
    expect(readAttempt('owner-b')).toBeNull();
    expect(readAttempt('owner-a')).toEqual(attempt);
});
it('восстанавливает старый формат только владельцу и переносит при сохранении', () => {
    sessionStorage.setItem('rental-checkout-attempt', JSON.stringify(attempt));
    expect(getAttemptSnapshot('owner-b')).toBeNull();
    saveAttempt({ ...attempt, owner: 'owner-b', key: 'key-b' });
    expect(readAttempt('owner-a')).toEqual(attempt);
    saveAttempt({ ...attempt, id: 'booking-a' });
    expect(sessionStorage.getItem('rental-checkout-attempt')).toBeNull();
    expect(readAttempt('owner-a')).toMatchObject({ id: 'booking-a' });
    expect(readAttempt('owner-b')).toMatchObject({ key: 'key-b' });
});
