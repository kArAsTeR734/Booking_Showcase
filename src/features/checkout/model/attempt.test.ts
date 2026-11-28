import { expect, it } from 'vitest';
import { matchesCart, parseAttempt, type Attempt } from './attempt';
it('сравнивает корзину со снимком до очистки', () => {
  const body = {
    period: { start: '2026-09-14', end: '2026-09-17' },
    items: [{ productId: 'tent', quantity: 1 }],
    serviceIds: [] as ('insurance' | 'cleaning')[],
    contacts: { name: 'Иван', phone: '1234567' },
  };
  const attempt: Attempt = { owner: 'a', key: 'key', body, paid: false };
  expect(matchesCart(attempt, body)).toBe(true);
  expect(matchesCart(attempt, { ...body, items: [{ productId: 'tent', quantity: 2 }] })).toBe(
    false,
  );
});

it('восстанавливает только корректную запись попытки', () => {
  const attempt = {
    owner: 'owner',
    key: 'key',
    paid: false,
    body: {
      items: [{ productId: 'tent', quantity: 1 }],
      period: { start: '2026-09-14', end: '2026-09-17' },
      contacts: { name: 'Иван', phone: '1234567' },
      serviceIds: [],
    },
  };
  expect(parseAttempt(JSON.stringify(attempt))).toEqual(attempt);
  expect(parseAttempt('{broken')).toBeNull();
  expect(
    parseAttempt(JSON.stringify({ ...attempt, body: { ...attempt.body, items: [] } })),
  ).toBeNull();
});
