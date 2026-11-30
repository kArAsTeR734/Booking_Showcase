import { afterEach, expect, it, vi } from 'vitest';
import { getProduct } from './get-product';

afterEach(() => vi.unstubAllGlobals());
it('передаёт signal и проверяет контракт товара', async () => {
    const data = {
        id: 'tent',
        name: 'Палатка',
        category: 'tents',
        details: '2 места',
        dailyRate: 900,
        deposit: 3000,
        available: true,
        imageSrc: '/image.png',
        characteristics: [],
        pickupAddress: 'Адрес',
    };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(data));
    vi.stubGlobal('fetch', fetchMock);
    const signal = new AbortController().signal;
    expect(await getProduct('tent', signal)).toEqual(data);
    expect(fetchMock).toHaveBeenCalledWith('/api/mock/products/tent', {
        signal,
        cache: 'no-store',
    });
});
it('отклоняет некорректный ответ', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ id: 'tent' })));
    await expect(getProduct('tent')).rejects.toThrow();
});
