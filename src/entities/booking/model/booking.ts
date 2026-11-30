import { z } from 'zod';

const service = z.object({
    id: z.enum(['insurance', 'cleaning']),
    name: z.string(),
    price: z.number().nonnegative(),
});
const pickup = z.object({ address: z.string(), pickupTime: z.string() });
const historyStatus = z.enum(['confirmed', 'completed', 'cancelled']);
const period = z.object({ start: z.iso.date(), end: z.iso.date() });
const preview = z.object({ name: z.string(), imageSrc: z.string().nullish() });

export const checkoutOptionsSchema = z.object({ pickup, services: z.array(service) });
export const bookingSchema = z.object({
    id: z.string(),
    number: z.string(),
    createdAt: z.iso.datetime({ offset: true }),
    status: z.enum(['pending-payment', 'paid']),
    historyStatus: historyStatus.optional(),
    items: z.array(
        preview.extend({
            id: z.string(),
            category: z.string(),
            dailyRate: z.number(),
            deposit: z.number(),
            quantity: z.number().int().positive(),
        }),
    ),
    period,
    contacts: z.object({ name: z.string(), phone: z.string() }),
    pickup: pickup.extend({ returnTime: z.string().optional() }),
    services: z.array(service),
    totals: z.object({
        days: z.number(),
        rental: z.number(),
        deposit: z.number(),
        services: z.number(),
        total: z.number(),
    }),
});
export const bookingHistorySchema = z.object({
    items: z.array(
        bookingSchema.pick({ id: true, number: true, createdAt: true, period: true }).extend({
            historyStatus,
            items: z.array(preview),
            totals: z.object({ total: z.number() }),
        }),
    ),
});
export type Booking = z.infer<typeof bookingSchema>;
export type BookingHistoryItem = z.infer<typeof bookingHistorySchema>['items'][number];
export type BookingHistoryStatus = z.infer<typeof historyStatus>;
export const bookingStatusLabels = {
    confirmed: 'Подтверждено',
    completed: 'Завершено',
    cancelled: 'Отменено',
} satisfies Record<BookingHistoryStatus, string>;
export type CheckoutOptions = z.infer<typeof checkoutOptionsSchema>;
export type BookingInput = {
    items: { productId: string; quantity: number }[];
    period: { start: string; end: string };
    contacts: { name: string; phone: string };
    serviceIds: ('insurance' | 'cleaning')[];
};
