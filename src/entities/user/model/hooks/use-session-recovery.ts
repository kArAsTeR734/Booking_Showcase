'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { MockApiError, requestMock } from '@/shared/api';
import { ROUTES } from '@/shared/const';
import { useQueryClient } from '@tanstack/react-query';
import { useSessionStore, useSessionStoreApi } from './use-session-store';
import { sessionSchema } from '../types/session-schema';

export function useSessionRecovery(error: unknown, returnTo: string) {
    const session = useSessionStore((state) => state.session);
    const sessionStore = useSessionStoreApi();
    const setSessionIfCurrent = useSessionStore((state) => state.setSessionIfCurrent);
    const logoutIfCurrent = useSessionStore((state) => state.logoutIfCurrent);
    const client = useQueryClient();
    const router = useRouter();
    const handling = useRef(false);
    const handledError = useRef<unknown>(null);
    useEffect(() => {
        if (
            !(error instanceof MockApiError) ||
            error.status !== 401 ||
            !session ||
            handling.current ||
            handledError.current === error
        )
            return;
        handling.current = true;
        handledError.current = error;
        void requestMock('/session/refresh', {
            method: 'POST',
            headers: { Authorization: `Bearer ${session.token}` },
        })
            .then(async (response) => {
                const renewed = sessionSchema.parse(await response.json());
                setSessionIfCurrent(session, renewed);
            })
            .catch((failure: unknown) => {
                if (sessionStore.getState().session !== session) return;
                if (failure instanceof MockApiError && failure.status === 401) {
                    if (!logoutIfCurrent(session)) return;
                    client.removeQueries({ queryKey: ['bookings', session.user.id] });
                    router.replace(`${ROUTES.auth}?returnTo=${encodeURIComponent(returnTo)}`);
                }
            })
            .finally(() => {
                handling.current = false;
            });
    }, [
        error,
        session,
        sessionStore,
        setSessionIfCurrent,
        logoutIfCurrent,
        client,
        router,
        returnTo,
    ]);
}
