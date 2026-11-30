import { describe, expect, it, vi } from 'vitest';
import { GET, POST } from './route';

function request(method: 'GET' | 'POST', path: string, headers?: HeadersInit, body?: unknown) {
    const url = new URL(`http://localhost/api/mock/${path}`);
    const context = {
        params: Promise.resolve({ path: url.pathname.slice('/api/mock/'.length).split('/') }),
    };
    return (method === 'GET' ? GET : POST)(
        new Request(url, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
        }),
        context,
    );
}

async function login(email = `${crypto.randomUUID()}@example.com`) {
    const response = await request('POST', 'session/login', undefined, {
        email,
        password: 'password',
    });
    const { token } = await response.json();
    return { Authorization: `Bearer ${token}` };
}

describe('rental HTTP mock', () => {
    it('serves the public catalog list when running the production build', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        try {
            expect((await request('GET', 'products')).status).toBe(200);
            expect((await request('GET', 'products/tent')).status).toBe(200);
            expect((await request('GET', 'products/unknown')).status).toBe(404);
            expect((await request('GET', 'bookings')).status).toBe(404);
            expect((await request('POST', 'session/login')).status).toBe(404);
        } finally {
            vi.unstubAllEnvs();
        }
    });
    it('serves sorted and paginated catalog fixtures and returns 404 for unknown products', async () => {
        const response = await request('GET', 'products?available=true&sort=price-asc&page=2');
        expect(await response.json()).toMatchObject({
            items: [{ id: 'sup' }],
            page: 2,
            pageSize: 2,
            total: 3,
        });
        const empty = await request('GET', 'products?category=gear&minPrice=1000');
        expect(await empty.json()).toMatchObject({ items: [], total: 0 });
        expect((await request('GET', 'products/unknown')).status).toBe(404);
    });

    it('includes characteristics and pickup address in product details', async () => {
        const response = await request('GET', 'products/backpack');
        expect(await response.json()).toMatchObject({
            id: 'backpack',
            dailyRate: 400,
            deposit: 1500,
            pickupAddress: 'ул. Лесная, 18',
            characteristics: [
                { label: 'Вес', value: '1,4 кг' },
                { label: 'Объём', value: '45 л' },
                { label: 'Водостойкость чехла', value: '5 000 мм' },
            ],
        });
    });

    it('counts available positions by category and matches both price bounds', async () => {
        const gear = await request('GET', 'products?category=gear');
        const availableGear = await request('GET', 'products?category=gear&available=true');
        const priceRange = await request('GET', 'products?minPrice=1200&maxPrice=1700');

        expect(await gear.json()).toMatchObject({ total: 2 });
        expect(await availableGear.json()).toMatchObject({ total: 1 });
        expect(await priceRange.json()).toMatchObject({ total: 1, items: [{ id: 'sup' }] });
    });

    it('returns 401 for missing or simulated expired sessions and allows a retry after refresh', async () => {
        expect((await request('GET', 'bookings')).status).toBe(401);
        const headers = await login();
        const expired = await request('GET', 'bookings', {
            ...headers,
            'x-mock-scenario': 'expired-session',
        });
        expect(expired.status).toBe(401);
        expect(await expired.json()).toEqual({ code: 'SESSION_EXPIRED' });
        expect((await request('POST', 'session/refresh', headers)).status).toBe(200);
        expect((await request('GET', 'bookings', headers)).status).toBe(200);
    });

    it('identifies unavailable items, retries payment on the same booking and keeps history session-scoped', async () => {
        const headers = { ...(await login()), 'Idempotency-Key': 'cart-1' };
        const period = { start: '2026-09-14', end: '2026-09-17' };
        const contacts = { name: 'Иван', phone: '+7 900 123 45 67' };
        const tent = { productId: 'tent', quantity: 1 };
        const sup = { productId: 'sup', quantity: 1 };
        const conflict = await request(
            'POST',
            'bookings',
            { ...headers, 'x-mock-scenario': 'availability-conflict' },
            { items: [tent, sup], period, contacts, serviceIds: [] },
        );
        expect(conflict.status).toBe(409);
        expect(await conflict.json()).toEqual({
            code: 'AVAILABILITY_CONFLICT',
            unavailableProductIds: ['tent'],
        });

        const body = { items: [sup], period, contacts, serviceIds: [] };
        const created = await request('POST', 'bookings', headers, body);
        expect(created.status).toBe(201);
        const booking = await created.json();
        const duplicate = await request('POST', 'bookings', headers, body);
        expect(await duplicate.json()).toEqual(booking);
        expect(
            (await request('POST', 'bookings', headers, { ...body, items: [tent] })).status,
        ).toBe(409);
        expect(
            (
                await request('POST', 'bookings', headers, {
                    ...body,
                    items: [{ ...sup, quantity: 0 }],
                })
            ).status,
        ).toBe(400);

        const payment = `bookings/${booking.id}/payment`;
        const failed = await request('POST', payment, {
            ...headers,
            'x-mock-scenario': 'payment-failed',
        });
        expect(failed.status).toBe(402);
        expect(await failed.json()).toEqual({ code: 'PAYMENT_FAILED' });
        expect(await (await request('GET', 'bookings', headers)).json()).toEqual({ items: [] });

        const retry = await request('POST', payment, headers);
        const paid = { ...booking, status: 'paid' };
        expect(await retry.json()).toEqual(paid);
        expect(await (await request('POST', payment, headers)).json()).toEqual(paid);
        expect(await (await request('GET', 'bookings', headers)).json()).toEqual({ items: [paid] });
        expect(await (await request('GET', 'bookings', await login())).json()).toEqual({
            items: [],
        });
    });
});

