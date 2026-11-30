import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductDetail } from './product-detail';

const navigation = vi.hoisted(() => ({ query: '' }));
vi.mock('next/navigation', () => ({
    useSearchParams: () => new URLSearchParams(navigation.query),
    useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));

const product = {
    id: 'tent',
    name: 'Палатка',
    category: 'tents' as const,
    details: '2 места',
    dailyRate: 900,
    deposit: 3000,
    available: true,
    imageSrc: '/images/rental-equipment.png',
    characteristics: [{ label: 'Вместимость', value: '2 места' }],
    pickupAddress: 'ул. Лесная, 18',
};
const initialPeriod = { start: '2026-11-28', end: '2026-12-01' };

beforeEach(() => {
    navigation.query = '';
});
describe('ProductDetail period from the address', () => {
    it('renders the current URL period even when the initial server period is older', () => {
        navigation.query = 'start=2026-12-02&end=2026-12-08';
        const html = renderToStaticMarkup(
            <ProductDetail
                product={product}
                initialPeriod={initialPeriod}
                correctUrl={false}
                notices={[]}
            />,
        );
        expect(html).toContain('2–8 декабря');
        expect(html).toContain('6 дней');
        expect(html).toContain('5 400');
        expect(html).toContain('start=2026-12-02&amp;end=2026-12-08');
        expect(html).not.toContain('28 ноября');
    });
    it('uses the server fallback for an invalid incoming period', () => {
        navigation.query = 'start=2026-02-29&end=22026-12-01';
        const html = renderToStaticMarkup(
            <ProductDetail
                product={product}
                initialPeriod={initialPeriod}
                correctUrl
                notices={[]}
            />,
        );
        expect(html).toContain('28 ноября');
        expect(html).toContain('3 дня');
    });
});
