'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useEffect, useRef } from 'react';
import type { BookingInput, CheckoutOptions } from '@/entities/booking';
import { useSessionStore } from '@/entities/user';
import { ROUTES } from '@/shared/const';
import { formatDateRange, rubles } from '@/shared/lib';
import { Button, PriceBreakdownRow } from '@/shared/ui';
import {
    BookingContactFields,
    contactSchema,
    useBookingCheckout,
    useCheckoutDraft,
} from '@/features/checkout';
import Link from 'next/link';
import styles from './cart-checkout-page.module.css';

export function CheckoutForm({
    body,
    totals,
    available,
    checkout,
    pickup,
}: {
    body: Omit<BookingInput, 'contacts'>;
    totals: { rental: number; deposit: number; services: number; total: number };
    available: boolean;
    checkout: ReturnType<typeof useBookingCheckout>;
    pickup: CheckoutOptions['pickup'];
}) {
    const session = useSessionStore((state) => state.session);
    const status = useSessionStore((state) => state.status);
    const retrySession = useSessionStore((state) => state.retry);
    const { draft, setDraft } = useCheckoutDraft();
    const {
        register,
        handleSubmit,
        subscribe,
        setValue,
        setError,
        getValues,
        formState: { errors },
    } = useForm({
        defaultValues: {
            name: draft.name || (session ? `${session.user.name} ${session.user.surname}` : ''),
            phone: draft.phone,
        },
        resolver: zodResolver(contactSchema),
    });
    const initializedOwner = useRef(session?.user.id);
    useEffect(() => {
        if (session && initializedOwner.current !== session.user.id) {
            initializedOwner.current = session.user.id;
            if (!getValues('name'))
                setValue('name', `${session.user.name} ${session.user.surname}`);
        }
    }, [session, getValues, setValue]);
    useEffect(() => {
        return subscribe({
            formState: { values: true },
            callback: ({ values }) =>
                setDraft({ name: values.name ?? '', phone: values.phone ?? '' }),
        });
    }, [subscribe, setDraft]);
    useEffect(() => {
        if (checkout.fieldErrors.name) setError('name', { message: checkout.fieldErrors.name });
        if (checkout.fieldErrors.phone) setError('phone', { message: checkout.fieldErrors.phone });
    }, [checkout.fieldErrors, setError]);
    return (
        <div className={styles.summaryColumn} id="contacts">
            {status === 'checking' ? (
                <p role="status">Проверяем сессию…</p>
            ) : status === 'error' ? (
                <div role="alert">
                    <p>Не удалось проверить сессию.</p>
                    <Button onClick={retrySession}>Повторить проверку</Button>
                </div>
            ) : session ? (
                <>
                    <div className={styles.sessionStatus}>
                        <ShieldCheck size={18} aria-hidden />
                        <p>Вы вошли как {session.user.email}</p>
                    </div>
                    <form
                        id="checkout-form"
                        className={styles.panel}
                        onSubmit={handleSubmit((contacts) =>
                            checkout.submit({ ...body, contacts }),
                        )}
                        noValidate
                    >
                        <h2>Контактные данные</h2>
                        <BookingContactFields
                            register={register}
                            errors={errors}
                            disabled={checkout.isPending || Boolean(checkout.attempt)}
                        />
                    </form>
                </>
            ) : (
                <div className={styles.panel}>
                    <h2>Контактные данные</h2>
                    <p>Для оформления войдите в аккаунт.</p>
                    <Link
                        className={styles.linkButton}
                        href={`${ROUTES.auth}?returnTo=${encodeURIComponent(ROUTES.checkout)}`}
                    >
                        Войти и продолжить
                    </Link>
                </div>
            )}
            <section className={`${styles.panel} ${styles.mobilePickup}`}>
                <h2>Пункт выдачи</h2>
                <p>{pickup.address}</p>
                <p>
                    {formatDateRange(body.period)} · выдача в {pickup.pickupTime}
                </p>
            </section>
            <section className={styles.panel}>
                <h2>Ваш заказ</h2>
                <dl>
                    <PriceBreakdownRow label="Аренда" value={rubles(totals.rental)} />
                    <PriceBreakdownRow label="Услуги" value={rubles(totals.services)} />
                    <PriceBreakdownRow label="Возвратный залог" value={rubles(totals.deposit)} />
                    <PriceBreakdownRow label="Итого" value={rubles(totals.total)} />
                </dl>
                {session ? (
                    checkout.attempt ? (
                        <Button
                            type="button"
                            disabled={checkout.isPending}
                            onClick={() => checkout.submit(checkout.attempt!.body)}
                        >
                            {checkout.isPending
                                ? 'Оформляем…'
                                : checkout.attempt.id
                                  ? 'Повторить оплату'
                                  : 'Повторить подтверждение'}
                        </Button>
                    ) : (
                        <Button
                            type="submit"
                            form="checkout-form"
                            disabled={checkout.isPending || !available}
                        >
                            {checkout.isPending ? 'Оформляем…' : 'Подтвердить бронирование'}
                        </Button>
                    )
                ) : null}
                {checkout.message && <p role="alert">{checkout.message}</p>}
                <p>Безопасный повтор не создаст вторую бронь.</p>
            </section>
        </div>
    );
}
