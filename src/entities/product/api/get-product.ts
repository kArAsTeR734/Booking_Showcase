import { requestMock } from '@/shared/api';
import { productDetailSchema } from '../model/product-detail';

export async function getProduct(id: string, signal?: AbortSignal, origin = '') {
    const response = await requestMock(
        `/products/${encodeURIComponent(id)}`,
        { signal, cache: 'no-store' },
        origin,
    );
    return productDetailSchema.parse(await response.json());
}
