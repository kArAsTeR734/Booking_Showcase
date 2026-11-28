'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useCallback, useEffect } from 'react';
import { bookingKeys, getBooking } from '@/entities/booking';
import { useSessionRecovery, useSessionStore } from '@/entities/user';
import { readAttempt, removeAttempt } from '@/features/checkout';
import { ROUTES } from '@/shared/const';
import { formatDateRange, rubles } from '@/shared/lib';
import { Button } from '@/shared/ui';
import { CheckoutHeader } from '@/widgets/navigation';
import styles from './booking-success-page.module.css';

export function BookingSuccessPage({ id }: { id: string }) {
  const session = useSessionStore((state) => state.session);
  const query = useQuery({
    queryKey: bookingKeys.detail(session?.user.id ?? '', id),
    queryFn: ({ signal }) => getBooking(session!.token, id, signal),
    enabled: Boolean(session),
    retry: false,
  });
  const { refetch } = query;
  const retry = useCallback(() => {
    void refetch();
  }, [refetch]);
  useSessionRecovery(query.error, ROUTES.bookingSuccess(id));
  useEffect(() => {
    const attempt = readAttempt();
    if (session && attempt?.owner === session.user.id && attempt.id === id && attempt.paid)
      removeAttempt();
  }, [id, session]);
  const booking = query.data;
  return (
    <>
      <CheckoutHeader />
      <main className={styles.page}>
        {query.isPending ? (
          <p role="status">Загружаем бронирование…</p>
        ) : query.isError ? (
          <section className={styles.card}>
            <h1>Бронирование недоступно</h1>
            <p>Не удалось получить запись. Проверьте подключение или откройте историю.</p>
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
            <p>Шаг 3 из 3 · Подтверждение</p>
            <h1>Снаряжение забронировано</h1>
            <p>Учебная оплата прошла успешно.</p>
            <section className={styles.card}>
              <h2>Бронь {booking.number}</h2>
              <strong>Подтверждено</strong>
              <div className={styles.tiles}>
                <div>
                  <h3>Период</h3>
                  <p>{formatDateRange(booking.period)}</p>
                </div>
                <div>
                  <h3>Пункт выдачи</h3>
                  <p>{booking.pickup.address}</p>
                  <p>
                    Выдача {booking.pickup.pickupTime} · возврат {booking.pickup.returnTime}
                  </p>
                </div>
                <div>
                  <h3>Снаряжение</h3>
                  <p>{booking.items.reduce((sum, item) => sum + item.quantity, 0)} ед.</p>
                </div>
                <div>
                  <h3>Итого с залогом</h3>
                  <p>{rubles(booking.totals.total)}</p>
                </div>
              </div>
            </section>
            <p>Страницу можно безопасно обновить: бронирование сохранено.</p>
            <div className={styles.links}>
              <Link href={ROUTES.bookingHistory}>Открыть историю</Link>
              <Link href={ROUTES.catalog}>В каталог</Link>
            </div>
          </>
        )}
      </main>
    </>
  );
}
