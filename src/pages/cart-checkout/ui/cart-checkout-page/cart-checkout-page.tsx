'use client';

import { useQueries, useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { getCheckoutOptions } from '@/entities/booking';
import { calculateCart, useCart } from '@/entities/cart';
import { getProduct } from '@/entities/product';
import { useSessionStore } from '@/entities/user';
import { ROUTES } from '@/shared/const';
import { MockApiError } from '@/shared/api';
import { periodLabels, rubles } from '@/shared/lib';
import { Button, PriceBreakdownRow } from '@/shared/ui';
import { CartItems } from '@/widgets/cart-items';
import { CheckoutHeader, RentalMobileNavigation } from '@/widgets/navigation';
import { readAttempt, useBookingCheckout } from '@/features/checkout';
import { CheckoutForm } from './checkout-form';
import styles from './cart-checkout-page.module.css';

const subscribe = (callback: () => void) => useCart.persist.onFinishHydration(callback);
export function CartCheckoutPage({ step }: { step: 'cart' | 'checkout' }) {
    const hydrated = useSyncExternalStore(
        subscribe,
        () => useCart.persist.hasHydrated(),
        () => false,
    );
    const cart = useCart();
    const session = useSessionStore((state) => state.session);
    const sessionStatus = useSessionStore((state) => state.status);
    const router = useRouter();
    const checkout = useBookingCheckout(hydrated);
    useEffect(() => {
        if (!useCart.persist.hasHydrated()) void useCart.persist.rehydrate();
    }, []);
    useEffect(() => {
        const attempt = readAttempt();
        if (
            hydrated &&
            sessionStatus !== 'checking' &&
            !cart.items.length &&
            step === 'checkout' &&
            !(attempt?.paid && attempt.owner === session?.user.id)
        )
            router.replace(ROUTES.cart);
    }, [hydrated, cart.items.length, step, router, session, sessionStatus]);
    const products = useQueries({
        queries: cart.items.map(({ productId }) => ({
            queryKey: ['product', productId],
            queryFn: ({ signal }: { signal: AbortSignal }) => getProduct(productId, signal),
            retry: false,
        })),
    });
    const options = useQuery({
        queryKey: ['checkout-options'],
        queryFn: ({ signal }) => getCheckoutOptions(signal),
        enabled: hydrated && cart.items.length > 0,
    });
    useEffect(() => {
        if (
            step === 'checkout' &&
            options.data &&
            window.matchMedia('(min-width: 821px)').matches
        ) {
            document.getElementById('contacts')?.scrollIntoView({ block: 'start' });
        }
    }, [step, options.data]);
    const pending = products.some((query) => query.isPending) || options.isPending;
    const hasError =
        products.some(
            (query) =>
                query.isError &&
                !(query.error instanceof MockApiError && query.error.status === 404),
        ) || options.isError;
    const lines = cart.items.map((item, index) => ({
        ...item,
        product: products[index]?.data,
        loading: products[index]?.isPending ?? true,
        unavailable:
            checkout.unavailable.includes(item.productId) ||
            products[index]?.data?.available === false ||
            (products[index]?.error instanceof MockApiError &&
                products[index].error.status === 404),
    }));
    const allProducts = lines.flatMap(({ product, quantity }) =>
        product ? [{ ...product, quantity }] : [],
    );
    const selectedServices =
        options.data?.services.filter((service) => cart.serviceIds.includes(service.id)) ?? [];
    const totals =
        cart.period && options.data && allProducts.length === cart.items.length
            ? calculateCart(cart.period, allProducts, selectedServices)
            : null;
    const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    const retry = () => {
        products.forEach((query) => {
            if (query.isError) void query.refetch();
        });
        if (options.isError) void options.refetch();
    };
    return (
        <>
            <CheckoutHeader />
            <main className={styles.page}>
                {checkout.isPending ? (
                    <span className={styles.back}>
                        ← {step === 'checkout' ? 'В корзину' : 'В каталог'}
                    </span>
                ) : (
                    <Link
                        href={step === 'checkout' ? ROUTES.cart : ROUTES.catalog}
                        className={styles.back}
                    >
                        ← {step === 'checkout' ? 'В корзину' : 'В каталог'}
                    </Link>
                )}
                <header className={styles.heading}>
                    <div>
                        <p className={styles.eyebrow}>Единые даты для всей корзины</p>
                        <h1>{step === 'checkout' ? 'Оформление' : 'Корзина и бронирование'}</h1>
                        {hydrated && cart.period && cart.items.length ? (
                            <p className={styles.orderSummary}>
                                {count} ед. · {periodLabels(cart.period).range}
                                {options.data ? ` · пункт ${options.data.pickup.address}` : ''}
                            </p>
                        ) : null}
                    </div>
                    {hydrated && cart.period && cart.items.length ? (
                        <ol className={styles.steps} aria-label="Этапы бронирования">
                            <li
                                className={styles.step}
                                aria-current={step === 'cart' ? 'step' : undefined}
                            >
                                1&nbsp; Корзина
                            </li>
                            <li className={styles.separator} aria-hidden>
                                <ChevronRight size={16} />
                            </li>
                            <li
                                className={styles.step}
                                aria-current={step === 'checkout' ? 'step' : undefined}
                            >
                                2&nbsp; Контакты
                            </li>
                            <li className={styles.separator} aria-hidden>
                                <ChevronRight size={16} />
                            </li>
                            <li className={styles.lastStep}>3 · Подтверждение</li>
                        </ol>
                    ) : null}
                </header>
                {!hydrated ? (
                    <p role="status">Восстанавливаем корзину…</p>
                ) : !cart.period || !cart.items.length ? (
                    <section className={styles.panel}>
                        <h2>Корзина пуста</h2>
                        <p>Выберите снаряжение в каталоге.</p>
                        <Link href={ROUTES.catalog}>В каталог</Link>
                    </section>
                ) : (
                    <>
                        {pending ? <p role="status">Загружаем данные заказа…</p> : null}
                        {hasError ? (
                            <div role="alert">
                                Не удалось загрузить данные заказа.{' '}
                                <Button onClick={retry}>Повторить</Button>
                            </div>
                        ) : null}
                        <div className={styles.grid}>
                            <div className={step === 'checkout' ? styles.cartOnCheckout : ''}>
                                <CartItems
                                    period={cart.period}
                                    lines={lines}
                                    options={options.data}
                                    serviceIds={cart.serviceIds}
                                    disabled={checkout.isPending}
                                    onPeriod={(period) => {
                                        cart.setPeriod(period);
                                        checkout.clearUnavailable();
                                    }}
                                    onQuantity={(id, quantity) => {
                                        cart.setQuantity(id, quantity);
                                        checkout.clearUnavailable();
                                    }}
                                    onRemove={(id) => {
                                        cart.remove(id);
                                        checkout.clearUnavailable();
                                    }}
                                    onService={cart.setService}
                                />
                                {totals ? (
                                    <section
                                        className={`${styles.panel} ${styles.mobileCartSummary}`}
                                    >
                                        <h2>Итого</h2>
                                        <dl>
                                            <PriceBreakdownRow
                                                label="Аренда и услуги"
                                                value={rubles(totals.rental + totals.services)}
                                            />
                                            <PriceBreakdownRow
                                                label="Возвратный залог"
                                                value={rubles(totals.deposit)}
                                            />
                                            <PriceBreakdownRow
                                                label="Итого"
                                                value={rubles(totals.total)}
                                            />
                                        </dl>
                                        <Link className={styles.linkButton} href={ROUTES.checkout}>
                                            Перейти к контактам
                                        </Link>
                                    </section>
                                ) : null}
                            </div>
                            {totals && options.data ? (
                                <div className={step === 'cart' ? styles.contactsOnCart : ''}>
                                    <p className={styles.mobileStep}>Шаг 2 из 3</p>
                                    <CheckoutForm
                                        body={{
                                            items: cart.items,
                                            period: cart.period,
                                            serviceIds: cart.serviceIds,
                                        }}
                                        totals={totals}
                                        available={
                                            !pending &&
                                            !hasError &&
                                            allProducts.length === cart.items.length &&
                                            !lines.some((line) => line.unavailable)
                                        }
                                        checkout={checkout}
                                        pickup={options.data.pickup}
                                    />
                                </div>
                            ) : null}
                        </div>
                    </>
                )}
            </main>
            {step === 'cart' ? <RentalMobileNavigation current="cart" /> : null}
        </>
    );
}
