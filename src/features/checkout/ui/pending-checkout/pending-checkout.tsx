'use client';

import { formatDateRange, rubles } from '@/shared/lib';
import { Button, PriceBreakdownRow } from '@/shared/ui';
import type { Attempt } from '../../model/attempt';
import styles from './pending-checkout.module.css';

const serviceNames = { insurance: 'Страховка', cleaning: 'Финальная чистка' } as const;

export function PendingCheckout({
    attempt,
    isPending,
    message,
    onRetry,
}: {
    attempt: Attempt;
    isPending: boolean;
    message: string;
    onRetry: () => void;
}) {
    const { body, quote } = attempt;
    return (
        <section className={styles.panel} aria-labelledby="pending-checkout-title">
            <h2 id="pending-checkout-title">Незавершённое бронирование</h2>
            <p>
                Проверьте данные сохранённой попытки. Текущая корзина может отличаться от этого
                заказа.
            </p>
            <p>
                <strong>Период:</strong> {formatDateRange(body.period)}
            </p>
            <p>
                <strong>Контакты:</strong> {body.contacts.name}, {body.contacts.phone}
            </p>
            <h3>Снаряжение</h3>
            <ul>
                {(
                    quote?.items ?? body.items.map((item) => ({ ...item, name: item.productId }))
                ).map((item) => (
                    <li key={item.productId}>
                        {item.name} · {item.quantity} ед.
                    </li>
                ))}
            </ul>
            {quote ? (
                <>
                    <h3>Дополнительные услуги</h3>
                    {quote.services.length ? (
                        <ul>
                            {quote.services.map((service) => (
                                <li key={service.id}>
                                    {service.name} · {rubles(service.price)}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p>Не выбраны</p>
                    )}
                    <dl className={styles.totals}>
                        <PriceBreakdownRow label="Аренда" value={rubles(quote.totals.rental)} />
                        <PriceBreakdownRow label="Услуги" value={rubles(quote.totals.services)} />
                        <PriceBreakdownRow
                            label="Возвратный залог"
                            value={rubles(quote.totals.deposit)}
                        />
                        <PriceBreakdownRow label="Итого" value={rubles(quote.totals.total)} />
                    </dl>
                </>
            ) : (
                <>
                    <h3>Дополнительные услуги</h3>
                    {body.serviceIds.length ? (
                        <ul>
                            {body.serviceIds.map((id) => (
                                <li key={id}>{serviceNames[id]}</li>
                            ))}
                        </ul>
                    ) : (
                        <p>Не выбраны</p>
                    )}
                    <p>
                        Для сохранённой попытки сумма не найдена. Восстановите данные брони, чтобы
                        проверить её перед оплатой.
                    </p>
                </>
            )}
            {message ? <p role="alert">{message}</p> : null}
            <Button variant="secondary" disabled={isPending} onClick={onRetry}>
                {isPending
                    ? 'Восстанавливаем…'
                    : !quote
                      ? 'Восстановить данные брони'
                      : attempt.id
                        ? 'Повторить оплату'
                        : 'Повторить подтверждение'}
            </Button>
        </section>
    );
}
