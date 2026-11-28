import { z } from 'zod';
import { requestMock } from '@/shared/api';
import { bookingSchema, checkoutOptionsSchema, type BookingInput } from '../model/booking';

export const bookingKeys = {
  history: (owner: string) => ['bookings', owner] as const,
  detail: (owner: string, id: string) => ['bookings', owner, id] as const,
};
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
export async function getBookings(token: string, signal?: AbortSignal) {
  return z
    .object({ items: z.array(bookingSchema) })
    .parse(
      await (
        await requestMock('/bookings', { headers: { Authorization: `Bearer ${token}` }, signal })
      ).json(),
    ).items;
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
