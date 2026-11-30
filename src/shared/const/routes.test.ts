import { expect, it } from 'vitest';
import { getSafeReturnTo, ROUTES } from './routes';

it('builds a product URL with one encoded path segment', () => {
    expect(ROUTES.product('tent')).toBe('/product/tent');
    expect(ROUTES.product('a/b?')).toBe('/product/a%2Fb%3F');
});

it('разрешает возврат только на поддерживаемые защищённые маршруты', () => {
    expect(getSafeReturnTo('/card/checkout')).toBe('/card/checkout');
    expect(getSafeReturnTo('/booking-history')).toBe('/booking-history');
    expect(getSafeReturnTo('/card/success/abc-123')).toBe('/card/success/abc-123');
    for (const value of [
        undefined,
        '',
        '//example.com',
        '/card',
        '/card/success/a/b',
        '/card/checkout?x=1',
        '/card/success/%2F',
    ]) {
        expect(getSafeReturnTo(value)).toBe('/');
    }
});
