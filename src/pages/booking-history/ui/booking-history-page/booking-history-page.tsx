'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useCallback } from 'react';
import { bookingKeys, BookingHistoryCard, getBookings } from '@/entities/booking';
import { useSessionRecovery, useSessionStore } from '@/entities/user';
import { ROUTES } from '@/shared/const';
import { formatDateRange, rubles } from '@/shared/lib';
import { Button } from '@/shared/ui';
import { CheckoutHeader, RentalMobileNavigation } from '@/widgets/navigation';
import styles from './booking-history-page.module.css';
export function BookingHistoryPage() {
  const session = useSessionStore((state) => state.session);
  const query = useQuery({
    queryKey: bookingKeys.history(session?.user.id ?? ''),
    queryFn: ({ signal }) => getBookings(session!.token, signal),
    enabled: Boolean(session),
    retry: false,
  });
  const { refetch } = query;
  const retry = useCallback(() => {
    void refetch();
  }, [refetch]);
  useSessionRecovery(query.error, ROUTES.bookingHistory);
  return (
    <>
      <CheckoutHeader />
      <main className={styles.page}>
        <h1>История бронирований</h1>
        {query.isPending ? (
          <p role="status">Загружаем бронирования…</p>
        ) : query.isError ? (
          <div role="alert">
            <p>Не удалось загрузить историю.</p>
            <Button onClick={retry}>Повторить</Button>
          </div>
        ) : query.data?.length ? (
          <div className={styles.list}>
            {query.data.map((booking) => (
              <BookingHistoryCard
                key={booking.id}
                number={booking.number}
                status="Подтверждено"
                details={`${formatDateRange(booking.period)} · ${booking.pickup.address}`}
                total={rubles(booking.totals.total)}
                href={ROUTES.bookingSuccess(booking.id)}
              />
            ))}
          </div>
        ) : (
          <p>
            Здесь появятся оплаченные бронирования. <Link href={ROUTES.catalog}>В каталог</Link>
          </p>
        )}
      </main>
      <RentalMobileNavigation current="history" />
    </>
  );
}
