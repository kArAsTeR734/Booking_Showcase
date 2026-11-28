'use client';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { bookingKeys, createBooking, payBooking, type BookingInput } from '@/entities/booking';
import { useCart } from '@/entities/cart';
import { useSessionStore, sessionSchema, saveSessionToken } from '@/entities/user';
import { MockApiError, requestMock } from '@/shared/api';
import { ROUTES } from '@/shared/const';
import {
  getAttemptSnapshot,
  matchesCart,
  parseAttempt,
  removeAttempt,
  saveAttempt,
  subscribeAttempt,
  type Attempt,
} from './attempt';
import { useCheckoutDraft } from './draft';
import { bookingFieldErrors } from './booking-field-errors';

export function useBookingCheckout(hydrated: boolean) {
  const session = useSessionStore((state) => state.session);
  const setSession = useSessionStore((state) => state.setSession);
  const logout = useSessionStore((state) => state.logout);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { busyRef, isPending, setPending, unavailable, setUnavailable } = useCheckoutDraft();
  const snapshot = useSyncExternalStore(subscribeAttempt, getAttemptSnapshot, () => null);
  const storedAttempt = useMemo(() => parseAttempt(snapshot), [snapshot]);
  const attempt = storedAttempt?.owner === session?.user.id ? storedAttempt : null;
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ReturnType<typeof bookingFieldErrors>>({});
  useEffect(() => {
    const stored = storedAttempt;
    if (!hydrated || !session || stored?.owner !== session.user.id) return;
    if (stored.paid && stored.id) {
      if (matchesCart(stored, useCart.getState())) useCart.getState().clear();
      router.replace(ROUTES.bookingSuccess(stored.id));
    }
  }, [hydrated, session, router, storedAttempt]);
  async function submit(body: BookingInput) {
    if (!session || busyRef.current) return;
    busyRef.current = true;
    setPending(true);
    setMessage('');
    setFieldErrors({});
    let current: Attempt = attempt ?? {
      owner: session.user.id,
      key: crypto.randomUUID(),
      body,
      paid: false,
    };
    try {
      saveAttempt(current);
      let booking = current.id
        ? null
        : await createBooking(session.token, current.key, current.body);
      if (booking) {
        current = { ...current, id: booking.id };
        saveAttempt(current);
      }
      if (!booking || booking.status !== 'paid')
        booking = await payBooking(session.token, current.id!);
      if (booking.status !== 'paid') throw new Error('Payment not confirmed');
      current = { ...current, id: booking.id, paid: true };
      saveAttempt(current);
      if (matchesCart(current, useCart.getState())) useCart.getState().clear();
      await queryClient.invalidateQueries({ queryKey: bookingKeys.history(session.user.id) });
      router.replace(ROUTES.bookingSuccess(booking.id));
    } catch (error) {
      if (error instanceof MockApiError && error.status === 401) {
        try {
          const response = await requestMock('/session/refresh', {
            method: 'POST',
            headers: { Authorization: `Bearer ${session.token}` },
          });
          const renewed = sessionSchema.parse(await response.json());
          saveSessionToken(renewed.token);
          setSession(renewed);
          setMessage('Сессия восстановлена. Повторите подтверждение.');
        } catch (refreshError) {
          if (refreshError instanceof MockApiError && refreshError.status === 401) {
            logout();
            queryClient.removeQueries({ queryKey: ['bookings', session.user.id] });
            router.replace(`${ROUTES.auth}?returnTo=${encodeURIComponent(ROUTES.checkout)}`);
          } else setMessage('Не удалось проверить сессию. Повторите попытку.');
        }
      } else if (error instanceof MockApiError && error.code === 'AVAILABILITY_CONFLICT') {
        const ids = error.details?.unavailableProductIds;
        setUnavailable(
          Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [],
        );
        removeAttempt();
        setMessage('Некоторые товары недоступны. Измените состав заказа.');
      } else if (error instanceof MockApiError && error.code === 'INVALID_BOOKING') {
        removeAttempt();
        setFieldErrors(bookingFieldErrors(error.details?.fields));
        setMessage('Проверьте даты, товары и контактные данные.');
      } else if (error instanceof MockApiError && error.code === 'IDEMPOTENCY_KEY_REUSED')
        setMessage('Не удалось восстановить попытку. Обратитесь к истории бронирований.');
      else if (error instanceof MockApiError && error.status === 402)
        setMessage('Учебная оплата не прошла. Повторите оплату.');
      else setMessage('Результат запроса пока неизвестен. Повторите действие для этой же попытки.');
    } finally {
      busyRef.current = false;
      setPending(false);
    }
  }
  return {
    submit,
    isPending,
    attempt,
    message,
    fieldErrors,
    unavailable,
    clearUnavailable: () => setUnavailable([]),
  };
}
