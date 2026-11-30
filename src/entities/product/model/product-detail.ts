import { z } from 'zod';
import { catalogProductSchema } from '@/shared/contracts';

export const productDetailSchema = catalogProductSchema.extend({
    id: catalogProductSchema.shape.id.min(1),
    name: catalogProductSchema.shape.name.min(1),
    imageSrc: catalogProductSchema.shape.imageSrc.min(1),
    characteristics: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })),
    pickupAddress: z.string().min(1),
});
export type ProductDetail = z.infer<typeof productDetailSchema>;