describe('session identity', () => {
    it('returns the same user when a token is verified and rejects an unknown token', async () => {
        const loginResponse = await request('POST', 'session/login', undefined, {
            email: 'identity@example.com',
            password: 'password',
        });
        const session = await loginResponse.json();
        expect(session).toMatchObject({
            token: expect.any(String),
            user: { id: expect.any(String), name: expect.any(String), surname: expect.any(String) },
        });
        const verified = await request('POST', 'session/refresh', {
            Authorization: `Bearer ${session.token}`,
        });
        expect(await verified.json()).toEqual(session);
        const rejected = await request('POST', 'session/refresh', {
            Authorization: 'Bearer unknown',
        });
        expect(rejected.status).toBe(401);
    });

    it('сохраняет снимок и безопасный повтор после повторного входа владельца', async () => {
        const email = `${crypto.randomUUID()}@example.com`;
        const headers = { ...(await login(email)), 'Idempotency-Key': 'same-attempt' };
        const body = {
            items: [
                { productId: 'tent', quantity: 2 },
                { productId: 'backpack', quantity: 1 },
            ],
            period: { start: '2026-09-14', end: '2026-09-17' },
            contacts: { name: 'Иван', phone: '+7 900 123 45 67' },
            serviceIds: ['insurance', 'cleaning'],
        };
        const created = await (await request('POST', 'bookings', headers, body)).json();
        expect(created).toMatchObject({
            number: expect.stringMatching(/^NR-/),
            status: 'pending-payment',
            pickup: { address: 'ул. Лесная, 18', pickupTime: '10:00' },
            totals: { days: 3, rental: 6600, deposit: 7500, services: 640, total: 14740 },
        });
        expect(created.pickup).not.toHaveProperty('returnTime');
        const renewed = { ...(await login(email)), 'Idempotency-Key': 'same-attempt' };
        expect(await (await request('POST', 'bookings', renewed, body)).json()).toEqual(created);
        expect(
            (await request('POST', 'session/login', undefined, { email, password: 'wrong' }))
                .status,
        ).toBe(401);
        const other = await login();
        expect((await request('GET', `bookings/${created.id}`, other)).status).toBe(404);
        expect((await request('POST', `bookings/${created.id}/payment`, other)).status).toBe(404);
        const paid = await (
            await request('POST', `bookings/${created.id}/payment`, renewed)
        ).json();
        expect(paid.status).toBe('paid');
        expect(
            await (await request('POST', `bookings/${created.id}/payment`, renewed)).json(),
        ).toEqual(paid);
        expect(await (await request('GET', `bookings/${created.id}`, renewed)).json()).toEqual(
            paid,
        );
    });
});
