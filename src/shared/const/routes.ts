const bookingHistory = '/booking-history';
const historyDetailPath = /^\/booking-history\/[^/]+$/;
const historyDetailReturnTo = /^\/booking-history\/[A-Za-z0-9_-]+$/;
const bookingSuccessPath = /^\/card\/success\/[A-Za-z0-9_-]+$/;

export const ROUTES = {
    catalog: '/',
    auth: '/auth',
    cart: '/card',
    checkout: '/card/checkout',
    bookingSuccess: (id: string) => `/card/success/${encodeURIComponent(id)}`,
    product: (id: string) => `/product/${encodeURIComponent(id)}`,
    bookingHistory,
    bookingDetail: (id: string) => `${bookingHistory}/${encodeURIComponent(id)}`,
    pickup: '/booking',
} as const;

export function requiresBookingSession(pathname: string) {
    return (
        pathname === bookingHistory ||
        historyDetailPath.test(pathname) ||
        bookingSuccessPath.test(pathname)
    );
}

export function getSafeReturnTo(value: string | null | undefined): string {
    if (value === ROUTES.checkout || value === ROUTES.bookingHistory) return value;
    if (
        value &&
        (value.match(bookingSuccessPath)?.[0] === value ||
            value.match(historyDetailReturnTo)?.[0] === value)
    )
        return value;
    return ROUTES.catalog;
}
