'use client';
import { useQuery } from '@tanstack/react-query';
import {
    ArrowLeft,
    CalendarDays,
    Check,
    History,
    MapPin,
    PackageCheck,
    ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect } from 'react';
import { bookingKeys, getBooking } from '@/entities/booking';
import { useSessionRecovery, useSessionStore } from '@/entities/user';
import { readAttempt, removeAttempt } from '@/features/checkout';
import { ROUTES } from '@/shared/const';
import { periodLabels, rubles } from '@/shared/lib';
import { Button, StatusBadge } from '@/shared/ui';
import { CheckoutHeader, CheckoutProgress } from '@/widgets/navigation';
import styles from './booking-success-page.module.css';

export function BookingSuccessPage({ id }: { id: string }) {
    const session = useSessionStore((state) => state.session);
    const runWithRecovery = useSessionRecovery();
    const query = useQuery({
        queryKey: bookingKeys.detail(session?.user.id ?? '', id),
        queryFn: ({ signal }) => {
            if (!session) throw new Error('Missing session');
            return runWithRecovery(session, (token) => getBooking(token, id, signal), { signal });
        },
        enabled: Boolean(session),
        retry: false,
    });
    const { refetch } = query;
    const retry = useCallback(() => {
        void refetch();
    }, [refetch]);
    useEffect(() => {
        if (!session) return;
        const attempt = readAttempt(session.user.id);
        if (session && attempt?.owner === session.user.id && attempt.id === id && attempt.paid)
            removeAttempt(session.user.id, attempt.key);
    }, [id, session]);
    const booking = query.data;
    return (
        <>
            <CheckoutHeader />
            <main className={styles.page}>
                <div className={styles.mobileProgress}>
                    <CheckoutProgress current="success" />
                </div>
                {query.isPending || query.isFetching ? (
                    <p role="status">Загружаем бронирование…</p>
                ) : query.isError ? (
                    <section className={styles.card}>
                        <h1>Бронирование недоступно</h1>
                        <p>
                            Не удалось получить запись. Проверьте подключение или откройте историю.
                        </p>
                        <Button onClick={retry}>Повторить</Button>
                        <p>
                            <Link href={ROUTES.bookingHistory}>Открыть историю</Link> ·{' '}
                            <Link href={ROUTES.catalog}>В каталог</Link>
                        </p>
                    </section>
                ) : booking?.status !== 'paid' ? (
                    <section className={styles.card}>
                        <h1>Бронирование ещё не оплачено</h1>
                        <Link href={ROUTES.bookingHistory}>Открыть историю</Link> ·{' '}
                        <Link href={ROUTES.catalog}>В каталог</Link>
                    </section>
                ) : (
                    <>
                        <div className={styles.intro}>
                            <span className={styles.successIcon}>
                                <Check size={32} aria-hidden />
                            </span>
                            <p className={styles.eyebrow}>Бронь #{booking.number}</p>
                            <h1>Снаряжение забронировано</h1>
                            <p className={styles.description}>
                                Мы сохранили бронь. Оплата учебная — реальные деньги не списывались.
                            </p>
                        </div>
                        <section className={styles.card} aria-label="Данные бронирования">
                            <div className={styles.cardHeader}>
                                <div>
                                    <p className={styles.label}>Номер брони</p>
                                    <h2>{booking.number}</h2>
                                </div>
                                <StatusBadge>Подтверждено</StatusBadge>
                            </div>
                            <div className={styles.tiles}>
                                <div className={styles.tile}>
                                    <CalendarDays aria-hidden size={20} />
                                    <h3>{periodLabels(booking.period).range}</h3>
                                    <p>{periodLabels(booking.period).duration}</p>
                                </div>
                                <div className={styles.tile}>
                                    <MapPin aria-hidden size={20} />
                                    <h3>{booking.pickup.address}</h3>
                                    <p>Пункт выдачи · с {booking.pickup.pickupTime}</p>
                                </div>
                                <div className={styles.tile}>
                                    <PackageCheck aria-hidden size={20} />
                                    <h3>
                                        Снаряжение:{' '}
                                        {booking.items.reduce(
                                            (sum, item) => sum + item.quantity,
                                            0,
                                        )}{' '}
                                        ед.
                                    </h3>
                                    <p>Проверено на наличие</p>
                                </div>
                            </div>
                            <div className={styles.total}>
                                <span>Итого с залогом</span>
                                <strong>{rubles(booking.totals.total)}</strong>
                            </div>
                        </section>
                        <p className={styles.notice}>
                            <ShieldCheck size={20} aria-hidden />
                            Страница безопасна для обновления: повторный заказ не будет создан.
                        </p>
                        <div className={styles.links}>
                            <Button asChild variant="secondary">
                                <Link href={ROUTES.bookingHistory}>
                                    <History aria-hidden />
                                    Открыть историю
                                </Link>
                            </Button>
                            <Button asChild variant="outline">
                                <Link href={ROUTES.catalog}>
                                    <ArrowLeft aria-hidden />В каталог
                                </Link>
                            </Button>
                        </div>
                    </>
                )}
            </main>
        </>
    );
}
