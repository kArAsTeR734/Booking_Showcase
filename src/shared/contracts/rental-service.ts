import { z } from 'zod';

export const rentalServiceIdSchema = z.enum(['insurance', 'cleaning']);
export type RentalServiceId = z.infer<typeof rentalServiceIdSchema>;

export const rentalServiceSchema = z.object({
    id: rentalServiceIdSchema,
    name: z.string(),
    price: z.number().nonnegative(),
});
export type RentalService = z.infer<typeof rentalServiceSchema>;

export const rentalServiceNames = {
    insurance: 'Страховка',
    cleaning: 'Финальная чистка',
} satisfies Record<RentalServiceId, string>;
