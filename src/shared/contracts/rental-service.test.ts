import { expect, it } from 'vitest';
import { rentalServiceIdSchema, rentalServiceNames, rentalServiceSchema } from './rental-service';

it('разбирает услуги с сохранённым названием и ценой, включая нулевую цену', () => {
    for (const id of rentalServiceIdSchema.options) {
        expect(rentalServiceNames[id]).toBeTruthy();
        const service = { id, name: 'Название из снимка', price: 0 };
        expect(rentalServiceSchema.parse(service)).toEqual(service);
    }
});

it('отклоняет неизвестную услугу и отрицательную цену', () => {
    const service = { id: 'insurance', name: 'Страховка', price: 390 };
    expect(rentalServiceSchema.safeParse({ ...service, id: 'unknown' }).success).toBe(false);
    expect(rentalServiceSchema.safeParse({ ...service, price: -1 }).success).toBe(false);
});
