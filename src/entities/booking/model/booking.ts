import { z } from 'zod';
import {
    dateRangeSchema,
    rentalContactSchema,
    rentalServiceSchema,
    rentalTotalsSchema,
    type DateRange,
    type RentalContact,
    type RentalItemSelection,
    type RentalServiceId,
} from '@/shared/contracts';

const pickup = z.object({ address: z.string(), pickupTime: z.string() });
const historyStatus = z.enum(['confirmed', 'completed', 'cancelled']);
const preview = z.object({ name: z.string(), imageSrc: z.string().nullish() });

export const checkoutOptionsSchema = z.object({ pickup, services: z.array(rentalServiceSchema) });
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
    period: dateRangeSchema,
    contacts: rentalContactSchema,
    pickup: pickup.extend({ returnTime: z.string().optional() }),
    services: z.array(rentalServiceSchema),
    totals: rentalTotalsSchema,
});
export const bookingHistorySchema = z.object({
    items: z.array(
        bookingSchema.pick({ id: true, number: true, createdAt: true, period: true }).extend({
            historyStatus,
            items: z.array(preview),
            totals: rentalTotalsSchema.pick({ total: true }),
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
    items: RentalItemSelection[];
    period: DateRange;
    contacts: RentalContact;
    serviceIds: RentalServiceId[];
};
