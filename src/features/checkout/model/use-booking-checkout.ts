'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { BookingInput } from '@/entities/booking';
import { useCart } from '@/entities/cart';
import { useSessionStore, sessionSchema, saveSessionToken } from '@/entities/user';
import { MockApiError, requestMock } from '@/shared/api';
import { ROUTES } from '@/shared/const';
import {
    getAttemptSnapshot,
    matchesCart,
    parseAttempt,
    removeAttempt,
    subscribeAttempt,
    type Attempt,
} from './attempt';
import { bookingFieldErrors } from './booking-field-errors';
import { completeBookingAttempt } from './complete-booking-attempt';
import { useCheckoutDraft } from './draft';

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
        if (!hydrated || !session || storedAttempt?.owner !== session.user.id) return;
        if (!storedAttempt.paid || !storedAttempt.id) return;

        if (matchesCart(storedAttempt, useCart.getState())) useCart.getState().clear();
        router.replace(ROUTES.bookingSuccess(storedAttempt.id));
    }, [hydrated, session, router, storedAttempt]);

    async function handleExpiredSession(currentSession: NonNullable<typeof session>) {
        try {
            const response = await requestMock('/session/refresh', {
                method: 'POST',
                headers: { Authorization: `Bearer ${currentSession.token}` },
            });
            const renewed = sessionSchema.parse(await response.json());
            saveSessionToken(renewed.token);
            setSession(renewed);
            setMessage('Сессия восстановлена. Повторите подтверждение.');
        } catch (error) {
            if (error instanceof MockApiError && error.status === 401) {
                logout();
                queryClient.removeQueries({ queryKey: ['bookings', currentSession.user.id] });
                router.replace(`${ROUTES.auth}?returnTo=${encodeURIComponent(ROUTES.checkout)}`);
                return;
            }
            setMessage('Не удалось проверить сессию. Повторите попытку.');
        }
    }

    async function handleSubmitError(error: unknown, currentSession: NonNullable<typeof session>) {
        if (error instanceof MockApiError && error.status === 401) {
            await handleExpiredSession(currentSession);
            return;
        }
        if (error instanceof MockApiError && error.code === 'AVAILABILITY_CONFLICT') {
            const ids = error.details?.unavailableProductIds;
            setUnavailable(
                Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [],
            );
            removeAttempt();
            setMessage('Некоторые товары недоступны. Измените состав заказа.');
            return;
        }
        if (error instanceof MockApiError && error.code === 'INVALID_BOOKING') {
            removeAttempt();
            setFieldErrors(bookingFieldErrors(error.details?.fields));
            setMessage('Проверьте даты, товары и контактные данные.');
            return;
        }
        if (error instanceof MockApiError && error.code === 'IDEMPOTENCY_KEY_REUSED') {
            setMessage('Не удалось восстановить попытку. Обратитесь к истории бронирований.');
            return;
        }
        if (error instanceof MockApiError && error.status === 402) {
            setMessage('Учебная оплата не прошла. Повторите оплату.');
            return;
        }
        setMessage('Результат запроса пока неизвестен. Повторите действие для этой же попытки.');
    }

    async function submit(body: BookingInput) {
        if (!session || busyRef.current) return;
        busyRef.current = true;
        setPending(true);
        setMessage('');
        setFieldErrors({});
        const currentAttempt: Attempt = attempt ?? {
            owner: session.user.id,
            key: crypto.randomUUID(),
            body,
            paid: false,
        };

        try {
            const paidAttempt = await completeBookingAttempt(session.token, currentAttempt);
            if (matchesCart(paidAttempt, useCart.getState())) useCart.getState().clear();
            router.replace(ROUTES.bookingSuccess(paidAttempt.id));
        } catch (error) {
            await handleSubmitError(error, session);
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
