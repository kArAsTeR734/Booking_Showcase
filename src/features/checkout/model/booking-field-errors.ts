import { z } from 'zod';
const errorTree = z.object({
    properties: z
        .object({
            contacts: z
                .object({
                    properties: z
                        .object({
                            name: z.object({ errors: z.array(z.string()) }).optional(),
                            phone: z.object({ errors: z.array(z.string()) }).optional(),
                        })
                        .optional(),
                })
                .optional(),
            period: z.unknown().optional(),
            items: z.unknown().optional(),
        })
        .optional(),
});
export function bookingFieldErrors(value: unknown): { name?: string; phone?: string } {
    const fields = errorTree.safeParse(value);
    const contacts = fields.success ? fields.data.properties?.contacts?.properties : undefined;
    return {
        name: contacts?.name?.errors.length ? 'Проверьте имя' : undefined,
        phone: contacts?.phone?.errors.length ? 'Проверьте телефон' : undefined,
    };
}
