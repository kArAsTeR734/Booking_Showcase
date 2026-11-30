import { z } from 'zod';
export const contactSchema = z.object({
    name: z.string().trim().min(1, 'Укажите имя'),
    phone: z
        .string()
        .regex(/^\+?[\d ()-]+$/, 'Укажите корректный телефон')
        .refine((value) => {
            const digits = value.replace(/\D/g, '').length;
            return digits >= 7 && digits <= 15;
        }, 'Укажите от 7 до 15 цифр'),
});
