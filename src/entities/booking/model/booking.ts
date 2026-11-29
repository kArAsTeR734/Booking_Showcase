import { z } from 'zod';

const service = z.object({
    id: z.enum(['insurance', 'cleaning']),
    name: z.string(),
    price: z.number().nonnegative(),
});
const pickup = z.object({ address: z.string(), pickupTime: z.string() });
export const checkoutOptionsSchema = z.object({ pickup, services: z.array(service) });
export const bookingSchema = z.object({
    id: z.string(),
    number: z.string(),
    status: z.enum(['pending-payment', 'paid']),
    items: z.array(
        z.object({
            id: z.string(),
            name: z.string(),
            category: z.string(),
            imageSrc: z.string(),
            dailyRate: z.number(),
            deposit: z.number(),
            quantity: z.number().int().positive(),
        }),
    ),
    period: z.object({ start: z.iso.date(), end: z.iso.date() }),
    contacts: z.object({ name: z.string(), phone: z.string() }),
    pickup,
    services: z.array(service),
    totals: z.object({
        days: z.number(),
        rental: z.number(),
        deposit: z.number(),
        services: z.number(),
        total: z.number(),
    }),
});
export type Booking = z.infer<typeof bookingSchema>;
export type CheckoutOptions = z.infer<typeof checkoutOptionsSchema>;
export type BookingInput = {
    items: { productId: string; quantity: number }[];
    period: { start: string; end: string };
    contacts: { name: string; phone: string };
    serviceIds: ('insurance' | 'cleaning')[];
};
