import { expect, it } from 'vitest';
import { getSafeReturnTo, requiresBookingSession, ROUTES } from './routes';

it('builds a product URL with one encoded path segment', () => {
    expect(ROUTES.product('tent')).toBe('/product/tent');
    expect(ROUTES.product('a/b?')).toBe('/product/a%2Fb%3F');
});

it('разрешает возврат только на поддерживаемые защищённые маршруты', () => {
    expect(getSafeReturnTo('/card/checkout')).toBe('/card/checkout');
    expect(getSafeReturnTo('/booking-history')).toBe('/booking-history');
    expect(ROUTES.bookingDetail('abc_123-4')).toBe('/booking-history/abc_123-4');
    expect(getSafeReturnTo('/booking-history/abc_123-4')).toBe('/booking-history/abc_123-4');
    expect(getSafeReturnTo('/card/success/abc-123')).toBe('/card/success/abc-123');
    for (const value of [
        undefined,
        '',
        '//example.com',
        '/card',
        '/card/success/a/b',
        '/card/checkout?x=1',
        '/card/success/%2F',
        'https://example.com/booking-history/abc',
        '/booking-history/',
        '/booking-history/a/b',
        '/booking-history/%2F',
        '/booking-history/..',
        '/booking-history/abc?status=cancelled',
        '/booking-history/abc#item',
        '/booking-history/abc\n',
    ]) {
        expect(getSafeReturnTo(value)).toBe('/');
    }
});

it('защищает историю и любой одиночный сегмент её динамического маршрута', () => {
    expect(requiresBookingSession(ROUTES.bookingHistory)).toBe(true);
    expect(requiresBookingSession(ROUTES.bookingDetail('abc'))).toBe(true);
    expect(requiresBookingSession(ROUTES.bookingDetail('a/b'))).toBe(true);
    expect(requiresBookingSession(ROUTES.bookingSuccess('abc'))).toBe(true);
    expect(requiresBookingSession('/booking-history/a/b')).toBe(false);
    expect(requiresBookingSession(ROUTES.catalog)).toBe(false);
});
