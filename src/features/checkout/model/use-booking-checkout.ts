'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { bookingKeys, type BookingInput } from '@/entities/booking';
import { useCart } from '@/entities/cart';
import { useSessionStore, useSessionStoreApi, sessionSchema } from '@/entities/user';
import { MockApiError, requestMock } from '@/shared/api';
import { ROUTES } from '@/shared/const';
import {
    getAttemptSnapshot,
    matchesCart,
    parseAttempt,
    removeAttempt,
    subscribeAttempt,
    type Attempt,
    type CheckoutQuote,
} from './attempt';
import { bookingFieldErrors } from './booking-field-errors';
import { CheckoutSessionChangedError, completeBookingAttempt } from './complete-booking-attempt';
import { useCheckoutDraft } from './draft';

export function useBookingCheckout(hydrated: boolean) {
    const session = useSessionStore((state) => state.session);
    const sessionStore = useSessionStoreApi();
    const setSessionIfCurrent = useSessionStore((state) => state.setSessionIfCurrent);
    const logoutIfCurrent = useSessionStore((state) => state.logoutIfCurrent);
    const queryClient = useQueryClient();
    const router = useRouter();
    const { busyRef, isPending, setPending, unavailable, setUnavailable } = useCheckoutDraft();
    const owner = session?.user.id;
    const getSnapshot = useCallback(() => getAttemptSnapshot(owner), [owner]);
    const snapshot = useSyncExternalStore(subscribeAttempt, getSnapshot, () => null);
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
            if (!setSessionIfCurrent(currentSession, renewed)) return;
            setMessage('Сессия восстановлена. Повторите подтверждение.');
        } catch (error) {
            if (sessionStore.getState().session !== currentSession) return;
            if (error instanceof MockApiError && error.status === 401) {
                if (!logoutIfCurrent(currentSession)) return;
                router.replace(`${ROUTES.auth}?returnTo=${encodeURIComponent(ROUTES.checkout)}`);
                return;
            }
            setMessage('Не удалось проверить сессию. Повторите попытку.');
        }
    }

    async function handleSubmitError(
        error: unknown,
        currentSession: NonNullable<typeof session>,
        attemptKey: string,
    ) {
        if (
            sessionStore.getState().session !== currentSession ||
            error instanceof CheckoutSessionChangedError
        )
            return;
        if (error instanceof MockApiError && error.status === 401) {
            await handleExpiredSession(currentSession);
            return;
        }
        if (error instanceof MockApiError && error.code === 'AVAILABILITY_CONFLICT') {
            const ids = error.details?.unavailableProductIds;
            setUnavailable(
                Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [],
            );
            removeAttempt(currentSession.user.id, attemptKey);
            setMessage('Некоторые товары недоступны. Измените состав заказа.');
            return;
        }
        if (error instanceof MockApiError && error.code === 'INVALID_BOOKING') {
            removeAttempt(currentSession.user.id, attemptKey);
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

    async function submit(body: BookingInput, quote?: CheckoutQuote) {
        if (!session || busyRef.current) return;
        busyRef.current = true;
        setPending(true);
        setMessage('');
        setFieldErrors({});
        const currentAttempt: Attempt = attempt ?? {
            owner: session.user.id,
            key: crypto.randomUUID(),
            body,
            quote,
            paid: false,
        };

        try {
            const result = await completeBookingAttempt(
                session.token,
                currentAttempt,
                () => sessionStore.getState().session === session,
            );
            if (sessionStore.getState().session !== session) return;
            if (result.status === 'review') {
                setMessage('Проверьте сохранённые данные и сумму перед оплатой.');
                return;
            }
            if (matchesCart(result.attempt, useCart.getState())) useCart.getState().clear();
            void queryClient.invalidateQueries({ queryKey: bookingKeys.list(session.user.id) });
            router.replace(ROUTES.bookingSuccess(result.attempt.id));
        } catch (error) {
            await handleSubmitError(error, session, currentAttempt.key);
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
