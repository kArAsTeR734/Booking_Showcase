'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays, CircleAlert, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BookingStatusBadge, bookingKeys, getBooking, type Booking } from '@/entities/booking';
import { useSessionRecovery, useSessionStore, type Session } from '@/entities/user';
import { CancelBooking } from '@/features/cancel-booking';
import { MockApiError } from '@/shared/api';
import { ROUTES } from '@/shared/const';
import { periodLabels, rubles } from '@/shared/lib';
import { Button, PriceBreakdownRow, StatePanel } from '@/shared/ui';
import { BookedCartItems } from '@/widgets/cart-items';
import { BookingHistoryLayout } from '../booking-history-layout/booking-history-layout';
import styles from './booking-detail-page.module.css';

export function BookingDetailPage({ id }: { id: string }) {
    const session = useSessionStore((state) => state.session);
    const logout = useSessionStore((state) => state.logout);
    if (!session) return <p role="status">Проверяем сессию…</p>;

    return (
        <BookingHistoryLayout
            name={`${session.user.name} ${session.user.surname}`}
            onLogout={logout}
        >
            <BookingDetail
                key={`${session.user.id}:${session.token}:${id}`}
                id={id}
                session={session}
            />
        </BookingHistoryLayout>
    );
}

function BookingDetail({ id, session }: { id: string; session: Session }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const runWithRecovery = useSessionRecovery();
    const [checking, setChecking] = useState(false);
    const [missing, setMissing] = useState(false);
    const owner = session.user.id;
    const queryKey = bookingKeys.detail(owner, id);
    const query = useQuery({
        queryKey,
        queryFn: ({ signal }) =>
            runWithRecovery(session, (token) => getBooking(token, id, signal), { signal }),
        retry: false,
        refetchOnMount: 'always',
        refetchOnWindowFocus: !checking,
        refetchOnReconnect: !checking,
    });

    function handleResolved(booking: Booking | null) {
        void queryClient.cancelQueries({ queryKey, exact: true });
        if (booking) queryClient.setQueryData(queryKey, booking);
        else setMissing(true);
        void queryClient.invalidateQueries({
            queryKey: bookingKeys.list(owner),
            refetchType: 'none',
        });
        setChecking(false);
        if (booking?.historyStatus === 'cancelled')
            router.replace(`${ROUTES.bookingHistory}?status=cancelled&period=all`);
    }

    const historyLink = (
        <Button asChild variant="outline">
            <Link href={ROUTES.bookingHistory}>
                <ArrowLeft aria-hidden /> К истории бронирований
            </Link>
        </Button>
    );

    if (query.fetchStatus === 'paused')
        return <p role="status">Ждём подключения, чтобы загрузить бронь…</p>;
    if (query.isFetching || query.isPending) return <p role="status">Проверяем статус брони…</p>;
    if (query.isError && !(query.error instanceof MockApiError && query.error.status === 404)) {
        return (
            <StatePanel
                headingAs="h1"
                icon={<CircleAlert />}
                title="Не удалось загрузить бронирование"
                action={
                    <div className={styles.actions}>
                        <Button onClick={() => void query.refetch()}>Повторить</Button>
                        {historyLink}
                    </div>
                }
            >
                <p role="alert">Проверьте подключение и повторите запрос.</p>
            </StatePanel>
        );
    }

    const booking = query.data;
    if (
        missing ||
        query.isError ||
        booking?.status !== 'paid' ||
        booking.historyStatus !== 'confirmed'
    ) {
        return (
            <StatePanel
                headingAs="h1"
                icon={<CircleAlert />}
                title="Бронирование недоступно для просмотра"
                action={historyLink}
            >
                Детали доступны для подтверждённых броней из вашей истории.
            </StatePanel>
        );
    }

    const { pickup, totals } = booking;
    const { range, duration } = periodLabels(booking.period, { includeYear: true });

    return (
        <div hidden={checking}>
            <div className={styles.intro}>
                {historyLink}
                <div className={styles.heading}>
                    <h1>Бронь #{booking.number}</h1>
                    <BookingStatusBadge status={booking.historyStatus} />
                </div>
                <p className={styles.period}>
                    <CalendarDays size={20} aria-hidden /> {range} · {duration}
                </p>
            </div>
            <div className={styles.columns}>
                <BookedCartItems
                    items={booking.items}
                    services={booking.services}
                    totals={totals}
                />
                <div className={styles.summary}>
                    <section className={styles.panel}>
                        <h2>Пункт выдачи</h2>
                        <p className={styles.address}>
                            <MapPin size={20} aria-hidden /> {pickup.address}
                        </p>
                        <p>Выдача в {pickup.pickupTime}</p>
                        {pickup.returnTime ? <p>Возврат в {pickup.returnTime}</p> : null}
                    </section>
                    <section className={styles.panel}>
                        <h2>Ваш заказ</h2>
                        <dl className={styles.totals}>
                            <PriceBreakdownRow label="Аренда" value={rubles(totals.rental)} />
                            <PriceBreakdownRow label="Услуги" value={rubles(totals.services)} />
                            <PriceBreakdownRow
                                label="Возвратный залог"
                                value={rubles(totals.deposit)}
                            />
                            <PriceBreakdownRow label="Итого" value={rubles(totals.total)} />
                        </dl>
                        <CancelBooking
                            id={id}
                            number={booking.number}
                            session={session}
                            onCheckingChange={setChecking}
                            onResolved={handleResolved}
                        />
                    </section>
                </div>
            </div>
        </div>
    );
}
