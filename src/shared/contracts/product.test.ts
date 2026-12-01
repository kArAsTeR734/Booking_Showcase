import { expect, it } from 'vitest';
import { catalogProductSchema } from './product';

const product = {
    id: 'tent',
    name: 'Палатка',
    category: 'tents',
    details: '2 места',
    dailyRate: 900,
    deposit: 3000,
    available: true,
    imageSrc: '/images/tent.png',
};

it('читает товар каталога, включая запись без ссылки на изображение', () => {
    expect(catalogProductSchema.parse(product)).toEqual(product);
    const withoutImage = { ...product, imageSrc: '' };
    expect(catalogProductSchema.parse(withoutImage)).toEqual(withoutImage);
});

it('отклоняет неизвестную категорию и отрицательный залог', () => {
    expect(catalogProductSchema.safeParse({ ...product, category: 'unknown' }).success).toBe(false);
    expect(catalogProductSchema.safeParse({ ...product, deposit: -1 }).success).toBe(false);
});
