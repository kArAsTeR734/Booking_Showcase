export const ROUTES = {
    catalog: '/',
    auth: '/auth',
    cart: '/card',
    checkout: '/card/checkout',
    bookingSuccess: (id: string) => `/card/success/${encodeURIComponent(id)}`,
    product: (id: string) => `/product/${encodeURIComponent(id)}`,
    bookingHistory: '/booking-history',
    pickup: '/booking',
} as const;

export function getSafeReturnTo(value: string | null | undefined): string {
    if (value === ROUTES.checkout || value === ROUTES.bookingHistory) return value;
    if (value && /^\/card\/success\/[A-Za-z0-9_-]+$/.test(value)) return value;
    return ROUTES.catalog;
}
