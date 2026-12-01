import { z } from 'zod';

export const dateRangeSchema = z.object({ start: z.iso.date(), end: z.iso.date() });
export type DateRange = z.infer<typeof dateRangeSchema>;

export const rentalPeriodSchema = dateRangeSchema.refine(({ start, end }) => start < end);

export const rentalItemSelectionSchema = z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive(),
});
export type RentalItemSelection = z.infer<typeof rentalItemSelectionSchema>;

export const rentalContactSchema = z.object({ name: z.string(), phone: z.string() });
export type RentalContact = z.infer<typeof rentalContactSchema>;

export const rentalAmountsSchema = z.object({
    rental: z.number(),
    deposit: z.number(),
    services: z.number(),
    total: z.number(),
});
export type RentalAmounts = z.infer<typeof rentalAmountsSchema>;

export const rentalTotalsSchema = rentalAmountsSchema.extend({ days: z.number() });
export type RentalTotals = z.infer<typeof rentalTotalsSchema>;
