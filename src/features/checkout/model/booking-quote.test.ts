import { expect, it } from 'vitest';
import { quoteTotalsMatch } from './booking-quote';
import type { CheckoutQuote } from './attempt';
it('сравнивает все строки стоимости, а не только итог', () => {
    const quote: CheckoutQuote = {
        items: [],
        services: [],
        totals: { rental: 100, services: 0, deposit: 50, total: 150 },
    };
    expect(quoteTotalsMatch(quote, { ...quote, totals: { ...quote.totals } })).toBe(true);
    expect(
        quoteTotalsMatch(quote, {
            ...quote,
            totals: { ...quote.totals, rental: 50, deposit: 100 },
        }),
    ).toBe(false);
});
