import { z } from 'zod';

export const productCategorySchema = z.enum(['tents', 'sup', 'gear']);
export type ProductCategory = z.infer<typeof productCategorySchema>;

export const catalogProductSchema = z.object({
    id: z.string(),
    name: z.string(),
    category: productCategorySchema,
    details: z.string(),
    dailyRate: z.number().nonnegative(),
    deposit: z.number().nonnegative(),
    available: z.boolean(),
    imageSrc: z.string(),
});
