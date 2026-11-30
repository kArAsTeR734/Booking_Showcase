import type { Booking } from '@/entities/booking';
import type { CheckoutQuote } from './attempt';

export function quoteFromBooking(booking: Booking): CheckoutQuote {
    return {
        items: booking.items.map(({ id, name, quantity }) => ({ productId: id, name, quantity })),
        services: booking.services,
        totals: {
            rental: booking.totals.rental,
            services: booking.totals.services,
            deposit: booking.totals.deposit,
            total: booking.totals.total,
        },
    };
}

export function quoteTotalsMatch(left: CheckoutQuote, right: CheckoutQuote) {
    return (
        left.totals.rental === right.totals.rental &&
        left.totals.services === right.totals.services &&
        left.totals.deposit === right.totals.deposit &&
        left.totals.total === right.totals.total
    );
}
