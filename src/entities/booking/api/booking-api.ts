import { requestMock } from '@/shared/api';
import {
    bookingHistorySchema,
    bookingSchema,
    checkoutOptionsSchema,
    type BookingInput,
} from '../model/booking';

export const bookingKeys = {
    owner: (owner: string) => ['bookings', owner] as const,
    list: (owner: string) => ['bookings', owner, 'list'] as const,
    detail: (owner: string, id: string) => ['bookings', owner, 'detail', id] as const,
};

export async function getBookingHistory(token: string, signal?: AbortSignal) {
    const response = await requestMock('/bookings', {
        headers: { Authorization: `Bearer ${token}` },
        signal,
    });
    return bookingHistorySchema.parse(await response.json()).items;
}

export async function cancelBooking(token: string, id: string, signal?: AbortSignal) {
    const response = await requestMock(`/bookings/${encodeURIComponent(id)}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        signal,
    });
    return bookingSchema.parse(await response.json());
}
export async function getCheckoutOptions(signal?: AbortSignal) {
    return checkoutOptionsSchema.parse(
        await (await requestMock('/checkout-options', { signal })).json(),
    );
}
export async function getBooking(token: string, id: string, signal?: AbortSignal) {
    return bookingSchema.parse(
        await (
            await requestMock(`/bookings/${encodeURIComponent(id)}`, {
                headers: { Authorization: `Bearer ${token}` },
                signal,
            })
        ).json(),
    );
}
export async function createBooking(token: string, key: string, body: BookingInput) {
    return bookingSchema.parse(
        await (
            await requestMock('/bookings', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Idempotency-Key': key,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(body),
            })
        ).json(),
    );
}
export async function payBooking(token: string, id: string) {
    return bookingSchema.parse(
        await (
            await requestMock(`/bookings/${encodeURIComponent(id)}/payment`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
            })
        ).json(),
    );
}
