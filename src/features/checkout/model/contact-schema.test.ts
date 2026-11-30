import { expect, it } from 'vitest';
import { contactSchema } from './contact-schema';
it('проверяет имя и телефон', () => {
    expect(contactSchema.safeParse({ name: ' Иван ', phone: '+7 (900) 123-45-67' }).success).toBe(
        true,
    );
    for (const phone of ['123456', '1234567890123456', '123x4567'])
        expect(contactSchema.safeParse({ name: 'Иван', phone }).success).toBe(false);
    expect(contactSchema.safeParse({ name: ' ', phone: '1234567' }).success).toBe(false);
});
