import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { Attempt } from '../../model/attempt';
import { PendingCheckout } from './pending-checkout';

const attempt: Attempt = {
    owner: 'a',
    key: 'key',
    id: 'booking',
    paid: false,
    body: {
        items: [{ productId: 'tent', quantity: 2 }],
        period: { start: '2026-09-14', end: '2026-09-17' },
        contacts: { name: 'Иван', phone: '1234567' },
        serviceIds: ['insurance'],
    },
    quote: {
        items: [{ productId: 'tent', name: 'Палатка', quantity: 2 }],
        services: [{ id: 'insurance', name: 'Страховка', price: 390 }],
        totals: { rental: 5400, services: 390, deposit: 6000, total: 11790 },
    },
};
it('показывает сохранённые товары, контакты, услуги и итог попытки', () => {
    const html = renderToStaticMarkup(
        <PendingCheckout attempt={attempt} isPending={false} message="" onRetry={() => {}} />,
    );
    expect(html).toContain('Палатка');
    expect(html).toContain('Иван');
    expect(html).toContain('Страховка');
    expect(html.replace(/\s/g, '')).toContain('11790');
    expect(html).toContain('Повторить оплату');
});
it('предлагает восстановить старую попытку без суммы до оплаты', () => {
    const html = renderToStaticMarkup(
        <PendingCheckout
            attempt={{ ...attempt, quote: undefined }}
            isPending={false}
            message=""
            onRetry={() => {}}
        />,
    );
    expect(html).toContain('Восстановить данные брони');
    expect(html).not.toContain('Повторить оплату');
});
